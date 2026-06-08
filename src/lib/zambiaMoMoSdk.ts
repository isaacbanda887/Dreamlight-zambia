export type MoMoProvider = 'MTN Mobile Money' | 'Airtel Money' | 'Zamtel Kwacha';

export interface MoMoTransactionInit {
  provider: MoMoProvider;
  phoneNumber: string;
  amount: number;
  itemsCount?: number;
}

export interface MoMoTransactionResult {
  success: boolean;
  transactionId: string;
  provider: string;
  amount: number;
  settledAt: string;
  paymentStatus: 'completed' | 'pending' | 'failed';
  subscriberNumber: string;
  receiptMessage?: string;
  error?: string;
}

export class ZambiaMoMoSDK {
  private static apiEndpoint = '/api/pay-mobile-money';

  /**
   * Validates if a phone number is a valid Zambian mobile number for MTN, Airtel, or Zamtel.
   */
  public static validatePhoneNumber(phoneNumber: string): { isValid: boolean; error?: string } {
    const cleanPhone = phoneNumber.replace(/[\s\-\+]/g, "");
    
    // Zambian mobile number format regex: e.g. starts with 260 or 0, followed by 97, 96, 95, 77, 76, 75, then 7 digits.
    const isZambianNum = /^(260|0)(97|96|95|77|76|75)\d{7}$/.test(cleanPhone);
    
    if (!isZambianNum) {
      return {
        isValid: false,
        error: "Invalid Zambian Phone Number. Prefix must start with 097, 096, 095, 077, 076, or 075, followed by 7 digits."
      };
    }
    return { isValid: true };
  }

  /**
   * Initiates an automated Mobile Money payment (PIN-push USSD pop-up) using the gateway or client simulation.
   */
  public static async pay(params: MoMoTransactionInit): Promise<MoMoTransactionResult> {
    // 1. Client-Side Validation
    const validation = this.validatePhoneNumber(params.phoneNumber);
    if (!validation.isValid) {
      return {
        success: false,
        transactionId: '',
        provider: params.provider,
        amount: params.amount,
        settledAt: new Date().toISOString(),
        paymentStatus: 'failed',
        subscriberNumber: params.phoneNumber,
        error: validation.error
      };
    }

    try {
      // Hit the real backend custom Express server or gateway endpoint
      const response = await fetch(this.apiEndpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          phoneNumber: params.phoneNumber,
          provider: params.provider,
          amount: params.amount,
          itemsCount: params.itemsCount || 1
        })
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        return {
          success: false,
          transactionId: '',
          provider: params.provider,
          amount: params.amount,
          settledAt: new Date().toISOString(),
          paymentStatus: 'failed',
          subscriberNumber: params.phoneNumber,
          error: data.error || "A secure connection timeout blocked the payment carrier push."
        };
      }

      return {
        success: true,
        transactionId: data.transactionId,
        provider: data.provider || params.provider,
        amount: data.amount || params.amount,
        settledAt: data.settledAt || new Date().toISOString(),
        paymentStatus: 'completed',
        subscriberNumber: data.subscriberNumber || params.phoneNumber,
        receiptMessage: data.receiptMessage
      };

    } catch (err: any) {
      return {
        success: false,
        transactionId: '',
        provider: params.provider,
        amount: params.amount,
        settledAt: new Date().toISOString(),
        paymentStatus: 'failed',
        subscriberNumber: params.phoneNumber,
        error: err.message || "Network request failed. Ensure payment server is running."
      };
    }
  }
}
