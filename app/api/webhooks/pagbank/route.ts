import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getPagBankService } from "@/lib/pagbank";

export async function POST(request: NextRequest) {
  try {
    const body = await request.text();
    const signature = request.headers.get("x-pagbank-signature") || "";
    const eventId = request.headers.get("x-pagbank-event-id") || "";
    const eventType = request.headers.get("x-pagbank-event-type") || "";

    // Verify webhook signature
    const pagbank = getPagBankService();
    if (!pagbank.verifyWebhook(body, signature)) {
      console.error("Invalid webhook signature");
      return NextResponse.json({ error: "Invalid signature" }, { status: 401 });
    }

    const payload = JSON.parse(body);
    const webhookEvent = pagbank.parseWebhook(payload);

    // Check if already processed (idempotency)
    const existingEvent = await prisma.paymentWebhookEvent.findUnique({
      where: { externalEventId: eventId || webhookEvent.id },
    });

    if (existingEvent?.processed) {
      return NextResponse.json({ received: true, duplicate: true });
    }

    // Create or update webhook event record
    const webhookRecord = await prisma.paymentWebhookEvent.upsert({
      where: { externalEventId: eventId || webhookEvent.id },
      create: {
        externalEventId: eventId || webhookEvent.id,
        eventType: mapEventType(webhookEvent.type),
        payload: webhookEvent as any,
        processed: false,
      },
      update: {
        payload: webhookEvent as any,
        retryCount: { increment: 1 },
        lastRetryAt: new Date(),
      },
    });

    // Process the webhook asynchronously
    await processWebhookEvent(webhookRecord.id, webhookEvent);

    return NextResponse.json({ received: true });
  } catch (error) {
    console.error("Webhook processing error:", error);
    return NextResponse.json(
      { error: "Webhook processing failed" },
      { status: 500 }
    );
  }
}

async function processWebhookEvent(webhookEventId: bigint, event: any) {
  try {
    const { data } = event;
    const chargeId = data.id;
    const status = data.status;

    // Find related payment/order by external ID
    const payment = await prisma.payment.findFirst({
      where: { externalTransactionId: chargeId },
      include: { order: true, subscription: true },
    });

    if (!payment) {
      // Try to find by order reference
      const order = await prisma.order.findFirst({
        where: { externalId: chargeId },
        include: { payments: true, subscription: true },
      });

      if (order && order.payments.length > 0) {
        await handlePaymentStatusUpdate(order.payments[0].id, status, data);
      }
      return;
    }

    await handlePaymentStatusUpdate(payment.id, status, data);

    // Mark webhook as processed
    await prisma.paymentWebhookEvent.update({
      where: { id: webhookEventId },
      data: { processed: true, processedAt: new Date() },
    });
  } catch (error) {
    console.error("Error processing webhook event:", error);
    await prisma.paymentWebhookEvent.update({
      where: { id: webhookEventId },
      data: {
        failureReason: error instanceof Error ? error.message : "Unknown error",
        retryCount: { increment: 1 },
        lastRetryAt: new Date(),
      },
    });
    throw error;
  }
}

async function handlePaymentStatusUpdate(paymentId: bigint, status: string, data: any) {
  const payment = await prisma.payment.findUnique({
    where: { id: paymentId },
    include: { order: true, subscription: true },
  });

  if (!payment) return;

  const newStatus = mapPaymentStatus(status);
  const paidAt = status === "PAID" ? new Date(data.charges?.[0]?.paid_at || Date.now()) : null;

  // Update payment
  await prisma.payment.update({
    where: { id: paymentId },
    data: {
      status: newStatus,
      paidAt,
      metadata: data as any,
    },
  });

  // If payment confirmed, process order and subscription
  if (newStatus === "CONFIRMED") {
    await processSuccessfulPayment(payment);
  }

  // If payment failed
  if (newStatus === "FAILED") {
    await processFailedPayment(payment);
  }
}

async function processSuccessfulPayment(payment: any) {
  // Update order status
  if (payment.order) {
    await prisma.order.update({
      where: { id: payment.order.id },
      data: { status: "PAID", paidAt: new Date() },
    });

    // Create subscription if this was a subscription order
    if (payment.subscription) {
      await activateSubscription(payment.subscription.id);
    } else if (payment.order.subscription) {
      await activateSubscription(payment.order.subscription.id);
    } else {
      // Create new subscription from order items
      await createSubscriptionFromOrder(payment.order);
    }

    // Trigger provisioning
    await triggerProvisioning(payment.order.id);
  }
}

async function processFailedPayment(payment: any) {
  if (payment.order) {
    await prisma.order.update({
      where: { id: payment.order.id },
      data: { status: "FAILED" },
    });
  }
}

async function activateSubscription(subscriptionId: bigint) {
  const subscription = await prisma.subscription.findUnique({
    where: { id: subscriptionId },
    include: { plan: true, client: true, project: true },
  });

  if (!subscription) return;

  const now = new Date();
  const periodEnd = new Date(now);
  periodEnd.setMonth(periodEnd.getMonth() + 1);

  await prisma.subscription.update({
    where: { id: subscriptionId },
    data: {
      status: "ACTIVE",
      currentPeriodStart: now,
      currentPeriodEnd: periodEnd,
      trialEnd: subscription.plan.trialDays > 0
        ? new Date(Date.now() + subscription.plan.trialDays * 24 * 60 * 60 * 1000)
        : null,
    },
  });

  // Create history record
  await prisma.subscriptionHistory.create({
    data: {
      subscriptionId,
      action: "activate",
      toStatus: "ACTIVE",
      reason: "Pagamento confirmado via webhook",
    },
  });

  // Create first invoice
  await prisma.invoice.create({
    data: {
      subscriptionId,
      number: `INV-${subscriptionId}-${Date.now()}`,
      amount: subscription.plan.price,
      status: "PAID",
      dueDate: now,
      paidAt: now,
    },
  });

  // Notify client
  await createNotification({
    clientId: subscription.clientId,
    type: "PAYMENT_CONFIRMED",
    title: "Pagamento confirmado",
    message: `Seu pagamento de ${formatCurrency(Number(subscription.plan.price))} foi confirmado. Acesso liberado!`,
    link: `/dashboard/projects/${subscription.projectId}`,
  });
}

async function createSubscriptionFromOrder(order: any) {
  // Get first order item with plan
  const orderItem = order.items.find((item: any) => item.planId);
  if (!orderItem || !orderItem.planId) return;

  const plan = await prisma.plan.findUnique({ where: { id: orderItem.planId } });
  if (!plan) return;

  const client = await prisma.client.findFirst({
    where: { userId: order.clientId },
  });
  if (!client) return;

  const now = new Date();
  const periodEnd = new Date(now);
  periodEnd.setMonth(periodEnd.getMonth() + 1);

  const subscription = await prisma.subscription.create({
    data: {
      orderId: order.id,
      clientId: client.id,
      planId: plan.id,
      status: "ACTIVE",
      currentPeriodStart: now,
      currentPeriodEnd: periodEnd,
      trialEnd: plan.trialDays > 0
        ? new Date(Date.now() + plan.trialDays * 24 * 60 * 60 * 1000)
        : null,
    },
  });

  // Create project if it's a new product purchase
  const product = await prisma.product.findUnique({ where: { id: orderItem.productId } });
  if (product) {
    const project = await prisma.project.create({
      data: {
        clientId: client.id,
        name: product.name,
        commercialName: product.name,
        type: mapProductTypeToProjectType(product.category),
        category: mapProductCategory(product.category),
        status: "ACTIVE",
        planId: plan.id,
        monthlyFee: plan.price,
        dueDate: periodEnd,
      },
    });

    await prisma.subscription.update({
      where: { id: subscription.id },
      data: { projectId: project.id },
    });
  }
}

async function triggerProvisioning(orderId: bigint) {
  const order = await prisma.order.findUnique({
    where: { id: orderId },
    include: { subscription: { include: { project: true } } },
  });

  if (order?.subscription?.project) {
    await prisma.provisioningJob.create({
      data: {
        subscriptionId: order.subscription.id,
        projectId: order.subscription.project.id,
        action: "PROVISION",
        status: "PENDING",
        payload: { orderId, triggeredBy: "webhook" } as any,
      },
    });
  }
}

async function createNotification(data: {
  clientId: bigint;
  type: string;
  title: string;
  message: string;
  link?: string;
}) {
  await prisma.notification.create({
    data: {
      clientId: data.clientId,
      type: data.type as any,
      title: data.title,
      message: data.message,
      link: data.link,
    },
  });
}

function mapEventType(type: string): any {
  const map: Record<string, any> = {
    "payment.created": "PAYMENT_CREATED",
    "payment.paid": "PAYMENT_CONFIRMED",
    "payment.failed": "PAYMENT_FAILED",
    "subscription.created": "SUBSCRIPTION_CREATED",
    "subscription.cancelled": "SUBSCRIPTION_CANCELLED",
    "subscription.suspended": "SUBSCRIPTION_SUSPENDED",
    "subscription.reactivated": "SUBSCRIPTION_REACTIVATED",
    "chargeback.created": "CHARGEBACK",
    "refund.created": "REFUND",
  };
  return map[type] || "PAYMENT_CREATED";
}

function mapPaymentStatus(status: string): any {
  const map: Record<string, any> = {
    CREATED: "PENDING",
    PROCESSING: "PROCESSING",
    PAID: "CONFIRMED",
    FAILED: "FAILED",
    CANCELLED: "FAILED",
    REFUNDED: "REFUNDED",
  };
  return map[status] || "PENDING";
}

function mapProductTypeToProjectType(category: string): any {
  const map: Record<string, any> = {
    SAAS: "SAAS",
    MOBILE_APP: "MOBILE_APP",
    WEBSITE: "WEBSITE",
    WEB_SYSTEM: "WEB_SYSTEM",
    CUSTOM_PLATFORM: "CUSTOM_SYSTEM",
    MANAGEMENT_SYSTEM: "CUSTOM_SYSTEM",
  };
  return map[category] || "CUSTOM_SYSTEM";
}

function mapProductCategory(category: string): any {
  const map: Record<string, any> = {
    SAAS: "SAAS_PLATFORM",
    MOBILE_APP: "MOBILE_APPLICATION",
    WEBSITE: "INSTITUTIONAL_WEBSITE",
    WEB_SYSTEM: "WEB_SYSTEM",
    CUSTOM_PLATFORM: "OTHER",
    MANAGEMENT_SYSTEM: "ERP",
  };
  return map[category] || "OTHER";
}

function formatCurrency(value: number): string {
  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
  }).format(value);
}