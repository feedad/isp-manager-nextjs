import crypto from 'crypto';

export interface DuitkuConfig {
  apiKey: string;
  merchantCode: string;
  signatureKey: string;
  isProduction: boolean;
}

export interface DuitkuPaymentRequest {
  merchantCode: string;
  paymentAmount: number;
  merchantOrderId: string;
  productDetails: string;
  customerVaName: string;
  email: string;
  phoneNumber: string;
  itemDetails: Array<{
    name: string;
    price: number;
    quantity: number;
  }>;
  customerDetail: {
    firstName: string;
    lastName?: string;
    email: string;
    phoneNumber: string;
    billingAddress?: {
      address: string;
      city: string;
      postalCode: string;
      countryCode: string;
    };
    shippingAddress?: {
      address: string;
      city: string;
      postalCode: string;
      countryCode: string;
    };
  };
  callbackUrl: string;
  returnUrl: string;
  expiryPeriod: number;
  paymentMethod: string;
}

export interface DuitkuPaymentResponse {
  statusCode: string;
  statusMessage: string;
  reference: string;
  vaNumber?: string;
  qrString?: string;
  paymentUrl?: string;
  merchantOrderId: string;
  amount: number;
}

export interface DuitkuCallbackData {
  merchantCode: string;
  amount: number;
  merchantOrderId: string;
  productDetail: string;
  additionalParam: string;
  paymentMethod: string;
  resultCode: string;
  merchantUserId: string;
  reference: string;
  signature: string;
  spUserHash: string;
}

export class DuitkuGateway {
  private config: DuitkuConfig;
  private baseUrl: string;

  constructor(config: DuitkuConfig) {
    this.config = config;
    this.baseUrl = config.isProduction
      ? 'https://passport.duitku.com'
      : 'https://sandbox.duitku.com';
  }

  /**
   * Get available payment methods
   */
  async getPaymentMethods(amount: number): Promise<any[]> {
    try {
      const timestamp = Math.floor(Date.now() / 1000);
      const signature = this.generateSignature(timestamp.toString());

      const response = await fetch(`${this.baseUrl}/webapi/api/merchant/paymentmethod/getpaymentmethod`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json',
        },
        body: JSON.stringify({
          email: 'customer@example.com',
          paymentAmount: amount,
          merchantCode: this.config.merchantCode,
          signature,
          timestamp,
        }),
      });

      if (!response.ok) {
        throw new Error(`Duitku API error: ${response.statusText}`);
      }

      const result = await response.json();
      return result.paymentFee || [];
    } catch (error) {
      console.error('Error fetching Duitku payment methods:', error);
      return [];
    }
  }

  /**
   * Create payment transaction
   */
  async createPayment(request: DuitkuPaymentRequest): Promise<DuitkuPaymentResponse> {
    try {
      const timestamp = Math.floor(Date.now() / 1000);
      const signature = this.generateSignatureForPayment(request.merchantOrderId, request.paymentAmount, timestamp.toString());

      const payload = {
        ...request,
        merchantCode: this.config.merchantCode,
        signature,
        timestamp,
      };

      const response = await fetch(`${this.baseUrl}/webapi/api/merchant/v2/inquiry`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json',
        },
        body: JSON.stringify(payload),
      });

      const result = await response.json();

      if (result.statusCode !== '00') {
        throw new Error(`Duitku API error: ${result.statusMessage}`);
      }

      return result;

    } catch (error) {
      console.error('Error creating Duitku payment:', error);
      return {
        statusCode: '500',
        statusMessage: error instanceof Error ? error.message : 'Unknown error',
        reference: '',
        merchantOrderId: request.merchantOrderId,
        amount: request.paymentAmount,
      };
    }
  }

  /**
   * Get transaction status
   */
  async getTransactionStatus(merchantOrderId: string): Promise<any> {
    try {
      const timestamp = Math.floor(Date.now() / 1000);
      const signature = this.generateSignatureForStatus(merchantOrderId, timestamp.toString());

      const response = await fetch(`${this.baseUrl}/webapi/api/merchant/transactionStatus`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json',
        },
        body: JSON.stringify({
          merchantCode: this.config.merchantCode,
          merchantOrderId,
          signature,
          timestamp,
        }),
      });

      if (!response.ok) {
        throw new Error(`Duitku API error: ${response.statusText}`);
      }

      return await response.json();
    } catch (error) {
      console.error('Error fetching Duitku transaction status:', error);
      return null;
    }
  }

  /**
   * Validate webhook callback
   */
  validateCallback(callbackData: DuitkuCallbackData): boolean {
    try {
      const expectedSignature = this.generateCallbackSignature(callbackData);
      return callbackData.signature === expectedSignature;
    } catch (error) {
      console.error('Error validating Duitku callback:', error);
      return false;
    }
  }

  /**
   * Generate signature for payment methods request
   */
  private generateSignature(timestamp: string): string {
    const data = this.config.merchantCode + timestamp;
    return crypto.createHmac('sha256', this.config.signatureKey).update(data).digest('hex');
  }

  /**
   * Generate signature for payment request
   */
  private generateSignatureForPayment(merchantOrderId: string, amount: number, timestamp: string): string {
    const data = this.config.merchantCode + merchantOrderId + amount + timestamp;
    return crypto.createHmac('sha256', this.config.signatureKey).update(data).digest('hex');
  }

  /**
   * Generate signature for transaction status
   */
  private generateSignatureForStatus(merchantOrderId: string, timestamp: string): string {
    const data = this.config.merchantCode + merchantOrderId + timestamp;
    return crypto.createHmac('sha256', this.config.signatureKey).update(data).digest('hex');
  }

  /**
   * Generate signature for callback validation
   */
  private generateCallbackSignature(callbackData: DuitkuCallbackData): string {
    const data = callbackData.merchantCode + callbackData.amount + callbackData.merchantOrderId;
    return crypto.createHmac('sha256', this.config.signatureKey).update(data).digest('hex');
  }

  /**
   * Process webhook callback
   */
  async processCallback(callbackData: DuitkuCallbackData): Promise<{
    success: boolean;
    reference: string;
    status: string;
    amount: number;
    merchantOrderId: string;
    message?: string;
  }> {
    try {
      // Validate signature
      if (!this.validateCallback(callbackData)) {
        return {
          success: false,
          reference: callbackData.reference,
          status: callbackData.resultCode,
          amount: callbackData.amount,
          merchantOrderId: callbackData.merchantOrderId,
          message: 'Invalid signature',
        };
      }

      // Get transaction details to verify
      const transaction = await this.getTransactionStatus(callbackData.merchantOrderId);
      if (!transaction) {
        return {
          success: false,
          reference: callbackData.reference,
          status: callbackData.resultCode,
          amount: callbackData.amount,
          merchantOrderId: callbackData.merchantOrderId,
          message: 'Transaction not found',
        };
      }

      return {
        success: true,
        reference: callbackData.reference,
        status: transaction.statusCode,
        amount: callbackData.amount,
        merchantOrderId: callbackData.merchantOrderId,
      };

    } catch (error) {
      console.error('Error processing Duitku callback:', error);
      return {
        success: false,
        reference: callbackData.reference,
        status: callbackData.resultCode,
        amount: callbackData.amount,
        merchantOrderId: callbackData.merchantOrderId,
        message: error instanceof Error ? error.message : 'Unknown error',
      };
    }
  }

  /**
   * Format payment method for display
   */
  static formatPaymentMethod(code: string): string {
    const methods: Record<string, string> = {
      'VC': 'Credit Card',
      'MY': 'Maybank Virtual Account',
      'M2': 'BCA Virtual Account',
      'M1': 'BNI Virtual Account',
      'C1': 'CIMB Niaga Virtual Account',
      'I1': 'Mandiri Bill Payment',
      'I2': 'Permata Virtual Account',
      'A1': 'ATM Bersama',
      'B1': 'BRI Virtual Account',
      'BT': 'BCA KlikPay',
      'MT': 'Mandiri ClickPay',
      'CM': 'cMOVA',
      'D1': 'Danamon Online Banking',
      'E1': 'Muamalat Online Banking',
      'F1': 'CIMB Clicks',
      'G1': 'Other Bank Online Banking',
      'H1': 'KlikBCA',
      'I3': 'e-Pay BRI',
      'J1': 'Telkomsel Cash',
      'K1': 'XL Cash',
      'L1': 'Indosat Dompetku',
      'M3': 'Mandiri E-Cash',
      'N1': 'TCASH',
      'O1': 'DOKU Wallet',
      'P1': 'Alfamart',
      'Q1': 'Kredivo',
      'R1': 'ShopeePay',
      'S1': 'Akulaku',
      'T1': 'OVO',
      'U1': 'DANA',
      'V1': 'LinkAja',
      'W1': 'Gopay',
      'X1': 'QRIS',
      'Y1': 'Indomaret',
    };

    return methods[code] || code;
  }

  /**
   * Get payment method category
   */
  static getPaymentCategory(code: string): 'virtual_account' | 'ewallet' | 'retail' | 'qris' | 'credit_card' | 'bank_transfer' {
    if (['M2', 'M1', 'C1', 'I2', 'B1', 'MY', 'I1'].includes(code)) {
      return 'virtual_account';
    }
    if (['T1', 'U1', 'V1', 'W1', 'R1', 'N1', 'M3', 'O1', 'J1', 'K1', 'L1'].includes(code)) {
      return 'ewallet';
    }
    if (['P1', 'Y1'].includes(code)) {
      return 'retail';
    }
    if (code === 'X1') {
      return 'qris';
    }
    if (code === 'VC') {
      return 'credit_card';
    }
    return 'bank_transfer';
  }
}

// Create singleton instance with config from environment
export const duitkuGateway = new DuitkuGateway({
  apiKey: process.env.DUITKU_API_KEY || '',
  merchantCode: process.env.DUITKU_MERCHANT_CODE || '',
  signatureKey: process.env.DUITKU_SIGNATURE_KEY || '',
  isProduction: process.env.NODE_ENV === 'production',
});