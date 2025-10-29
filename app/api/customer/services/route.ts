import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/db';
import { customerService, customer, servicePackage } from '@/db/schema';
import { getCurrentUser } from '@/lib/auth-utils';
import { eq } from 'drizzle-orm';

export async function GET(request: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user || !user.customerId) {
      return NextResponse.json(
        { error: 'Unauthorized - Customer access required' },
        { status: 401 }
      );
    }

    // Get customer's active services
    const services = await db
      .select({
        service: customerService,
        customer: customer,
        package: servicePackage,
      })
      .from(customerService)
      .leftJoin(customer, eq(customerService.customerId, customer.id))
      .leftJoin(servicePackage, eq(customerService.packageId, servicePackage.id))
      .where(eq(customerService.customerId, user.customerId));

    // Calculate outstanding amount from invoices
    const serviceIds = services.map(s => s.service.id);
    let outstandingAmounts: Record<string, number> = {};

    if (serviceIds.length > 0) {
      const { invoice } = await import('@/db/schema');
      const { and, lte, isNull } = await import('drizzle-orm');

      const outstandingInvoices = await db
        .select({
          serviceId: invoice.serviceId,
          outstanding: invoice.totalAmount, // Would calculate paid amount in real implementation
        })
        .from(invoice)
        .where(
          and(
            invoice.serviceId.in(serviceIds),
            lte(invoice.dueDate, new Date()),
            eq(invoice.status, 'issued')
          )
        );

      outstandingInvoices.forEach(inv => {
        outstandingAmounts[inv.serviceId] = Number(inv.outstanding);
      });
    }

    const formattedServices = services.map(serviceData => ({
      ...serviceData.service,
      customer: serviceData.customer,
      package: serviceData.package,
      outstanding: outstandingAmounts[serviceData.service.id] || 0,
      nextBilling: serviceData.service.nextInvoiceDate || new Date().toISOString(),
    }));

    return NextResponse.json({
      services: formattedServices,
      count: formattedServices.length,
    });

  } catch (error) {
    console.error('Error fetching customer services:', error);
    return NextResponse.json(
      { error: 'Failed to fetch services' },
      { status: 500 }
    );
  }
}