import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/db';
import { payment, invoice, customer } from '@/db/schema';
import { eq, and } from 'drizzle-orm';
import { getCurrentUser } from '@/lib/auth-utils';
import { billingEngine } from '@/lib/billing/engine';
import { z } from 'zod';

const paymentSchema = z.object({
  invoiceId: z.string().min(1),
  amount: z.number().min(1),
  method: z.enum(['tripay', 'duitku', 'manual', 'transfer']),
  gatewayReference: z.string().optional(),
  gatewayFee: z.number().min(0).default(0),
  notes: z.string().optional(),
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
    const validatedData = paymentSchema.parse(body);

    // Get invoice to check permissions and validate
    const [invoiceRecord] = await db
      .select({
        invoice: invoice,
        customer: customer,
      })
      .from(invoice)
      .leftJoin(customer, eq(invoice.customerId, customer.id))
      .where(eq(invoice.id, validatedData.invoiceId))
      .limit(1);

    if (!invoiceRecord) {
      return NextResponse.json(
        { error: 'Invoice not found' },
        { status: 404 }
      );
    }

    const { invoice: inv, customer: cust } = invoiceRecord;

    // Check permissions
    if (!user.isAdmin && user.customerId !== inv.customerId) {
      return NextResponse.json(
        { error: 'Unauthorized - You can only pay your own invoices' },
        { status: 403 }
      );
    }

    // Validate payment amount
    const outstandingAmount = Number(inv.totalAmount) - Number(inv.paidAmount);
    if (validatedData.amount > outstandingAmount) {
      return NextResponse.json(
        { error: `Payment amount exceeds outstanding balance of ${outstandingAmount.toLocaleString()}` },
        { status: 400 }
      );
    }

    // Process payment using billing engine
    const paymentId = await billingEngine.processPayment(
      validatedData.invoiceId,
      validatedData.amount,
      validatedData.method,
      validatedData.gatewayReference,
      validatedData.gatewayFee
    );

    if (!paymentId) {
      return NextResponse.json(
        { error: 'Failed to process payment' },
        { status: 500 }
      );
    }

    // Get updated invoice
    const [updatedInvoice] = await db
      .select()
      .from(invoice)
      .where(eq(invoice.id, validatedData.invoiceId))
      .limit(1);

    // Get payment record
    const [paymentRecord] = await db
      .select()
      .from(payment)
      .where(eq(payment.id, paymentId))
      .limit(1);

    return NextResponse.json({
      success: true,
      message: 'Payment processed successfully',
      payment: paymentRecord,
      invoice: updatedInvoice,
      remainingBalance: Number(updatedInvoice.totalAmount) - Number(updatedInvoice.paidAmount),
    });

  } catch (error) {
    console.error('Error processing payment:', error);

    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Invalid input', details: error.errors },
        { status: 400 }
      );
    }

    return NextResponse.json(
      { error: 'Failed to process payment' },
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
    const invoiceId = searchParams.get('invoiceId');
    const customerId = searchParams.get('customerId');

    // Build query based on user permissions
    let query = db.select({
      payment: payment,
      invoice: invoice,
      customer: customer,
    }).from(payment)
      .leftJoin(invoice, eq(payment.invoiceId, invoice.id))
      .leftJoin(customer, eq(invoice.customerId, customer.id));

    // Apply filters
    const conditions = [];
    if (invoiceId) {
      conditions.push(eq(payment.invoiceId, invoiceId));
    }
    if (user.isAdmin && customerId) {
      conditions.push(eq(invoice.customerId, customerId));
    }
    if (!user.isAdmin) {
      conditions.push(eq(invoice.customerId, user.customerId || ''));
    }

    if (conditions.length > 0) {
      const { and } = await import('drizzle-orm');
      query = query.where(and(...conditions));
    }

    const payments = await query.orderBy(payment.createdAt);

    return NextResponse.json({
      payments: payments.map(p => ({
        ...p.payment,
        invoice: p.invoice,
        customer: user.isAdmin ? p.customer : undefined, // Only include customer for admins
      })),
      count: payments.length,
    });

  } catch (error) {
    console.error('Error fetching payments:', error);
    return NextResponse.json(
      { error: 'Failed to fetch payments' },
      { status: 500 }
    );
  }
}