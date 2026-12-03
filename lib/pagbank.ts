// PagBank Integration Service
// CN AI Developers - Payment processing with PagBank API

export interface PagBankConfig {
  apiKey: string;
  apiSecret: string;
  environment: "sandbox" | "production";
  webhookSecret: string;
}

export interface PagBankChargeRequest {
  reference_id: string;
  customer: {
    name: string;
    email: string;
    tax_id: string;
    phone?: string;
  };
  items: Array<{
    reference_id: string;
    name: string;
    quantity: number;
    unit_amount: number;
  }>;
  charges: Array<{
    reference_id: string;
    amount: {
      value: number;
      currency: "BRL";
    };
    payment_method: {
      type: "PIX" | "CREDIT_CARD" | "BOLETO";
      installments?: number;
      capture?: boolean;
    };
  }>;
  notification_urls?: string[];
}

export interface PagBankChargeResponse {
  id: string;
  status: "CREATED" | "PROCESSING" | "PAID" | "FAILED" | "CANCELLED" | "REFUNDED";
  amount: {
    value: number;
    currency: "BRL";
    paid: number;
  };
  charges: Array<{
    id: string;
    status: string;
    payment_method: {
      type: string;
      pix?: {
        qr_code: string;
        qr_code_base64: string;
        expires_at: string;
      };
      credit_card?: {
        brand: string;
        last_four: string;
      };
    };
    paid_at?: string;
  }>;
  created_at: string;
  updated_at: string;
  links: Array<{
    rel: string;
    href: string;
    method: string;
  }>;
}

export interface PagBankWebhookPayload {
  id: string;
  type: string;
  created_at: string;
  data: {
    id: string;
    status: string;
    amount: {
      value: number;
      currency: "BRL";
    };
    charges: Array<{
      id: string;
      status: string;
      payment_method: {
        type: string;
      };
    }>;
  };
}

class PagBankService {
  private config: PagBankConfig;
  private baseUrl: string;

  constructor(config: PagBankConfig) {
    this.config = config;
    this.baseUrl = config.environment === "production"
      ? "https://api.pagbank.com.br"
      : "https://sandbox.api.pagbank.com.br";
  }

  private async request<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
    const url = `${this.baseUrl}${endpoint}`;

    const response = await fetch(url, {
      ...options,
      headers: {
        "Authorization": `Bearer ${this.config.apiKey}`,
        "Content-Type": "application/json",
        "Accept": "application/json",
        ...options.headers,
      },
    });

    if (!response.ok) {
      const error = await response.json().catch(() => ({ message: "Unknown error" }));
      throw new Error(`PagBank API Error: ${error.message || response.statusText}`);
    }

    return response.json();
  }

  // Create a new charge/order
  async createCharge(data: PagBankChargeRequest): Promise<PagBankChargeResponse> {
    return this.request<PagBankChargeResponse>("/orders", {
      method: "POST",
      body: JSON.stringify(data),
    });
  }

  // Get charge details
  async getCharge(chargeId: string): Promise<PagBankChargeResponse> {
    return this.request<PagBankChargeResponse>(`/orders/${chargeId}`);
  }

  // Cancel a charge
  async cancelCharge(chargeId: string): Promise<PagBankChargeResponse> {
    return this.request<PagBankChargeResponse>(`/orders/${chargeId}/cancel`, {
      method: "POST",
    });
  }

  // Refund a charge
  async refundCharge(chargeId: string, amount?: number): Promise<PagBankChargeResponse> {
    return this.request<PagBankChargeResponse>(`/orders/${chargeId}/refund`, {
      method: "POST",
      body: JSON.stringify(amount ? { amount: { value: amount, currency: "BRL" } } : {}),
    });
  }

  // Create subscription (recurring)
  async createSubscription(data: {
    reference_id: string;
    customer: {
      name: string;
      email: string;
      tax_id: string;
    };
    plan: {
      name: string;
      amount: {
        value: number;
        currency: "BRL";
      };
      interval: "MONTHLY" | "QUARTERLY" | "SEMI_ANNUAL" | "ANNUAL";
      trial_days?: number;
    };
    payment_method: {
      type: "CREDIT_CARD";
    };
    notification_urls?: string[];
  }): Promise<any> {
    return this.request("/subscriptions", {
      method: "POST",
      body: JSON.stringify(data),
    });
  }

  // Get subscription
  async getSubscription(subscriptionId: string): Promise<any> {
    return this.request(`/subscriptions/${subscriptionId}`);
  }

  // Cancel subscription
  async cancelSubscription(subscriptionId: string): Promise<any> {
    return this.request(`/subscriptions/${subscriptionId}/cancel`, {
      method: "POST",
    });
  }

  // Verify webhook signature
  verifyWebhook(payload: string, signature: string): boolean {
    // Implementation depends on PagBank's specific webhook verification method
    // This is a placeholder - implement according to PagBank documentation
    const crypto = require("crypto");
    const expectedSignature = crypto
      .createHmac("sha256", this.config.webhookSecret)
      .update(payload)
      .digest("hex");

    return crypto.timingSafeEqual(
      Buffer.from(signature),
      Buffer.from(expectedSignature)
    );
  }

  // Parse webhook payload
  parseWebhook(payload: any): PagBankWebhookPayload {
    return {
      id: payload.id,
      type: payload.type,
      created_at: payload.created_at,
      data: payload.data,
    };
  }
}

// Singleton instance
let pagbankInstance: PagBankService | null = null;

export function getPagBankService(): PagBankService {
  if (!pagbankInstance) {
    const config: PagBankConfig = {
      apiKey: process.env.PAGBANK_API_KEY || "",
      apiSecret: process.env.PAGBANK_API_SECRET || "",
      environment: (process.env.PAGBANK_ENVIRONMENT as "sandbox" | "production") || "sandbox",
      webhookSecret: process.env.PAGBANK_WEBHOOK_SECRET || "",
    };
    pagbankInstance = new PagBankService(config);
  }
  return pagbankInstance;
}

export function createPagBankService(config: PagBankConfig): PagBankService {
  return new PagBankService(config);
}

// Helper functions
export async function createPixCharge(
  orderId: string,
  customer: { name: string; email: string; taxId: string; phone?: string },
  items: Array<{ name: string; quantity: number; unitAmount: number }>,
  totalAmount: number,
  webhookUrl: string
): Promise<PagBankChargeResponse> {
  const service = getPagBankService();

  return service.createCharge({
    reference_id: orderId,
    customer: {
      name: customer.name,
      email: customer.email,
      tax_id: customer.taxId,
      phone: customer.phone,
    },
    items: items.map((item, index) => ({
      reference_id: `${orderId}-${index}`,
      name: item.name,
      quantity: item.quantity,
      unit_amount: Math.round(item.unitAmount * 100), // Convert to cents
    })),
    charges: [{
      reference_id: `${orderId}-charge`,
      amount: {
        value: Math.round(totalAmount * 100),
        currency: "BRL",
      },
      payment_method: {
        type: "PIX",
        capture: true,
      },
    }],
    notification_urls: [webhookUrl],
  });
}

export async function createCreditCardCharge(
  orderId: string,
  customer: { name: string; email: string; taxId: string; phone?: string },
  items: Array<{ name: string; quantity: number; unitAmount: number }>,
  totalAmount: number,
  webhookUrl: string,
  installments = 1
): Promise<PagBankChargeResponse> {
  const service = getPagBankService();

  return service.createCharge({
    reference_id: orderId,
    customer: {
      name: customer.name,
      email: customer.email,
      tax_id: customer.taxId,
      phone: customer.phone,
    },
    items: items.map((item, index) => ({
      reference_id: `${orderId}-${index}`,
      name: item.name,
      quantity: item.quantity,
      unit_amount: Math.round(item.unitAmount * 100),
    })),
    charges: [{
      reference_id: `${orderId}-charge`,
      amount: {
        value: Math.round(totalAmount * 100),
        currency: "BRL",
      },
      payment_method: {
        type: "CREDIT_CARD",
        installments,
        capture: true,
      },
    }],
    notification_urls: [webhookUrl],
  });
}