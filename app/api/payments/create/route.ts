import { NextRequest, NextResponse } from 'next/server';
import { paymentProcessor } from '@/lib/payment/processor';
import { getCurrentUser } from '@/lib/auth-utils';
import { auditLog } from '@/db/schema';
import { db } from '@/db';
import { z } from 'zod';

const paymentRequestSchema = z.object({
  invoiceId: z.string().min(1),
  amount: z.number().min(1),
  method: z.enum(['tripay', 'duitku', 'manual', 'transfer']),
  paymentChannel: z.string().optional(),
  returnUrl: z.string().url().optional(),
  callbackUrl: z.string().url().optional(),
});

export async function POST(request: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    const body = await request.json();
    const validatedData = paymentRequestSchema.parse(body);

    // Get customer details if user is a customer
    let customerInfo = {
      name: user.name,
      email: user.email,
      phone: user.phone || '',
    };

    if (user.customerId) {
      // Fetch customer details from database
      const { customer } = await import('@/db/schema');
      const { eq } = await import('drizzle-orm');
      const [customerRecord] = await db
        .select()
        .from(customer)
        .where(eq(customer.userId, user.id))
        .limit(1);

      if (customerRecord) {
        customerInfo = {
          name: customerRecord.name,
          email: user.email, // Keep user email for login
          phone: customerRecord.phone || user.phone || '',
        };
      }
    }

    const paymentRequest = {
      ...validatedData,
      customerInfo,
      returnUrl: validatedData.returnUrl || `${process.env.NEXT_PUBLIC_APP_URL}/customer/billing`,
      callbackUrl: validatedData.callbackUrl || `${process.env.NEXT_PUBLIC_APP_URL}/api/payments/webhook`,
    };

    // Create payment
    const result = await paymentProcessor.createPayment(paymentRequest);

    // Log payment creation attempt
    await db.insert(auditLog).values({
      userId: user.id,
      action: 'payment_created',
      entity: 'payment',
      entityId: result.reference || 'failed',
      oldValues: null,
      newValues: {
        invoiceId: validatedData.invoiceId,
        amount: validatedData.amount,
        method: validatedData.method,
        success: result.success,
        message: result.message,
      },
      ipAddress: request.headers.get('x-forwarded-for') || request.headers.get('x-real-ip') || 'unknown',
      userAgent: request.headers.get('user-agent') || 'unknown',
      createdAt: new Date(),
    });

    if (result.success) {
      return NextResponse.json({
        success: true,
        message: 'Payment created successfully',
        payment: result,
      });
    } else {
      return NextResponse.json(
        {
          success: false,
          error: result.message,
        },
        { status: 400 }
      );
    }

  } catch (error) {
    console.error('Error creating payment:', error);

    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Invalid input', details: error.errors },
        { status: 400 }
      );
    }

    return NextResponse.json(
      { error: 'Failed to create payment' },
      { status: 500 }
    );
  }
}

export async function GET(request: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    const { searchParams } = new URL(request.url);
    const amount = parseInt(searchParams.get('amount') || '0');

    // Get available payment channels
    const channels = await paymentProcessor.getPaymentChannels(amount);

    return NextResponse.json({
      success: true,
      channels,
    });

  } catch (error) {
    console.error('Error fetching payment channels:', error);
    return NextResponse.json(
      { error: 'Failed to fetch payment channels' },
      { status: 500 }
    );
  }
}