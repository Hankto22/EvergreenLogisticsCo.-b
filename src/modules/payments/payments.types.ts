export interface PaymentData {
  invoiceId: string;
  amount: number;
  currency?: string;
  reference: string;
  paystackRef?: string;
  paymentMethod?: string;
}

export interface PaystackInitResponse {
  authorization_url: string;
  access_code: string;
  reference: string;
}

export interface PaystackVerifyResponse {
  status: boolean;
  message: string;
  data: {
    id: number;
    reference: string;
    amount: number;
    currency: string;
    status: string;
    paid_at: string;
    created_at: string;
  };
}

export interface UpdateInvoicePaymentRequest {
  amount?: number;
  currency?: string;
  paymentMethod?: string;
  action?: 'cancel' | 'update';
}
