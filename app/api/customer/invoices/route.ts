import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/db';
import { invoice, customer, customerService, servicePackage } from '@/db/schema';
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

    // Get invoices for the customer
    const invoices = await db
      .select({
        invoice: invoice,
        customer: customer,
        service: customerService,
        package: servicePackage,
      })
      .from(invoice)
      .leftJoin(customer, eq(invoice.customerId, customer.id))
      .leftJoin(customerService, eq(invoice.serviceId, customerService.id))
      .leftJoin(servicePackage, eq(customerService.packageId, servicePackage.id))
      .where(and(
        eq(invoice.customerId, user.customerId)
      ))
      .orderBy(desc(invoice.issueDate))
      .limit(limit)
      .offset(offset);

    const formattedInvoices = invoices.map(inv => ({
      ...inv.invoice,
      customer: inv.customer,
      service: inv.service,
      package: inv.package,
      outstandingAmount: Number(inv.invoice.totalAmount) - Number(inv.invoice.paidAmount),
      items: inv.invoice.items as any[],
      isOverdue: new Date() > new Date(inv.invoice.dueDate) && Number(inv.invoice.totalAmount) > Number(inv.invoice.paidAmount),
    }));

    return NextResponse.json({
      invoices: formattedInvoices,
      count: formattedInvoices.length,
    });

  } catch (error) {
    console.error('Error fetching customer invoices:', error);
    return NextResponse.json(
      { error: 'Failed to fetch invoices' },
      { status: 500 }
    );
  }
}