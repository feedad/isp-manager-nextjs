import { NextRequest, NextResponse } from 'next/server';
import { billingEngine } from '@/lib/billing/engine';
import { getCurrentUser } from '@/lib/auth-utils';
import { auditLog } from '@/db/schema';
import { db } from '@/db';

export async function POST(request: NextRequest) {
  try {
    // Verify authentication and permissions
    const user = await getCurrentUser();
    if (!user || !user.isAdmin) {
      return NextResponse.json(
        { error: 'Unauthorized - Admin access required' },
        { status: 401 }
      );
    }

    // Process overdue services
    const results = await billingEngine.processOverdueServices();

    // Log the operation
    await db.insert(auditLog).values({
      userId: user.id,
      action: 'overdue_processing',
      entity: 'customer_service',
      entityId: 'bulk',
      oldValues: null,
      newValues: {
        isolated: results.isolated,
        notified: results.notified,
        errors: results.errors,
        timestamp: new Date(),
      },
      ipAddress: request.headers.get('x-forwarded-for') || request.headers.get('x-real-ip') || 'unknown',
      userAgent: request.headers.get('user-agent') || 'unknown',
      createdAt: new Date(),
    });

    return NextResponse.json({
      success: true,
      message: `Processed overdue services: ${results.isolated} isolated, ${results.notified} notified`,
      isolated: results.isolated,
      notified: results.notified,
      errors: results.errors,
    });

  } catch (error) {
    console.error('Error processing overdue services:', error);
    return NextResponse.json(
      { error: 'Failed to process overdue services' },
      { status: 500 }
    );
  }
}

export async function GET(request: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user || !user.isAdmin) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    const { searchParams } = new URL(request.url);
    const customerId = searchParams.get('customerId');

    // Get overdue invoices
    const { db: database } = await import('@/db');
    const { invoice, customer, customerService, servicePackage } = await import('@/db/schema');
    const { eq, lte, and, isNotNull } = await import('drizzle-orm');

    let query = database
      .select({
        invoice,
        customer,
        service: customerService,
        package: servicePackage,
      })
      .from(invoice)
      .leftJoin(customer, eq(invoice.customerId, customer.id))
      .leftJoin(customerService, eq(invoice.serviceId, customerService.id))
      .leftJoin(servicePackage, eq(customerService.packageId, servicePackage.id))
      .where(
        and(
          lte(invoice.dueDate, new Date()),
          eq(invoice.status, 'issued')
        )
      );

    if (customerId) {
      query = query.where(eq(invoice.customerId, customerId));
    }

    const overdueInvoices = await query;

    return NextResponse.json({
      overdueInvoices: overdueInvoices.map(inv => ({
        ...inv.invoice,
        customer: inv.customer,
        service: inv.service,
        package: inv.package,
        outstandingAmount: Number(inv.invoice.totalAmount) - Number(inv.invoice.paidAmount),
        daysOverdue: Math.floor((Date.now() - new Date(inv.invoice.dueDate).getTime()) / (1000 * 60 * 60 * 24)),
      })),
      count: overdueInvoices.length,
    });

  } catch (error) {
    console.error('Error fetching overdue invoices:', error);
    return NextResponse.json(
      { error: 'Failed to fetch overdue invoices' },
      { status: 500 }
    );
  }
}