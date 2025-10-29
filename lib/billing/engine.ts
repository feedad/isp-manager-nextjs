import { db } from '@/db';
import {
  customer,
  customerService,
  servicePackage,
  billingProfile,
  invoice,
  payment,
  auditLog
} from '@/db/schema';
import { eq, and, lte, gte, isNull } from 'drizzle-orm';
import {
  calculateBillingCycle,
  shouldGenerateInvoice,
  shouldIsolateService,
  calculateInvoiceItems,
  generateInvoiceNumber,
  calculateProratedAmount
} from './helpers';
import { InvoiceStatus, PaymentStatus } from '@/db/schema';

export class BillingEngine {
  /**
   * Generate invoices for all due services
   */
  async generateDueInvoices(): Promise<{ generated: number; errors: string[] }> {
    const results = { generated: 0, errors: [] as string[] };

    try {
      // Get all active customer services that need invoicing
      const dueServices = await db
        .select({
          service: customerService,
          customer: customer,
          package: servicePackage,
          billingProfile: billingProfile,
        })
        .from(customerService)
        .leftJoin(customer, eq(customerService.customerId, customer.id))
        .leftJoin(servicePackage, eq(customerService.packageId, servicePackage.id))
        .leftJoin(billingProfile, eq(customerService.customerId, billingProfile.customerId))
        .where(
          and(
            eq(customerService.status, 'active'),
            // Custom function to check if invoice should be generated
            // This would be implemented with a more complex query in production
          )
        );

      for (const { service, customer, package: pkg, billingProfile } of dueServices) {
        try {
          if (!customer || !pkg || !billingProfile) {
            results.errors.push(`Missing data for service ${service.id}`);
            continue;
          }

          // Check if invoice should be generated
          if (!shouldGenerateInvoice(
            service.lastInvoiceDate,
            service.nextInvoiceDate,
            service.status
          )) {
            continue;
          }

          // Generate invoice
          const invoiceId = await this.generateInvoiceForService(
            service,
            customer,
            pkg,
            billingProfile
          );

          if (invoiceId) {
            results.generated++;

            // Update service next invoice date
            const nextBilling = calculateBillingCycle(
              billingProfile.cycleType,
              service.activationDate,
              pkg.periodDays,
              billingProfile.dueDays,
              service.nextInvoiceDate
            );

            await db
              .update(customerService)
              .set({
                lastInvoiceDate: new Date(),
                nextInvoiceDate: nextBilling.nextInvoiceDate,
              })
              .where(eq(customerService.id, service.id));
          }

        } catch (error) {
          const errorMessage = error instanceof Error ? error.message : 'Unknown error';
          results.errors.push(`Failed to generate invoice for service ${service.id}: ${errorMessage}`);
        }
      }

    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      results.errors.push(`Billing engine error: ${errorMessage}`);
    }

    return results;
  }

  /**
   * Generate invoice for a specific service
   */
  async generateInvoiceForService(
    service: typeof customerService.$inferSelect,
    customer: typeof customer.$inferSelect,
    pkg: typeof servicePackage.$inferSelect,
    billingProfile: typeof billingProfile.$inferSelect
  ): Promise<string | null> {
    try {
      // Calculate billing period
      const billingDates = calculateBillingCycle(
        billingProfile.cycleType,
        service.activationDate,
        pkg.periodDays,
        billingProfile.dueDays,
        service.nextInvoiceDate || service.activationDate
      );

      // Check if invoice already exists for this period
      const existingInvoice = await db
        .select()
        .from(invoice)
        .where(
          and(
            eq(invoice.serviceId, service.id),
            gte(invoice.periodStart, billingDates.invoiceIssueDate),
            lte(invoice.periodEnd, billingDates.isolationDate)
          )
        )
        .limit(1);

      if (existingInvoice.length > 0) {
        return existingInvoice[0].id; // Invoice already exists
      }

      // Calculate invoice amounts
      const billing = calculateInvoiceItems(
        Number(pkg.price),
        billingProfile.enableTax ? Number(billingProfile.taxRate) : Number(pkg.taxRate),
        Number(pkg.setupFee)
      );

      // Create invoice items
      const items = [
        {
          description: `${pkg.name} - ${billingDates.periodStart.toLocaleDateString()} to ${billingDates.periodEnd.toLocaleDateString()}`,
          quantity: 1,
          unitPrice: Number(pkg.price),
          total: billing.baseAmount,
        }
      ];

      // Add setup fee if applicable (for new services)
      if (!service.lastInvoiceDate && Number(pkg.setupFee) > 0) {
        items.push({
          description: 'Setup Fee (one-time)',
          quantity: 1,
          unitPrice: Number(pkg.setupFee),
          total: Number(pkg.setupFee),
        });
      }

      // Generate invoice
      const [newInvoice] = await db
        .insert(invoice)
        .values({
          invoiceNumber: generateInvoiceNumber(customer.customerId, billingDates.invoiceIssueDate),
          customerId: customer.id,
          serviceId: service.id,
          billingProfileId: billingProfile.id,
          periodStart: billingDates.invoiceIssueDate,
          periodEnd: billingDates.isolationDate,
          dueDate: billingDates.dueDate,
          issueDate: billingDates.invoiceIssueDate,
          subtotal: billing.subtotal,
          taxAmount: billing.taxAmount,
          totalAmount: billing.totalAmount,
          paidAmount: 0,
          status: 'issued' as InvoiceStatus,
          items,
        })
        .returning();

      // Log the invoice generation
      await db.insert(auditLog).values({
        action: 'invoice_generated',
        entity: 'invoice',
        entityId: newInvoice.id,
        oldValues: null,
        newValues: {
          invoiceNumber: newInvoice.invoiceNumber,
          amount: Number(newInvoice.totalAmount),
          customerId: customer.id,
        },
        createdAt: new Date(),
      });

      return newInvoice.id;

    } catch (error) {
      console.error('Error generating invoice:', error);
      return null;
    }
  }

  /**
   * Process overdue detection and service isolation
   */
  async processOverdueServices(): Promise<{ isolated: number; notified: number; errors: string[] }> {
    const results = { isolated: 0, notified: 0, errors: [] as string[] };

    try {
      // Get overdue invoices (past due date and not fully paid)
      const overdueInvoices = await db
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
        .where(
          and(
            lte(invoice.dueDate, new Date()),
            eq(invoice.status, 'issued'),
            // Invoice is not fully paid
            `(${invoice.totalAmount} > ${invoice.paidAmount})`
          )
        );

      for (const { invoice: inv, customer, service, package: pkg } of overdueInvoices) {
        try {
          if (!customer || !service || !pkg) {
            results.errors.push(`Missing data for invoice ${inv.id}`);
            continue;
          }

          // Check if service should be isolated
          if (shouldIsolateService(
            service.status,
            service.isolationDate,
            service.nextInvoiceDate
          )) {
            // Isolate the service
            await this.isolateService(service, customer, inv);
            results.isolated++;

            // Update invoice status to overdue
            await db
              .update(invoice)
              .set({ status: 'overdue' })
              .where(eq(invoice.id, inv.id));
          } else {
            // Send reminder notification
            await this.sendOverdueReminder(inv, customer, service);
            results.notified++;
          }

        } catch (error) {
          const errorMessage = error instanceof Error ? error.message : 'Unknown error';
          results.errors.push(`Failed to process overdue invoice ${inv.id}: ${errorMessage}`);
        }
      }

    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      results.errors.push(`Overdue processing error: ${errorMessage}`);
    }

    return results;
  }

  /**
   * Isolate a service (suspend due to non-payment)
   */
  async isolateService(
    service: typeof customerService.$inferSelect,
    customer: typeof customer.$inferSelect,
    overdueInvoice: typeof invoice.$inferSelect
  ): Promise<void> {
    try {
      // Get isolation package
      const isolationPackage = await db
        .select()
        .from(servicePackage)
        .where(eq(servicePackage.name, 'Paket Isolir'))
        .limit(1);

      // Update service status and package
      const updateData: any = {
        status: 'suspended',
        isolationDate: new Date(),
      };

      if (isolationPackage.length > 0) {
        updateData.packageId = isolationPackage[0].id;
      }

      await db
        .update(customerService)
        .set(updateData)
        .where(eq(customerService.id, service.id));

      // Log the isolation
      await db.insert(auditLog).values({
        action: 'service_isolated',
        entity: 'customer_service',
        entityId: service.id,
        oldValues: {
          status: service.status,
          packageId: service.packageId,
        },
        newValues: updateData,
        createdAt: new Date(),
      });

      // Send notification to customer
      await this.sendServiceIsolationNotification(customer, service, overdueInvoice);

    } catch (error) {
      console.error('Error isolating service:', error);
      throw error;
    }
  }

  /**
   * Reactivate a service after payment
   */
  async reactivateService(
    serviceId: string,
    paymentAmount: number,
    reconnectionMethod: 'from_isolation_date' | 'from_payment_date'
  ): Promise<void> {
    try {
      // Get service details
      const [service] = await db
        .select({
          service: customerService,
          customer: customer,
          currentPackage: servicePackage,
        })
        .from(customerService)
        .leftJoin(customer, eq(customerService.customerId, customer.id))
        .leftJoin(servicePackage, eq(customerService.packageId, servicePackage.id))
        .where(eq(customerService.id, serviceId))
        .limit(1);

      if (!service || !service.customer || !service.currentPackage) {
        throw new Error('Service not found');
      }

      // Find the original package (not isolation package)
      const originalPackage = await db
        .select()
        .from(servicePackage)
        .where(
          and(
            eq(servicePackage.name, '!=', 'Paket Isolir'),
            eq(servicePackage.ispId, service.service.ispId || '')
          )
        )
        .limit(1);

      if (originalPackage.length === 0) {
        throw new Error('Original package not found');
      }

      // Calculate reconnection date
      const reconnectionDate = service.service.isolationDate
        ? reconnectionMethod === 'from_payment_date'
          ? new Date()
          : service.service.isolationDate
        : new Date();

      // Update service
      await db
        .update(customerService)
        .set({
          status: 'active',
          packageId: originalPackage[0].id,
          isolationDate: null,
          // Update billing dates based on reconnection method
          ...(reconnectionMethod === 'from_payment_date' && {
            lastInvoiceDate: new Date(),
            nextInvoiceDate: calculateBillingCycle(
              'monthly', // Default to monthly
              reconnectionDate,
              originalPackage[0].periodDays,
              5
            ).nextInvoiceDate,
          }),
        })
        .where(eq(customerService.id, serviceId));

      // Log the reactivation
      await db.insert(auditLog).values({
        action: 'service_reactivated',
        entity: 'customer_service',
        entityId: serviceId,
        oldValues: {
          status: service.service.status,
          isolationDate: service.service.isolationDate,
        },
        newValues: {
          status: 'active',
          reconnectionDate,
          reconnectionMethod,
        },
        createdAt: new Date(),
      });

      // Send notification
      await this.sendServiceReactivationNotification(
        service.customer,
        service.service,
        originalPackage[0]
      );

    } catch (error) {
      console.error('Error reactivating service:', error);
      throw error;
    }
  }

  /**
   * Process payment and update invoice status
   */
  async processPayment(
    invoiceId: string,
    amount: number,
    method: 'tripay' | 'duitku' | 'manual' | 'transfer',
    gatewayReference?: string,
    gatewayFee: number = 0
  ): Promise<string> {
    try {
      // Get invoice details
      const [invoiceRecord] = await db
        .select()
        .from(invoice)
        .where(eq(invoice.id, invoiceId))
        .limit(1);

      if (!invoiceRecord) {
        throw new Error('Invoice not found');
      }

      // Create payment record
      const [paymentRecord] = await db
        .insert(payment)
        .values({
          invoiceId,
          paymentNumber: `PAY-${Date.now()}`,
          amount,
          method,
          gateway: method === 'manual' ? 'manual' : method,
          gatewayReference,
          gatewayFee,
          status: 'success' as PaymentStatus,
          paymentDate: new Date(),
        })
        .returning();

      // Update invoice paid amount
      const newPaidAmount = Number(invoiceRecord.paidAmount) + amount;
      const totalAmount = Number(invoiceRecord.totalAmount);

      let newStatus: InvoiceStatus = invoiceRecord.status;
      if (newPaidAmount >= totalAmount) {
        newStatus = 'paid';
      } else if (newPaidAmount > 0) {
        newStatus = 'issued'; // Keep as issued if partially paid
      }

      await db
        .update(invoice)
        .set({
          paidAmount: newPaidAmount,
          status: newStatus,
        })
        .where(eq(invoice.id, invoiceId));

      // If fully paid, reactivate service if it was isolated
      if (newStatus === 'paid' && invoiceRecord.status === 'overdue') {
        // This would be handled by the payment processing workflow
        // Service reactivation logic would go here
      }

      // Log the payment
      await db.insert(auditLog).values({
        action: 'payment_processed',
        entity: 'payment',
        entityId: paymentRecord.id,
        oldValues: {
          invoiceId,
          previousPaidAmount: invoiceRecord.paidAmount,
        },
        newValues: {
          paymentAmount: amount,
          newPaidAmount,
          method,
          status: newStatus,
        },
        createdAt: new Date(),
      });

      return paymentRecord.id;

    } catch (error) {
      console.error('Error processing payment:', error);
      throw error;
    }
  }

  /**
   * Generate prorated invoice for service changes
   */
  async generateProratedInvoice(
    serviceId: string,
    oldPackageId: string,
    newPackageId: string,
    changeDate: Date
  ): Promise<string | null> {
    try {
      // Get service and package details
      const [service] = await db
        .select({
          service: customerService,
          customer: customer,
          oldPackage: servicePackage,
          newPackage: servicePackage,
          billingProfile: billingProfile,
        })
        .from(customerService)
        .leftJoin(customer, eq(customerService.customerId, customer.id))
        .leftJoin(servicePackage.as('oldPackage'), eq(customerService.packageId, oldPackageId))
        .leftJoin(servicePackage.as('newPackage'), eq(servicePackage.id, newPackageId))
        .leftJoin(billingProfile, eq(customerService.customerId, billingProfile.customerId))
        .where(eq(customerService.id, serviceId))
        .limit(1);

      if (!service || !service.customer || !service.oldPackage || !service.newPackage || !service.billingProfile) {
        throw new Error('Service or package not found');
      }

      // Calculate prorated amounts
      const daysInMonth = 30; // Simplified, would use actual days in month
      const remainingDays = daysInMonth - changeDate.getDate();

      const oldPackageProrated = calculateProratedAmount(
        Number(service.oldPackage.price),
        daysInMonth,
        remainingDays
      );

      const newPackageProrated = calculateProratedAmount(
        Number(service.newPackage.price),
        daysInMonth,
        remainingDays
      );

      const priceDifference = newPackageProrated - oldPackageProrated;

      // Only generate invoice if there's a price difference
      if (Math.abs(priceDifference) < 100) { // Less than 100 rupiah difference
        return null;
      }

      // Create prorated invoice
      const invoiceNumber = generateInvoiceNumber(
        service.customer.customerId,
        changeDate
      );

      const [proratedInvoice] = await db
        .insert(invoice)
        .values({
          invoiceNumber: `${invoiceNumber}-PRO`,
          customerId: service.customer.id,
          serviceId: serviceId,
          billingProfileId: service.billingProfile.id,
          periodStart: changeDate,
          periodEnd: new Date(changeDate.getFullYear(), changeDate.getMonth() + 1, 0),
          dueDate: new Date(changeDate.getTime() + 5 * 24 * 60 * 60 * 1000), // 5 days from change
          issueDate: changeDate,
          subtotal: Math.abs(priceDifference),
          taxAmount: 0, // No tax on prorated adjustments
          totalAmount: Math.abs(priceDifference),
          paidAmount: 0,
          status: 'issued' as InvoiceStatus,
          items: [
            {
              description: priceDifference > 0
                ? `Prorated upgrade: ${service.oldPackage.name} → ${service.newPackage.name}`
                : `Prorated downgrade: ${service.oldPackage.name} → ${service.newPackage.name}`,
              quantity: 1,
              unitPrice: Math.abs(priceDifference),
              total: Math.abs(priceDifference),
            }
          ],
          notes: `Prorated adjustment for package change effective ${changeDate.toLocaleDateString()}`,
        })
        .returning();

      return proratedInvoice.id;

    } catch (error) {
      console.error('Error generating prorated invoice:', error);
      return null;
    }
  }

  // Notification methods (to be implemented with actual notification system)
  private async sendOverdueReminder(
    invoice: typeof invoice.$inferSelect,
    customer: typeof customer.$inferSelect,
    service: typeof customerService.$inferSelect
  ): Promise<void> {
    // Implementation would send email/SMS/WhatsApp notification
    console.log(`Overdue reminder sent to ${customer.email} for invoice ${invoice.invoiceNumber}`);
  }

  private async sendServiceIsolationNotification(
    customer: typeof customer.$inferSelect,
    service: typeof customerService.$inferSelect,
    invoice: typeof invoice.$inferSelect
  ): Promise<void> {
    // Implementation would send service isolation notification
    console.log(`Service isolation notification sent to ${customer.email} for service ${service.serviceId}`);
  }

  private async sendServiceReactivationNotification(
    customer: typeof customer.$inferSelect,
    service: typeof customerService.$inferSelect,
    package: typeof servicePackage.$inferSelect
  ): Promise<void> {
    // Implementation would send reactivation notification
    console.log(`Service reactivation notification sent to ${customer.email} for service ${service.serviceId}`);
  }
}

// Singleton instance
export const billingEngine = new BillingEngine();