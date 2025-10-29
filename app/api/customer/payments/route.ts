import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/db';
import { payment, invoice, customer } from '@/db/schema';
import { getCurrentUser } from '@/lib/auth-utils';
import { eq, and, desc } from 'drizzle-orm';

export async function GET(request: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user || !user.customerId) {
      return NextResponse.json(
        { error: 'Unauthorized - Customer access required' },
        { status: 401 }
      );
    }

    const { searchParams } = new URL(request.url);
    const limit = parseInt(searchParams.get('limit') || '10');
    const offset = parseInt(searchParams.get('offset') || '0');

    // Get payments for the customer
    const payments = await db
      .select({
        payment: payment,
        invoice: invoice,
        customer: customer,
      })
      .from(payment)
      .leftJoin(invoice, eq(payment.invoiceId, invoice.id))
      .leftJoin(customer, eq(invoice.customerId, customer.id))
      .where(and(
        eq(invoice.customerId, user.customerId)
      ))
      .orderBy(desc(payment.createdAt))
      .limit(limit)
      .offset(offset);

    const formattedPayments = payments.map(pay => ({
      ...pay.payment,
      invoice: pay.invoice,
      customer: pay.customer,
    }));

    return NextResponse.json({
      payments: formattedPayments,
      count: formattedPayments.length,
    });

  } catch (error) {
    console.error('Error fetching customer payments:', error);
    return NextResponse.json(
      { error: 'Failed to fetch payments' },
      { status: 500 }
    );
  }
}