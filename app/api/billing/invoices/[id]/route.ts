import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/db';
import { invoice, customer, customerService, servicePackage } from '@/db/schema';
import { eq } from 'drizzle-orm';
import { getCurrentUser } from '@/lib/auth-utils';
import { invoiceGenerator } from '@/lib/billing/invoice-generator';

interface Params {
  params: Promise<{ id: string }>;
}

export async function GET(
  request: NextRequest,
  { params }: Params
) {
  try {
    const { id } = await params;
    const user = await getCurrentUser();

    if (!user) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    // Get invoice with related data
    const result = await db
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
      .where(eq(invoice.id, id))
      .limit(1);

    if (result.length === 0) {
      return NextResponse.json(
        { error: 'Invoice not found' },
        { status: 404 }
      );
    }

    const { invoice: inv, customer: cust, service: svc, package: pkg } = result[0];

    // Check permissions
    if (!user.isAdmin && user.customerId !== inv.customerId) {
      return NextResponse.json(
        { error: 'Unauthorized - You can only view your own invoices' },
        { status: 403 }
      );
    }

    const invoiceData = {
      ...inv,
      customer: cust,
      service: svc,
      package: pkg,
      outstandingAmount: Number(inv.totalAmount) - Number(inv.paidAmount),
      items: inv.items as any[],
    };

    return NextResponse.json(invoiceData);

  } catch (error) {
    console.error('Error fetching invoice:', error);
    return NextResponse.json(
      { error: 'Failed to fetch invoice' },
      { status: 500 }
    );
  }
}

export async function POST(
  request: NextRequest,
  { params }: Params
) {
  try {
    const { id } = await params;
    const user = await getCurrentUser();
    const body = await request.json();

    if (!user) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    // Check permissions - only admins can update invoices
    if (!user.isAdmin) {
      return NextResponse.json(
        { error: 'Unauthorized - Admin access required' },
        { status: 403 }
      );
    }

    // Get current invoice
    const [currentInvoice] = await db
      .select()
      .from(invoice)
      .where(eq(invoice.id, id))
      .limit(1);

    if (!currentInvoice) {
      return NextResponse.json(
        { error: 'Invoice not found' },
        { status: 404 }
      );
    }

    // Update invoice
    const updatedInvoice = await db
      .update(invoice)
      .set({
        ...body,
        updatedAt: new Date(),
      })
      .where(eq(invoice.id, id))
      .returning();

    return NextResponse.json({
      success: true,
      invoice: updatedInvoice[0],
    });

  } catch (error) {
    console.error('Error updating invoice:', error);
    return NextResponse.json(
      { error: 'Failed to update invoice' },
      { status: 500 }
    );
  }
}