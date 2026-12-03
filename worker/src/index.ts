// CN AI Developers - Worker Process
// Processamento de jobs assíncronos: provisionamento, webhooks, notificações, agendamentos

import { Queue, Worker, QueueEvents } from "bullmq";
import { PrismaClient } from "@prisma/client";
import IORedis from "ioredis";
import { format, addDays, startOfDay, endOfDay, isBefore, isAfter, differenceInDays } from "date-fns";

const prisma = new PrismaClient();

// Redis connection
const redis = new IORedis(process.env.REDIS_URL || "redis://localhost:6379", {
  maxRetriesPerRequest: null,
  retryStrategy: (times) => Math.min(times * 50, 2000),
});

// Queues
const provisioningQueue = new Queue("provisioning", { connection: redis });
const webhookQueue = new Queue("webhooks", { connection: redis });
const notificationQueue = new Queue("notifications", { connection: redis });
const scheduledQueue = new Queue("scheduled", { connection: redis });

// ============================================
// PROVISIONING WORKER
// ============================================

async function processProvisioningJob(job: any) {
  const { subscriptionId, projectId, action, payload } = job.data;

  console.log(`[Provisioning] Processing ${action} for subscription ${subscriptionId}`);

  await prisma.provisioningJob.update({
    where: { id: BigInt(job.id) },
    data: { status: "PROCESSING", startedAt: new Date() },
  });

  try {
    const subscription = await prisma.subscription.findUnique({
      where: { id: BigInt(subscriptionId) },
      include: {
        client: true,
        project: { include: { integration: true } },
        plan: true,
      },
    });

    if (!subscription) {
      throw new Error("Subscription not found");
    }

    const project = subscription.project;
    const integration = project?.integration;

    if (!integration && action !== "PROVISION") {
      throw new Error("Integration not configured for this project");
    }

    let result: any = {};

    switch (action) {
      case "PROVISION":
        result = await provisionSystem(subscription, project, integration);
        break;
      case "ACTIVATE":
        result = await activateSystem(subscription, project, integration);
        break;
      case "SUSPEND":
        result = await suspendSystem(subscription, project, integration);
        break;
      case "REACTIVATE":
        result = await reactivateSystem(subscription, project, integration);
        break;
      case "UPDATE_PLAN":
        result = await updatePlanSystem(subscription, project, integration);
        break;
      case "REVOKE":
        result = await revokeSystem(subscription, project, integration);
        break;
      default:
        throw new Error(`Unknown action: ${action}`);
    }

    // Update job as completed
    await prisma.provisioningJob.update({
      where: { id: BigInt(job.id) },
      data: {
        status: "COMPLETED",
        completedAt: new Date(),
        response: result as any,
      },
    });

    // Create audit log
    await prisma.auditLog.create({
      data: {
        action: `PROVISION_${action}`,
        entityType: "Subscription",
        entityId: subscriptionId.toString(),
        newValues: { action, result } as any,
      },
    });

    console.log(`[Provisioning] Completed ${action} for subscription ${subscriptionId}`);
    return result;

  } catch (error: any) {
    console.error(`[Provisioning] Error:`, error);

    // Update job as failed
    await prisma.provisioningJob.update({
      where: { id: BigInt(job.id) },
      data: {
        status: "FAILED",
        error: error.message,
        completedAt: new Date(),
      },
    });

    // Retry logic
    const retryCount = job.attemptsMade || 0;
    const maxRetries = 3;

    if (retryCount < maxRetries) {
      throw error; // Will trigger retry
    }

    // Max retries exceeded - alert admins
    await notifyAdminsOfFailure(subscriptionId, action, error.message);

    return { error: error.message };
  }
}

async function provisionSystem(subscription: any, project: any, integration: any) {
  // Call external system API to provision
  if (integration?.apiUrl) {
    const response = await fetch(`${integration.apiUrl}/api/integrations/provision`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${integration.integrationKey}`,
        "X-Project-Identifier": integration.projectIdentifier || "",
      },
      body: JSON.stringify({
        subscriptionId: subscription.id.toString(),
        clientId: subscription.clientId.toString(),
        planId: subscription.planId.toString(),
        planName: subscription.plan.name,
        userLimit: subscription.plan.userLimit,
        features: subscription.plan.features,
        expiresAt: subscription.currentPeriodEnd.toISOString(),
      }),
    });

    if (!response.ok) {
      const error = await response.text();
      throw new Error(`Provisioning failed: ${error}`);
    }

    return response.json();
  }

  // Manual provisioning - just update integration status
  await prisma.projectIntegration.update({
    where: { projectId: project.id },
    data: { status: "CONNECTED", lastSyncAt: new Date() },
  });

  return { manual: true, message: "Provisionamento manual - integração não configurada" };
}

async function activateSystem(subscription: any, project: any, integration: any) {
  if (integration?.apiUrl) {
    const response = await fetch(`${integration.apiUrl}/api/integrations/activate`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${integration.integrationKey}`,
      },
      body: JSON.stringify({
        subscriptionId: subscription.id.toString(),
        expiresAt: subscription.currentPeriodEnd.toISOString(),
      }),
    });

    if (!response.ok) throw new Error("Activation failed");
    return response.json();
  }

  return { manual: true };
}

async function suspendSystem(subscription: any, project: any, integration: any) {
  if (integration?.apiUrl) {
    const response = await fetch(`${integration.apiUrl}/api/integrations/suspend`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${integration.integrationKey}`,
      },
      body: JSON.stringify({
        subscriptionId: subscription.id.toString(),
        reason: subscription.suspendedReason,
      }),
    });

    if (!response.ok) throw new Error("Suspension failed");
    return response.json();
  }

  return { manual: true };
}

async function reactivateSystem(subscription: any, project: any, integration: any) {
  if (integration?.apiUrl) {
    const response = await fetch(`${integration.apiUrl}/api/integrations/reactivate`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${integration.integrationKey}`,
      },
      body: JSON.stringify({
        subscriptionId: subscription.id.toString(),
        expiresAt: subscription.currentPeriodEnd.toISOString(),
      }),
    });

    if (!response.ok) throw new Error("Reactivation failed");
    return response.json();
  }

  return { manual: true };
}

async function updatePlanSystem(subscription: any, project: any, integration: any) {
  if (integration?.apiUrl) {
    const response = await fetch(`${integration.apiUrl}/api/integrations/update-plan`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${integration.integrationKey}`,
      },
      body: JSON.stringify({
        subscriptionId: subscription.id.toString(),
        planId: subscription.planId.toString(),
        planName: subscription.plan.name,
        userLimit: subscription.plan.userLimit,
        features: subscription.plan.features,
      }),
    });

    if (!response.ok) throw new Error("Plan update failed");
    return response.json();
  }

  return { manual: true };
}

async function revokeSystem(subscription: any, project: any, integration: any) {
  if (integration?.apiUrl) {
    const response = await fetch(`${integration.apiUrl}/api/integrations/revoke`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${integration.integrationKey}`,
      },
      body: JSON.stringify({
        subscriptionId: subscription.id.toString(),
      }),
    });

    if (!response.ok) throw new Error("Revocation failed");
    return response.json();
  }

  return { manual: true };
}

async function notifyAdminsOfFailure(subscriptionId: string, action: string, error: string) {
  const admins = await prisma.user.findMany({
    where: { role: { in: ["MASTER", "ADMIN"] }, status: "ACTIVE" },
    select: { id: true },
  });

  await prisma.notification.createMany({
    data: admins.map((admin) => ({
      userId: admin.id,
      type: "PROVISIONING_ISSUE",
      title: "Falha no Provisionamento",
      message: `Falha ao executar ${action} na assinatura ${subscriptionId}: ${error}`,
      link: `/dashboard/finance/subscriptions/${subscriptionId}`,
    })),
  });
}

// ============================================
// WEBHOOK RETRY WORKER
// ============================================

async function processWebhookRetry(job: any) {
  const { webhookEventId } = job.data;

  console.log(`[Webhook Retry] Processing webhook ${webhookEventId}`);

  const webhookEvent = await prisma.paymentWebhookEvent.findUnique({
    where: { id: BigInt(webhookEventId) },
  });

  if (!webhookEvent || webhookEvent.processed) {
    console.log(`[Webhook Retry] Already processed or not found`);
    return;
  }

  // Import and call the webhook processor
  // This would re-use the logic from the webhook endpoint
  // For now, just mark for manual review if max retries exceeded
  if ((webhookEvent.retryCount || 0) >= 5) {
    await notifyAdminsOfWebhookFailure(webhookEventId);
  }

  // Re-process would happen here
  console.log(`[Webhook Retry] Would re-process webhook ${webhookEventId}`);
}

async function notifyAdminsOfWebhookFailure(webhookEventId: string) {
  const admins = await prisma.user.findMany({
    where: { role: { in: ["MASTER", "ADMIN"] }, status: "ACTIVE" },
    select: { id: true },
  });

  await prisma.notification.createMany({
    data: admins.map((admin) => ({
      userId: admin.id,
      type: "WEBHOOK_FAILURE",
      title: "Webhook Falhou Após Retentativas",
      message: `Webhook ${webhookEventId} falhou após 5 tentativas. Verificação manual necessária.`,
      link: `/dashboard/admin/webhooks/${webhookEventId}`,
    })),
  });
}

// ============================================
// NOTIFICATION WORKER
// ============================================

async function processNotification(job: any) {
  const { notificationId } = job.data;

  const notification = await prisma.notification.findUnique({
    where: { id: BigInt(notificationId) },
  });

  if (!notification) return;

  // Send email if user has email
  if (notification.userId) {
    const user = await prisma.user.findUnique({
      where: { id: notification.userId },
      select: { email: true, name: true },
    });

    if (user?.email) {
      await sendEmail({
        to: user.email,
        subject: notification.title,
        html: `
          <h2>${notification.title}</h2>
          <p>${notification.message}</p>
          ${notification.link ? `<p><a href="${process.env.NEXT_PUBLIC_APP_URL}${notification.link}">Ver detalhes</a></p>` : ""}
        `,
      });
    }
  }

  // Send to client if client notification
  if (notification.clientId) {
    const client = await prisma.client.findUnique({
      where: { id: notification.clientId },
      select: { email: true, name: true, whatsapp: true },
    });

    if (client?.email) {
      await sendEmail({
        to: client.email,
        subject: notification.title,
        html: `
          <h2>${notification.title}</h2>
          <p>${notification.message}</p>
          ${notification.link ? `<p><a href="${process.env.NEXT_PUBLIC_APP_URL}${notification.link}">Ver detalhes</a></p>` : ""}
        `,
      });
    }

    // WhatsApp notification (if configured)
    if (client?.whatsapp && process.env.TWILIO_ACCOUNT_SID) {
      await sendWhatsApp(client.whatsapp, notification.message);
    }
  }

  // Mark as sent
  await prisma.notification.update({
    where: { id: BigInt(notificationId) },
    data: { read: true, readAt: new Date() }, // Using read as sent marker
  });
}

async function sendEmail({ to, subject, html }: { to: string; subject: string; html: string }) {
  if (!process.env.RESEND_API_KEY) {
    console.log(`[Email] Would send to ${to}: ${subject}`);
    return;
  }

  try {
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${process.env.RESEND_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: "CN AI Developers <noreply@cnai.com.br>",
        to,
        subject,
        html,
      }),
    });

    if (!response.ok) {
      throw new Error("Failed to send email");
    }

    await prisma.emailLog.create({
      data: { to, subject, status: "sent", sentAt: new Date() },
    });
  } catch (error) {
    console.error("Email send error:", error);
    await prisma.emailLog.create({
      data: { to, subject, status: "failed", error: String(error) },
    });
  }
}

async function sendWhatsApp(phone: string, message: string) {
  if (!process.env.TWILIO_ACCOUNT_SID || !process.env.TWILIO_AUTH_TOKEN) {
    console.log(`[WhatsApp] Would send to ${phone}: ${message}`);
    return;
  }

  // Implementation would use Twilio API
  console.log(`[WhatsApp] Sending to ${phone}`);
}

// ============================================
// SCHEDULED JOBS
// ============================================

// Daily job: Check subscriptions due soon
async function checkSubscriptionsDueSoon() {
  console.log("[Scheduled] Checking subscriptions due soon...");

  const now = new Date();
  const in7Days = addDays(now, 7);
  const in3Days = addDays(now, 3);
  const in1Day = addDays(now, 1);

  // Find subscriptions due in 7, 3, 1 days
  const subscriptions = await prisma.subscription.findMany({
    where: {
      status: "ACTIVE",
      currentPeriodEnd: {
        lte: in7Days,
        gte: now,
      },
    },
    include: { client: true, plan: true, project: true },
  });

  for (const sub of subscriptions) {
    const daysUntilDue = differenceInDays(sub.currentPeriodEnd, now);

    let shouldNotify = false;
    let type: string;
    let title: string;
    let message: string;

    if (daysUntilDue === 7) {
      shouldNotify = true;
      type = "SUBSCRIPTION_DUE_SOON";
      title = "Vencimento em 7 dias";
      message = `Sua assinatura "${sub.plan.name}" vence em 7 dias (${format(sub.currentPeriodEnd, "dd/MM/yyyy")}).`;
    } else if (daysUntilDue === 3) {
      shouldNotify = true;
      type = "SUBSCRIPTION_DUE_SOON";
      title = "Vencimento em 3 dias";
      message = `Sua assinatura "${sub.plan.name}" vence em 3 dias (${format(sub.currentPeriodEnd, "dd/MM/yyyy")}).`;
    } else if (daysUntilDue === 1) {
      shouldNotify = true;
      type = "SUBSCRIPTION_DUE_SOON";
      title = "Vencimento amanhã";
      message = `Sua assinatura "${sub.plan.name}" vence amanhã (${format(sub.currentPeriodEnd, "dd/MM/yyyy")}).`;
    } else if (daysUntilDue === 0) {
      shouldNotify = true;
      type = "SUBSCRIPTION_DUE_SOON";
      title = "Vencimento hoje";
      message = `Sua assinatura "${sub.plan.name}" vence hoje.`;
    }

    if (shouldNotify) {
      await prisma.notification.create({
        data: {
          clientId: sub.clientId,
          type: type as any,
          title,
          message,
          link: `/dashboard/projects/${sub.projectId}`,
        },
      });

      // Also notify admins
      const admins = await prisma.user.findMany({
        where: { role: { in: ["MASTER", "ADMIN", "FINANCE"] }, status: "ACTIVE" },
        select: { id: true },
      });

      await prisma.notification.createMany({
        data: admins.map((admin) => ({
          userId: admin.id,
          type: "SUBSCRIPTION_DUE_SOON",
          title: `${title} - ${sub.client.name}`,
          message: `${sub.client.name} - ${sub.plan.name} vence em ${daysUntilDue} dias`,
          link: `/dashboard/finance/subscriptions/${sub.id}`,
        })),
      });
    }
  }
}

// Daily job: Check overdue subscriptions
async function checkOverdueSubscriptions() {
  console.log("[Scheduled] Checking overdue subscriptions...");

  const now = new Date();

  // Find overdue subscriptions
  const subscriptions = await prisma.subscription.findMany({
    where: {
      status: { in: ["ACTIVE", "PAST_DUE"] },
      currentPeriodEnd: { lt: now },
    },
    include: { client: true, plan: true, project: true },
  });

  for (const sub of subscriptions) {
    const daysOverdue = differenceInDays(now, sub.currentPeriodEnd);
    const toleranceDays = sub.plan.toleranceDays || 3;

    if (daysOverdue <= toleranceDays) {
      // Mark as past due
      await prisma.subscription.update({
        where: { id: sub.id },
        data: { status: "PAST_DUE" },
      });

      // Notify
      await prisma.notification.create({
        data: {
          clientId: sub.clientId,
          type: "PAYMENT_OVERDUE",
          title: "Pagamento em atraso",
          message: `Sua assinatura "${sub.plan.name}" está atrasada há ${daysOverdue} dia(s). Valor: ${formatCurrency(Number(sub.plan.price))}`,
          link: `/dashboard/projects/${sub.projectId}`,
        },
      });
    } else if (daysOverdue === toleranceDays + 1) {
      // First day after tolerance - alert
      await prisma.notification.create({
        data: {
          clientId: sub.clientId,
          type: "CLIENT_DELINQUENT",
          title: "Alerta de inadimplência",
          message: `Sua assinatura "${sub.plan.name}" está inadimplente há ${daysOverdue} dias. Risco de suspensão.`,
          link: `/dashboard/projects/${sub.projectId}`,
        },
      });
    } else if (daysOverdue === toleranceDays + 3) {
      // Suspend automatically if configured
      const autoSuspend = await prisma.systemSetting.findUnique({
        where: { key: "auto_suspend_enabled" },
      });

      if (autoSuspend?.value === true) {
        await prisma.subscription.update({
          where: { id: sub.id },
          data: { status: "SUSPENDED", suspendedAt: new Date(), suspendedReason: "Inadimplência automática" },
        });

        // Create provisioning job
        await prisma.provisioningJob.create({
          data: {
            subscriptionId: sub.id,
            projectId: sub.projectId!,
            action: "SUSPEND",
            status: "PENDING",
            payload: { reason: "Inadimplência automática" } as any,
          },
        });

        await prisma.notification.create({
          data: {
            clientId: sub.clientId,
            type: "SYSTEM_SUSPENDED",
            title: "Sistema suspenso por inadimplência",
            message: `Sua assinatura "${sub.plan.name}" foi suspensa automaticamente por inadimplência de ${daysOverdue} dias.`,
            link: `/dashboard/projects/${sub.projectId}`,
          },
        });
      }
    }
  }
}

// Daily job: Generate recurring invoices
async function generateRecurringInvoices() {
  console.log("[Scheduled] Generating recurring invoices...");

  const now = new Date();
  const startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const endOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59);

  // Find subscriptions that need new invoice (period started today)
  const subscriptions = await prisma.subscription.findMany({
    where: {
      status: "ACTIVE",
      autoRenew: true,
      currentPeriodStart: { lte: endOfDay, gte: startOfDay },
    },
    include: { plan: true, client: true },
  });

  for (const sub of subscriptions) {
    // Check if invoice already exists for this period
    const existingInvoice = await prisma.invoice.findFirst({
      where: {
        subscriptionId: sub.id,
        dueDate: { gte: startOfDay, lte: endOfDay },
      },
    });

    if (!existingInvoice) {
      await prisma.invoice.create({
        data: {
          subscriptionId: sub.id,
          number: `INV-${sub.id}-${format(now, "yyyyMMdd")}`,
          amount: sub.plan.price,
          status: "PENDING",
          dueDate: now,
        },
      });
    }
  }
}

// Hourly job: Process failed webhooks
async function processFailedWebhooks() {
  console.log("[Scheduled] Processing failed webhooks...");

  const failedWebhooks = await prisma.paymentWebhookEvent.findMany({
    where: {
      processed: false,
      retryCount: { lt: 5 },
      OR: [
        { lastRetryAt: null },
        { lastRetryAt: { lt: new Date(Date.now() - 15 * 60 * 1000) } }, // 15 min ago
      ],
    },
    take: 50,
  });

  for (const webhook of failedWebhooks) {
    await webhookQueue.add("retry", { webhookEventId: webhook.id.toString() }, {
      attempts: 3,
      backoff: { type: "exponential", delay: 5000 },
    });
  }
}

// Helper
function formatCurrency(value: number): string {
  return new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(value);
}

// ============================================
// START WORKERS
// ============================================

const provisioningWorker = new Worker("provisioning", processProvisioningJob, {
  connection: redis,
  concurrency: 5,
});

const webhookWorker = new Worker("webhooks", processWebhookRetry, {
  connection: redis,
  concurrency: 10,
});

const notificationWorker = new Worker("notifications", processNotification, {
  connection: redis,
  concurrency: 20,
});

const scheduledWorker = new Worker("scheduled", async (job) => {
  switch (job.name) {
    case "check-due-soon":
      await checkSubscriptionsDueSoon();
      break;
    case "check-overdue":
      await checkOverdueSubscriptions();
      break;
    case "generate-invoices":
      await generateRecurringInvoices();
      break;
    case "process-failed-webhooks":
      await processFailedWebhooks();
      break;
  }
}, { connection: redis });

// Schedule recurring jobs
async function setupSchedules() {
  // Every day at 8:00 AM
  await scheduledQueue.add("check-due-soon", {}, {
    repeat: { pattern: "0 8 * * *" }, // cron: 8 AM daily
  });

  // Every day at 9:00 AM
  await scheduledQueue.add("check-overdue", {}, {
    repeat: { pattern: "0 9 * * *" },
  });

  // Every day at 6:00 AM
  await scheduledQueue.add("generate-invoices", {}, {
    repeat: { pattern: "0 6 * * *" },
  });

  // Every hour
  await scheduledQueue.add("process-failed-webhooks", {}, {
    repeat: { pattern: "0 * * * *" },
  });

  console.log("[Worker] Scheduled jobs configured");
}

// Graceful shutdown
process.on("SIGINT", async () => {
  console.log("[Worker] Shutting down...");
  await Promise.all([
    provisioningWorker.close(),
    webhookWorker.close(),
    notificationWorker.close(),
    scheduledWorker.close(),
    redis.quit(),
    prisma.$disconnect(),
  ]);
  process.exit(0);
});

// Start
setupSchedules().then(() => {
  console.log("[Worker] All workers started successfully");
}).catch(console.error);

// Queue event listeners
const provisioningEvents = new QueueEvents("provisioning", { connection: redis });
provisioningEvents.on("completed", ({ jobId }) => console.log(`[Provisioning] Job ${jobId} completed`));
provisioningEvents.on("failed", ({ jobId, failedReason }) => console.error(`[Provisioning] Job ${jobId} failed:`, failedReason));