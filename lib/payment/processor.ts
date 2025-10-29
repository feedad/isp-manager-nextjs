import { db } from '@/db';
import { payment, invoice, customer, customerService } from '@/db/schema';
import { eq } from 'drizzle-orm';
import { tripayGateway, TripayPaymentRequest } from './gateways/tripay';
import { duitkuGateway, DuitkuPaymentRequest } from './gateways/duitku';
import { billingEngine } from '@/lib/billing/engine';
import { auditLog } from '@/db/schema';

export interface PaymentRequest {
  invoiceId: string;
  amount: number;
  method: 'tripay' | 'duitku' | 'manual' | 'transfer';
  paymentChannel?: string;
  customerInfo: {
    name: string;
    email: string;
    phone: string;
  };
  returnUrl?: string;
  callbackUrl?: string;
}

export interface PaymentResult {
  success: boolean;
  reference?: string;
  checkoutUrl?: string;
  paymentUrl?: string;
  vaNumber?: string;
  qrString?: string;
  message?: string;
  data?: any;
}

export class PaymentProcessor {
  /**
   * Create payment transaction
   */
  async createPayment(request: PaymentRequest): Promise<PaymentResult> {
    try {
      // Validate invoice and get details
      const [invoiceRecord] = await db
        .select({
          invoice: invoice,
          customer: customer,
          service: customerService,
        })
        .from(invoice)
        .leftJoin(customer, eq(invoice.customerId, customer.id))
        .leftJoin(customerService, eq(invoice.serviceId, customerService.id))
        .where(eq(invoice.id, request.invoiceId))
        .limit(1);

      if (!invoiceRecord) {
        return {
          success: false,
          message: 'Invoice not found',
        };
      }

      const { invoice: inv, customer: cust } = invoiceRecord;

      // Check if invoice is fully paid
      const outstandingAmount = Number(inv.totalAmount) - Number(inv.paidAmount);
      if (outstandingAmount <= 0) {
        return {
          success: false,
          message: 'Invoice is already fully paid',
        };
      }

      // Validate payment amount
      if (request.amount > outstandingAmount) {
        return {
          success: false,
          message: `Payment amount exceeds outstanding balance of ${outstandingAmount.toLocaleString()}`,
        };
      }

      // Create payment record
      const [paymentRecord] = await db
        .insert(payment)
        .values({
          invoiceId: request.invoiceId,
          paymentNumber: `PAY-${Date.now()}`,
          amount: request.amount,
          method: request.method,
          status: 'pending',
          expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000), // 24 hours
          createdAt: new Date(),
          updatedAt: new Date(),
        })
        .returning();

      // Process payment based on method
      let result: PaymentResult;

      switch (request.method) {
        case 'tripay':
          result = await this.createTripayPayment(request, paymentRecord.id, inv.invoiceNumber);
          break;
        case 'duitku':
          result = await this.createDuitkuPayment(request, paymentRecord.id, inv.invoiceNumber);
          break;
        case 'manual':
        case 'transfer':
          result = await this.createManualPayment(request, paymentRecord.id);
          break;
        default:
          result = {
            success: false,
            message: 'Invalid payment method',
          };
      }

      // Update payment record with gateway response
      if (result.success) {
        await db
          .update(payment)
          .set({
            gateway: request.method,
            gatewayReference: result.reference,
            gatewayFee: 0, // Would be calculated based on payment method
            metadata: result.data,
            updatedAt: new Date(),
          })
          .where(eq(payment.id, paymentRecord.id));
      } else {
        // Mark payment as failed
        await db
          .update(payment)
          .set({
            status: 'failed',
            metadata: { error: result.message },
            updatedAt: new Date(),
          })
          .where(eq(payment.id, paymentRecord.id));
      }

      return result;

    } catch (error) {
      console.error('Error creating payment:', error);
      return {
        success: false,
        message: error instanceof Error ? error.message : 'Unknown error',
      };
    }
  }

  /**
   * Create Tripay payment
   */
  private async createTripayPayment(
    request: PaymentRequest,
    paymentId: string,
    invoiceNumber: string
  ): Promise<PaymentResult> {
    try {
      const tripayRequest: TripayPaymentRequest = {
        order_no: invoiceNumber,
        amount: request.amount,
        method: request.paymentChannel || '',
        customer_name: request.customerInfo.name,
        customer_email: request.customerInfo.email,
        customer_phone: request.customerInfo.phone,
        callback_url: request.callbackUrl || `${process.env.NEXT_PUBLIC_APP_URL}/api/payments/webhook/tripay`,
        return_url: request.returnUrl || `${process.env.NEXT_PUBLIC_APP_URL}/customer/billing?invoice=${request.invoiceId}`,
        expired_time: Math.floor(Date.now() / 1000) + 24 * 60 * 60, // 24 hours
      };

      const response = await tripayGateway.createPayment(tripayRequest);

      if (response.success && response.data) {
        return {
          success: true,
          reference: response.data.reference,
          checkoutUrl: response.data.checkout_url,
          message: 'Payment created successfully',
          data: response.data,
        };
      } else {
        return {
          success: false,
          message: response.message || 'Failed to create Tripay payment',
        };
      }

    } catch (error) {
      console.error('Error creating Tripay payment:', error);
      return {
        success: false,
        message: error instanceof Error ? error.message : 'Unknown error',
      };
    }
  }

  /**
   * Create Duitku payment
   */
  private async createDuitkuPayment(
    request: PaymentRequest,
    paymentId: string,
    invoiceNumber: string
  ): Promise<PaymentResult> {
    try {
      const duitkuRequest: DuitkuPaymentRequest = {
        merchantCode: process.env.DUITKU_MERCHANT_CODE!,
        paymentAmount: request.amount,
        merchantOrderId: invoiceNumber,
        productDetails: `Payment for invoice ${invoiceNumber}`,
        customerVaName: request.customerInfo.name,
        email: request.customerInfo.email,
        phoneNumber: request.customerInfo.phone,
        itemDetails: [
          {
            name: `Invoice ${invoiceNumber}`,
            price: request.amount,
            quantity: 1,
          },
        ],
        customerDetail: {
          firstName: request.customerInfo.name,
          lastName: '',
          email: request.customerInfo.email,
          phoneNumber: request.customerInfo.phone,
          billingAddress: {
            address: 'Customer Address',
            city: 'Jakarta',
            postalCode: '12345',
            countryCode: '62',
          },
        },
        callbackUrl: request.callbackUrl || `${process.env.NEXT_PUBLIC_APP_URL}/api/payments/webhook/duitku`,
        returnUrl: request.returnUrl || `${process.env.NEXT_PUBLIC_APP_URL}/customer/billing?invoice=${request.invoiceId}`,
        expiryPeriod: 24,
        paymentMethod: request.paymentChannel || '',
      };

      const response = await duitkuGateway.createPayment(duitkuRequest);

      if (response.statusCode === '00') {
        return {
          success: true,
          reference: response.reference,
          paymentUrl: response.paymentUrl,
          vaNumber: response.vaNumber,
          qrString: response.qrString,
          message: 'Payment created successfully',
          data: response,
        };
      } else {
        return {
          success: false,
          message: response.statusMessage || 'Failed to create Duitku payment',
        };
      }

    } catch (error) {
      console.error('Error creating Duitku payment:', error);
      return {
        success: false,
        message: error instanceof Error ? error.message : 'Unknown error',
      };
    }
  }

  /**
   * Create manual/bank transfer payment
   */
  private async createManualPayment(
    request: PaymentRequest,
    paymentId: string
  ): Promise<PaymentResult> {
    try {
      // For manual payments, just return payment instructions
      return {
        success: true,
        reference: paymentId,
        message: 'Please complete the manual payment and upload proof',
        data: {
          paymentId,
          amount: request.amount,
          bankAccounts: [
            {
              bank: 'BCA',
              accountNumber: '1234567890',
              accountName: 'ISP Management System',
            },
            {
              bank: 'Mandiri',
              accountNumber: '0987654321',
              accountName: 'ISP Management System',
            },
          ],
        },
      };

    } catch (error) {
      console.error('Error creating manual payment:', error);
      return {
        success: false,
        message: error instanceof Error ? error.message : 'Unknown error',
      };
    }
  }

  /**
   * Process payment webhook callback
   */
  async processWebhook(
    gateway: 'tripay' | 'duitku',
    callbackData: any
  ): Promise<{ success: boolean; message: string }> {
    try {
      let result;

      switch (gateway) {
        case 'tripay':
          result = await tripayGateway.processCallback(callbackData);
          break;
        case 'duitku':
          result = await duitkuGateway.processCallback(callbackData);
          break;
        default:
          return {
            success: false,
            message: 'Invalid gateway',
          };
      }

      if (!result.success) {
        return {
          success: false,
          message: result.message || 'Invalid callback data',
        };
      }

      // Find payment record
      const [paymentRecord] = await db
        .select({
          payment: payment,
          invoice: invoice,
        })
        .from(payment)
        .leftJoin(invoice, eq(payment.invoiceId, invoice.id))
        .where(eq(payment.gatewayReference, result.reference))
        .limit(1);

      if (!paymentRecord) {
        return {
          success: false,
          message: 'Payment record not found',
        };
      }

      const { payment: pay, invoice: inv } = paymentRecord;

      // Check if payment is already processed
      if (pay.status === 'success') {
        return {
          success: true,
          message: 'Payment already processed',
        };
      }

      // Process the payment
      const isPaid = gateway === 'tripay'
        ? result.status === 'PAID'
        : result.status === '00'; // Duitku success code

      if (isPaid) {
        await billingEngine.processPayment(
          inv.id,
          Number(pay.amount),
          pay.method as any,
          result.reference
        );

        // Log the webhook processing
        await db.insert(auditLog).values({
          action: 'payment_webhook_processed',
          entity: 'payment',
          entityId: pay.id,
          oldValues: {
            status: pay.status,
          },
          newValues: {
            status: 'success',
            gateway,
            reference: result.reference,
            amount: result.amount,
          },
          createdAt: new Date(),
        });

        return {
          success: true,
          message: 'Payment processed successfully',
        };
      } else {
        // Handle failed payments
        await db
          .update(payment)
          .set({
            status: 'failed',
            metadata: {
              ...pay.metadata,
              webhookStatus: result.status,
              webhookMessage: result.message,
            },
            updatedAt: new Date(),
          })
          .where(eq(payment.id, pay.id));

        return {
          success: true,
          message: 'Payment status updated to failed',
        };
      }

    } catch (error) {
      console.error('Error processing webhook:', error);
      return {
        success: false,
        message: error instanceof Error ? error.message : 'Unknown error',
      };
    }
  }

  /**
   * Get available payment channels
   */
  async getPaymentChannels(amount: number): Promise<{
    tripay?: any[];
    duitku?: any[];
  }> {
    try {
      const [tripayChannels, duitkuChannels] = await Promise.all([
        tripayGateway.getPaymentChannels(),
        duitkuGateway.getPaymentMethods(amount),
      ]);

      return {
        tripay: tripayChannels,
        duitku: duitkuChannels,
      };

    } catch (error) {
      console.error('Error fetching payment channels:', error);
      return {};
    }
  }

  /**
   * Cancel payment
   */
  async cancelPayment(paymentId: string): Promise<{ success: boolean; message: string }> {
    try {
      const [paymentRecord] = await db
        .select()
        .from(payment)
        .where(eq(payment.id, paymentId))
        .limit(1);

      if (!paymentRecord) {
        return {
          success: false,
          message: 'Payment not found',
        };
      }

      // Only allow cancellation of pending payments
      if (paymentRecord.status !== 'pending') {
        return {
          success: false,
          message: 'Cannot cancel payment - payment is already processed',
        };
      }

      await db
        .update(payment)
        .set({
          status: 'failed',
          metadata: {
            ...paymentRecord.metadata,
            cancelledAt: new Date(),
            cancelledReason: 'User cancellation',
          },
          updatedAt: new Date(),
        })
        .where(eq(payment.id, paymentId));

      return {
        success: true,
        message: 'Payment cancelled successfully',
      };

    } catch (error) {
      console.error('Error cancelling payment:', error);
      return {
        success: false,
        message: error instanceof Error ? error.message : 'Unknown error',
      };
    }
  }

  /**
   * Get payment status
   */
  async getPaymentStatus(paymentId: string): Promise<any> {
    try {
      const [paymentRecord] = await db
        .select({
          payment: payment,
          invoice: invoice,
        })
        .from(payment)
        .leftJoin(invoice, eq(payment.invoiceId, invoice.id))
        .where(eq(payment.id, paymentId))
        .limit(1);

      if (!paymentRecord) {
        return null;
      }

      const { payment: pay, invoice: inv } = paymentRecord;

      // Check with gateway for real-time status
      let gatewayStatus = null;
      if (pay.gatewayReference && pay.gateway) {
        try {
          if (pay.gateway === 'tripay') {
            gatewayStatus = await tripayGateway.getTransaction(pay.gatewayReference);
          } else if (pay.gateway === 'duitku') {
            gatewayStatus = await duitkuGateway.getTransactionStatus(inv.invoiceNumber);
          }
        } catch (error) {
          console.error('Error fetching gateway status:', error);
        }
      }

      return {
        payment: pay,
        invoice: inv,
        gatewayStatus,
        outstandingAmount: inv ? Number(inv.totalAmount) - Number(inv.paidAmount) : 0,
      };

    } catch (error) {
      console.error('Error getting payment status:', error);
      return null;
    }
  }
}

export const paymentProcessor = new PaymentProcessor();