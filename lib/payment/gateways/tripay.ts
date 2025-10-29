import crypto from 'crypto';

export interface TripayConfig {
  apiKey: string;
  privateKey: string;
  merchantCode: string;
  isProduction: boolean;
}

export interface TripayPaymentRequest {
  order_no: string;
  amount: number;
  method: string;
  customer_name: string;
  customer_email: string;
  customer_phone: string;
  callback_url: string;
  return_url: string;
  expired_time?: number;
  signature?: string;
}

export interface TripayPaymentResponse {
  success: boolean;
  data?: {
    reference: string;
    checkout_url: string;
    expired_time: string;
    method: string;
    amount: number;
    status: string;
  };
  message?: string;
}

export interface TripayCallbackData {
  reference: string;
  status: 'PAID' | 'UNPAID' | 'EXPIRED' | 'REFUND';
  amount: number;
  method: string;
  customer_name: string;
  customer_email: string;
  customer_phone: string;
  callback_url: string;
  return_url: string;
  expired_time: string;
  signature: string;
}

export class TripayGateway {
  private config: TripayConfig;
  private baseUrl: string;

  constructor(config: TripayConfig) {
    this.config = config;
    this.baseUrl = config.isProduction
      ? 'https://tripay.co.id/api'
      : 'https://tripay.co.id/api-sandbox';
  }

  /**
   * Get available payment channels
   */
  async getPaymentChannels(): Promise<any[]> {
    try {
      const response = await fetch(`${this.baseUrl}/payment/channel`, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${this.config.apiKey}`,
        },
      });

      if (!response.ok) {
        throw new Error(`Tripay API error: ${response.statusText}`);
      }

      const result = await response.json();
      return result.success ? result.data : [];
    } catch (error) {
      console.error('Error fetching Tripay channels:', error);
      return [];
    }
  }

  /**
   * Create payment transaction
   */
  async createPayment(request: TripayPaymentRequest): Promise<TripayPaymentResponse> {
    try {
      // Add merchant code and signature
      const payload = {
        ...request,
        merchant_code: this.config.merchantCode,
        signature: this.generateSignature(request.order_no, request.amount),
      };

      const response = await fetch(`${this.baseUrl}/transaction/create`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${this.config.apiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(`Tripay API error: ${result.message || response.statusText}`);
      }

      return {
        success: result.success,
        data: result.data,
        message: result.message,
      };

    } catch (error) {
      console.error('Error creating Tripay payment:', error);
      return {
        success: false,
        message: error instanceof Error ? error.message : 'Unknown error',
      };
    }
  }

  /**
   * Get transaction details
   */
  async getTransaction(reference: string): Promise<any> {
    try {
      const response = await fetch(`${this.baseUrl}/transaction/detail?reference=${reference}`, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${this.config.apiKey}`,
        },
      });

      if (!response.ok) {
        throw new Error(`Tripay API error: ${response.statusText}`);
      }

      const result = await response.json();
      return result.success ? result.data : null;
    } catch (error) {
      console.error('Error fetching Tripay transaction:', error);
      return null;
    }
  }

  /**
   * Validate webhook callback signature
   */
  validateCallback(callbackData: TripayCallbackData): boolean {
    try {
      const expectedSignature = this.generateCallbackSignature(callbackData);
      return callbackData.signature === expectedSignature;
    } catch (error) {
      console.error('Error validating Tripay callback:', error);
      return false;
    }
  }

  /**
   * Generate signature for payment request
   */
  private generateSignature(orderNo: string, amount: number): string {
    const data = `${this.config.merchantCode}${orderNo}${amount}`;
    return crypto.createHmac('sha256', this.config.privateKey).update(data).digest('hex');
  }

  /**
   * Generate signature for callback validation
   */
  private generateCallbackSignature(callbackData: TripayCallbackData): string {
    const data = `${callbackData.reference}${callbackData.status}${callbackData.amount}`;
    return crypto.createHmac('sha256', this.config.privateKey).update(data).digest('hex');
  }

  /**
   * Process webhook callback
   */
  async processCallback(callbackData: TripayCallbackData): Promise<{
    success: boolean;
    reference: string;
    status: string;
    amount: number;
    message?: string;
  }> {
    try {
      // Validate signature
      if (!this.validateCallback(callbackData)) {
        return {
          success: false,
          reference: callbackData.reference,
          status: callbackData.status,
          amount: callbackData.amount,
          message: 'Invalid signature',
        };
      }

      // Get transaction details to verify
      const transaction = await this.getTransaction(callbackData.reference);
      if (!transaction) {
        return {
          success: false,
          reference: callbackData.reference,
          status: callbackData.status,
          amount: callbackData.amount,
          message: 'Transaction not found',
        };
      }

      return {
        success: true,
        reference: callbackData.reference,
        status: callbackData.status,
        amount: callbackData.amount,
      };

    } catch (error) {
      console.error('Error processing Tripay callback:', error);
      return {
        success: false,
        reference: callbackData.reference,
        status: callbackData.status,
        amount: callbackData.amount,
        message: error instanceof Error ? error.message : 'Unknown error',
      };
    }
  }

  /**
   * Format payment method for display
   */
  static formatPaymentMethod(code: string): string {
    const methods: Record<string, string> = {
      'MYBVA': 'BCA Virtual Account',
      'MYBVA2': 'BCA Virtual Account (Syariah)',
      'PERMATAVA': 'Permata Virtual Account',
      'BNIVA': 'BNI Virtual Account',
      'BRIVA': 'BRI Virtual Account',
      'MANDIRIVA': 'Mandiri Virtual Account',
      'BNCVA': 'BNC Virtual Account',
      'SMSVA': 'Sinarmas Virtual Account',
      'MUAMALATVA': 'Muamalat Virtual Account',
      'CIMBVA': 'CIMB Niaga Virtual Account',
      'ALFAVA': 'Alfamart',
      'ALFAMARTVA': 'Alfamart (Baru)',
      'INDOMARETVA': 'Indomaret',
      'QRIS': 'QRIS',
      'QRISC': 'QRIS (Custom)',
      'SHOPEEPAY': 'ShopeePay',
      'OVO': 'OVO',
      'DANA': 'DANA',
      'LINKAJA': 'LinkAja',
      'ASTRAPAY': 'AstraPay',
      'JENIUSPAY': 'Jenius Pay',
      'BCAKLIKPAY': 'BCA KlikPay',
      'MANDIRICLICKPAY': 'Mandiri ClickPay',
      'CIMBCLICK': 'CIMB Click',
      'OCBC': 'OCBC Click',
      'BCAKLIKBCA': 'BCA Klik BCA',
      'BCAMOBILE': 'BCA Mobile',
      'MANDIRIMOBILE': 'Mandiri Mobile',
      'BIMOBC': 'BIMOBC',
      'BRIMOBILE': 'BRI Mobile',
      'BNIMOBC': 'BNI Mobile',
      'MUAMALATMOBILE': 'Muamalat Mobile',
      'PERMATAMOBILE': 'Permata Mobile',
      'STANDARDCHARTEREDMOBILE': 'Standard Chartered Mobile',
      'DANAMOBILE': 'DANA Mobile',
      'OVOE-WALLET': 'OVO E-Wallet',
      'LINKAJAE-WALLET': 'LinkAja E-Wallet',
      'ASTRAPAYE-WALLET': 'AstraPay E-Wallet',
      'JENIUSPAYE-WALLET': 'Jenius Pay E-Wallet',
      'QRISE-WALLET': 'QRIS E-Wallet',
      'QRISCE-WALLET': 'QRIS Custom E-Wallet',
      'SHOPEEPAYE-WALLET': 'ShopeePay E-Wallet',
    };

    return methods[code] || code;
  }

  /**
   * Get payment method category
   */
  static getPaymentCategory(code: string): 'virtual_account' | 'ewallet' | 'retail' | 'qris' | 'credit_card' | 'bank_transfer' {
    if (code.includes('VA') || code.includes('VIRTUAL_ACCOUNT')) {
      return 'virtual_account';
    }
    if (['OVO', 'DANA', 'LINKAJA', 'SHOPEEPAY', 'ASTRAPAY', 'JENIUSPAY'].includes(code)) {
      return 'ewallet';
    }
    if (['ALFAVA', 'ALFAMARTVA', 'INDOMARETVA'].includes(code)) {
      return 'retail';
    }
    if (code.includes('QRIS')) {
      return 'qris';
    }
    if (code.includes('CLICK') || code.includes('PAY')) {
      return 'credit_card';
    }
    return 'bank_transfer';
  }
}

// Create singleton instance with config from environment
export const tripayGateway = new TripayGateway({
  apiKey: process.env.TRIPAY_API_KEY || '',
  privateKey: process.env.TRIPAY_PRIVATE_KEY || '',
  merchantCode: process.env.TRIPAY_MERCHANT_CODE || '',
  isProduction: process.env.NODE_ENV === 'production',
});