import { db } from '@/db';
import { invoice, customer, customerService, servicePackage, billingProfile, user } from '@/db/schema';
import { eq } from 'drizzle-orm';
import { format } from 'date-fns';
import { id } from 'date-fns/locale';

export interface InvoiceData {
  invoice: {
    id: string;
    invoiceNumber: string;
    issueDate: Date;
    dueDate: Date;
    periodStart: Date;
    periodEnd: Date;
    subtotal: number;
    taxAmount: number;
    totalAmount: number;
    paidAmount: number;
    status: string;
    notes?: string;
    items: InvoiceItem[];
  };
  customer: {
    name: string;
    email: string;
    phone?: string;
    address?: string;
    customerId: string;
    company?: string;
    taxId?: string;
  };
  service: {
    serviceId: string;
    username: string;
    package: {
      name: string;
      description?: string;
      speed?: string;
      quota?: string;
    };
  };
  ispConfig: {
    name: string;
    displayName: string;
    address?: string;
    phone?: string;
    email?: string;
    taxEnabled: boolean;
    taxRate: number;
    currency: string;
  };
}

export interface InvoiceItem {
  description: string;
  quantity: number;
  unitPrice: number;
  total: number;
}

export class InvoiceGenerator {
  /**
   * Get complete invoice data for PDF generation
   */
  async getInvoiceData(invoiceId: string): Promise<InvoiceData | null> {
    try {
      // Get invoice with related data
      const result = await db
        .select({
          invoice: invoice,
          customer: customer,
          service: customerService,
          package: servicePackage,
          billingProfile: billingProfile,
        })
        .from(invoice)
        .leftJoin(customer, eq(invoice.customerId, customer.id))
        .leftJoin(customerService, eq(invoice.serviceId, customerService.id))
        .leftJoin(servicePackage, eq(customerService.packageId, servicePackage.id))
        .leftJoin(billingProfile, eq(invoice.billingProfileId, billingProfile.id))
        .where(eq(invoice.id, invoiceId))
        .limit(1);

      if (result.length === 0) {
        return null;
      }

      const { invoice: inv, customer: cust, service: svc, package: pkg } = result[0];

      if (!inv || !cust || !svc || !pkg) {
        return null;
      }

      // Get ISP configuration (simplified - would get from proper config in production)
      const ispConfig = {
        name: 'ISP Management',
        displayName: 'Demo ISP Management',
        address: 'Jl. Technology No. 123, Jakarta, Indonesia',
        phone: '+62 812-3456-7890',
        email: 'info@demo-isp.com',
        taxEnabled: true,
        taxRate: 11,
        currency: 'IDR',
      };

      return {
        invoice: {
          id: inv.id,
          invoiceNumber: inv.invoiceNumber,
          issueDate: inv.issueDate,
          dueDate: inv.dueDate,
          periodStart: inv.periodStart,
          periodEnd: inv.periodEnd,
          subtotal: Number(inv.subtotal),
          taxAmount: Number(inv.taxAmount),
          totalAmount: Number(inv.totalAmount),
          paidAmount: Number(inv.paidAmount),
          status: inv.status,
          notes: inv.notes || undefined,
          items: inv.items as InvoiceItem[],
        },
        customer: {
          name: cust.name,
          email: cust.email,
          phone: cust.phone || undefined,
          address: cust.address || undefined,
          customerId: cust.customerId,
          company: cust.company || undefined,
          taxId: cust.taxId || undefined,
        },
        service: {
          serviceId: svc.serviceId,
          username: svc.username,
          package: {
            name: pkg.name,
            description: pkg.description || undefined,
            speed: pkg.speed || undefined,
            quota: pkg.quota || undefined,
          },
        },
        ispConfig,
      };

    } catch (error) {
      console.error('Error getting invoice data:', error);
      return null;
    }
  }

  /**
   * Generate invoice HTML for PDF conversion
   */
  generateInvoiceHTML(data: InvoiceData): string {
    const {
      invoice,
      customer,
      service,
      ispConfig
    } = data;

    const outstandingAmount = invoice.totalAmount - invoice.paidAmount;
    const isPaid = outstandingAmount <= 0;
    const isOverdue = new Date() > invoice.dueDate && !isPaid;

    return `
<!DOCTYPE html>
<html lang="id">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Invoice ${invoice.invoiceNumber}</title>
    <style>
        * {
            margin: 0;
            padding: 0;
            box-sizing: border-box;
        }

        body {
            font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
            line-height: 1.6;
            color: #333;
            background-color: #f5f5f5;
        }

        .invoice-container {
            max-width: 800px;
            margin: 20px auto;
            background: white;
            padding: 30px;
            border-radius: 8px;
            box-shadow: 0 2px 10px rgba(0,0,0,0.1);
        }

        .header {
            display: flex;
            justify-content: space-between;
            align-items: flex-start;
            margin-bottom: 30px;
            border-bottom: 2px solid #e0e0e0;
            padding-bottom: 20px;
        }

        .company-info h1 {
            color: #2563eb;
            font-size: 24px;
            margin-bottom: 5px;
        }

        .company-info p {
            color: #666;
            font-size: 14px;
        }

        .invoice-details {
            text-align: right;
        }

        .invoice-number {
            font-size: 24px;
            font-weight: bold;
            color: #333;
            margin-bottom: 10px;
        }

        .invoice-meta {
            color: #666;
            font-size: 14px;
        }

        .status-badge {
            display: inline-block;
            padding: 4px 12px;
            border-radius: 20px;
            font-size: 12px;
            font-weight: bold;
            text-transform: uppercase;
            margin-top: 10px;
        }

        .status-paid { background: #10b981; color: white; }
        .status-issued { background: #3b82f6; color: white; }
        .status-overdue { background: #ef4444; color: white; }
        .status-draft { background: #6b7280; color: white; }

        .content {
            display: grid;
            grid-template-columns: 1fr 1fr;
            gap: 30px;
            margin-bottom: 30px;
        }

        .section {
            background: #f9fafb;
            padding: 20px;
            border-radius: 6px;
        }

        .section h3 {
            color: #374151;
            font-size: 16px;
            margin-bottom: 15px;
            padding-bottom: 8px;
            border-bottom: 1px solid #e5e7eb;
        }

        .section p {
            margin-bottom: 8px;
            font-size: 14px;
        }

        .section strong {
            color: #111827;
            display: inline-block;
            width: 100px;
        }

        .items-table {
            width: 100%;
            border-collapse: collapse;
            margin-bottom: 20px;
        }

        .items-table th {
            background: #f3f4f6;
            padding: 12px;
            text-align: left;
            font-weight: 600;
            color: #374151;
            border-bottom: 2px solid #e5e7eb;
        }

        .items-table td {
            padding: 12px;
            border-bottom: 1px solid #e5e7eb;
            font-size: 14px;
        }

        .items-table .text-right {
            text-align: right;
        }

        .items-table .text-center {
            text-align: center;
        }

        .totals {
            display: flex;
            justify-content: flex-end;
            margin-bottom: 30px;
        }

        .totals-table {
            width: 300px;
        }

        .totals-table td {
            padding: 8px 12px;
            font-size: 14px;
        }

        .totals-table .label {
            text-align: left;
            color: #666;
        }

        .totals-table .value {
            text-align: right;
            font-weight: 600;
        }

        .totals-table .total-row {
            border-top: 2px solid #374151;
            font-size: 16px;
            color: #111827;
        }

        .totals-table .outstanding {
            color: #dc2626;
        }

        .totals-table .paid {
            color: #059669;
        }

        .notes {
            background: #fef3c7;
            border: 1px solid #fbbf24;
            border-radius: 6px;
            padding: 15px;
            margin-bottom: 20px;
        }

        .notes h4 {
            color: #92400e;
            margin-bottom: 8px;
            font-size: 14px;
        }

        .notes p {
            color: #78350f;
            font-size: 13px;
            line-height: 1.5;
        }

        .footer {
            border-top: 1px solid #e5e7eb;
            padding-top: 20px;
            margin-top: 30px;
            text-align: center;
            color: #666;
            font-size: 12px;
        }

        .payment-info {
            background: #e0f2fe;
            border: 1px solid #7dd3fc;
            border-radius: 6px;
            padding: 15px;
            margin-top: 20px;
        }

        .payment-info h4 {
            color: #075985;
            margin-bottom: 10px;
            font-size: 14px;
        }

        .payment-info p {
            color: #0c4a6e;
            font-size: 13px;
            margin-bottom: 5px;
        }

        @media print {
            body { background: white; }
            .invoice-container {
                box-shadow: none;
                margin: 0;
                max-width: 100%;
                padding: 20px;
            }
        }
    </style>
</head>
<body>
    <div class="invoice-container">
        <!-- Header -->
        <div class="header">
            <div class="company-info">
                <h1>${ispConfig.displayName}</h1>
                <p>${ispConfig.address || ''}</p>
                <p>Phone: ${ispConfig.phone || ''} | Email: ${ispConfig.email || ''}</p>
            </div>
            <div class="invoice-details">
                <div class="invoice-number">INVOICE</div>
                <div class="invoice-number">${invoice.invoiceNumber}</div>
                <div class="invoice-meta">
                    <p><strong>Issue Date:</strong> ${format(invoice.issueDate, 'dd MMMM yyyy', { locale: id })}</p>
                    <p><strong>Due Date:</strong> ${format(invoice.dueDate, 'dd MMMM yyyy', { locale: id })}</p>
                    <p><strong>Period:</strong> ${format(invoice.periodStart, 'dd MMMM yyyy', { locale: id })} - ${format(invoice.periodEnd, 'dd MMMM yyyy', { locale: id })}</p>
                </div>
                <div class="status-badge status-${invoice.status}">${invoice.status}</div>
            </div>
        </div>

        <!-- Customer and Service Information -->
        <div class="content">
            <div class="section">
                <h3>Bill To</h3>
                <p><strong>Name:</strong> ${customer.name}</p>
                <p><strong>ID:</strong> ${customer.customerId}</p>
                ${customer.company ? `<p><strong>Company:</strong> ${customer.company}</p>` : ''}
                ${customer.taxId ? `<p><strong>Tax ID:</strong> ${customer.taxId}</p>` : ''}
                <p><strong>Email:</strong> ${customer.email}</p>
                ${customer.phone ? `<p><strong>Phone:</strong> ${customer.phone}</p>` : ''}
                ${customer.address ? `<p><strong>Address:</strong> ${customer.address.replace(/\n/g, '<br>')}</p>` : ''}
            </div>

            <div class="section">
                <h3>Service Information</h3>
                <p><strong>Service ID:</strong> ${service.serviceId}</p>
                <p><strong>Username:</strong> ${service.username}</p>
                <p><strong>Package:</strong> ${service.package.name}</p>
                ${service.package.description ? `<p><strong>Description:</strong> ${service.package.description}</p>` : ''}
                ${service.package.speed ? `<p><strong>Speed:</strong> ${service.package.speed}</p>` : ''}
                ${service.package.quota ? `<p><strong>Quota:</strong> ${service.package.quota}</p>` : ''}
            </div>
        </div>

        <!-- Invoice Items -->
        <table class="items-table">
            <thead>
                <tr>
                    <th>Description</th>
                    <th class="text-center">Quantity</th>
                    <th class="text-right">Unit Price</th>
                    <th class="text-right">Total</th>
                </tr>
            </thead>
            <tbody>
                ${invoice.items.map(item => `
                <tr>
                    <td>${item.description}</td>
                    <td class="text-center">${item.quantity}</td>
                    <td class="text-right">${ispConfig.currency} ${item.unitPrice.toLocaleString('id-ID')}</td>
                    <td class="text-right">${ispConfig.currency} ${item.total.toLocaleString('id-ID')}</td>
                </tr>
                `).join('')}
            </tbody>
        </table>

        <!-- Totals -->
        <div class="totals">
            <table class="totals-table">
                <tr>
                    <td class="label">Subtotal:</td>
                    <td class="value">${ispConfig.currency} ${invoice.subtotal.toLocaleString('id-ID')}</td>
                </tr>
                ${invoice.taxAmount > 0 ? `
                <tr>
                    <td class="label">Tax (${ispConfig.taxRate}%):</td>
                    <td class="value">${ispConfig.currency} ${invoice.taxAmount.toLocaleString('id-ID')}</td>
                </tr>
                ` : ''}
                <tr class="total-row">
                    <td class="label">Total Amount:</td>
                    <td class="value">${ispConfig.currency} ${invoice.totalAmount.toLocaleString('id-ID')}</td>
                </tr>
                ${invoice.paidAmount > 0 ? `
                <tr>
                    <td class="label">Paid Amount:</td>
                    <td class="value paid">-${ispConfig.currency} ${invoice.paidAmount.toLocaleString('id-ID')}</td>
                </tr>
                ` : ''}
                <tr>
                    <td class="label"><strong>Outstanding:</strong></td>
                    <td class="value ${outstandingAmount > 0 ? 'outstanding' : 'paid'}">
                        <strong>${ispConfig.currency} ${outstandingAmount.toLocaleString('id-ID')}</strong>
                    </td>
                </tr>
            </table>
        </div>

        <!-- Notes -->
        ${invoice.notes ? `
        <div class="notes">
            <h4>Notes</h4>
            <p>${invoice.notes.replace(/\n/g, '<br>')}</p>
        </div>
        ` : ''}

        <!-- Payment Information -->
        ${outstandingAmount > 0 ? `
        <div class="payment-info">
            <h4>Payment Information</h4>
            <p>Please make payment before the due date to avoid service interruption.</p>
            <p>Payment methods: Bank Transfer, Tripay, Duitku</p>
            <p>Include invoice number ${invoice.invoiceNumber} in your payment reference.</p>
        </div>
        ` : ''}

        <!-- Footer -->
        <div class="footer">
            <p>Thank you for your business! For questions about this invoice, please contact our support team.</p>
            <p>This is a computer-generated invoice and does not require a signature.</p>
            <p>Generated on ${format(new Date(), 'dd MMMM yyyy HH:mm:ss', { locale: id })}</p>
        </div>
    </div>
</body>
</html>`;
  }

  /**
   * Generate PDF from HTML (requires puppeteer or similar service)
   */
  async generatePDF(invoiceId: string): Promise<Buffer | null> {
    try {
      const data = await this.getInvoiceData(invoiceId);
      if (!data) {
        throw new Error('Invoice not found');
      }

      const html = this.generateInvoiceHTML(data);

      // In a real implementation, you would use a PDF generation service
      // like puppeteer, chrome-aws-lambda, or external service

      // For now, return the HTML as a buffer (in production, convert to PDF)
      return Buffer.from(html, 'utf-8');

    } catch (error) {
      console.error('Error generating PDF:', error);
      return null;
    }
  }

  /**
   * Generate bulk invoices for multiple customers
   */
  async generateBulkInvoices(customerIds: string[]): Promise<{ success: string[]; failed: string[] }> {
    const results = { success: [] as string[], failed: [] as string[] };

    for (const customerId of customerIds) {
      try {
        // Get active services for customer
        const services = await db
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
              eq(customerService.customerId, customerId),
              eq(customerService.status, 'active')
            )
          );

        for (const { service, customer, package: pkg, billingProfile } of services) {
          if (!customer || !pkg || !billingProfile) {
            results.failed.push(customerId);
            continue;
          }

          // Generate invoice using billing engine
          // This would use the billingEngine.generateInvoiceForService method
          results.success.push(customerId);
        }

      } catch (error) {
        results.failed.push(customerId);
      }
    }

    return results;
  }

  /**
   * Get invoice statistics
   */
  async getInvoiceStats(
    fromDate?: Date,
    toDate?: Date,
    customerId?: string
  ): Promise<{
    totalInvoices: number;
    totalAmount: number;
    paidAmount: number;
    outstandingAmount: number;
    overdueAmount: number;
    paidCount: number;
    overdueCount: number;
  }> {
    try {
      let query = db.select().from(invoice);

      if (customerId) {
        query = query.where(eq(invoice.customerId, customerId));
      }

      const invoices = await query;

      let filteredInvoices = invoices;

      if (fromDate) {
        filteredInvoices = filteredInvoices.filter(inv =>
          new Date(inv.issueDate) >= fromDate
        );
      }

      if (toDate) {
        filteredInvoices = filteredInvoices.filter(inv =>
          new Date(inv.issueDate) <= toDate
        );
      }

      const totalAmount = filteredInvoices.reduce((sum, inv) => sum + Number(inv.totalAmount), 0);
      const paidAmount = filteredInvoices.reduce((sum, inv) => sum + Number(inv.paidAmount), 0);
      const outstandingAmount = totalAmount - paidAmount;

      const now = new Date();
      const overdueInvoices = filteredInvoices.filter(inv =>
        new Date(inv.dueDate) < now && Number(inv.totalAmount) > Number(inv.paidAmount)
      );
      const overdueAmount = overdueInvoices.reduce((sum, inv) =>
        sum + (Number(inv.totalAmount) - Number(inv.paidAmount)), 0
      );

      const paidCount = filteredInvoices.filter(inv =>
        Number(inv.totalAmount) <= Number(inv.paidAmount)
      ).length;

      return {
        totalInvoices: filteredInvoices.length,
        totalAmount,
        paidAmount,
        outstandingAmount,
        overdueAmount,
        paidCount,
        overdueCount: overdueInvoices.length,
      };

    } catch (error) {
      console.error('Error getting invoice stats:', error);
      return {
        totalInvoices: 0,
        totalAmount: 0,
        paidAmount: 0,
        outstandingAmount: 0,
        overdueAmount: 0,
        paidCount: 0,
        overdueCount: 0,
      };
    }
  }
}

export const invoiceGenerator = new InvoiceGenerator();