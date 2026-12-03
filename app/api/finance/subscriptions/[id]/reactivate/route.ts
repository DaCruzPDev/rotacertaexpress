import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
    }

    if (!["MASTER", "ADMIN", "FINANCE"].includes(session.user.role)) {
      return NextResponse.json({ error: "Sem permissão" }, { status: 403 });
    }

    const { id } = await params;
    const body = await request.json().catch(() => ({}));
    const reason = body.reason || "Reativação manual";

    const subscription = await prisma.subscription.findUnique({
      where: { id: BigInt(id) },
      include: { client: true, project: true, plan: true },
    });

    if (!subscription) {
      return NextResponse.json({ error: "Assinatura não encontrada" }, { status: 404 });
    }

    if (subscription.status === "CANCELLED") {
      return NextResponse.json({ error: "Não é possível reativar assinatura cancelada definitivamente" }, { status: 400 });
    }

    if (subscription.status === "ACTIVE") {
      return NextResponse.json({ error: "Assinatura já está ativa" }, { status: 400 });
    }

    const now = new Date();
    const periodEnd = new Date(now);
    periodEnd.setMonth(periodEnd.getMonth() + 1);

    // Update subscription
    const updated = await prisma.subscription.update({
      where: { id: BigInt(id) },
      data: {
        status: "ACTIVE",
        currentPeriodStart: now,
        currentPeriodEnd: periodEnd,
        suspendedAt: null,
        suspendedReason: null,
      },
    });

    // Create history
    await prisma.subscriptionHistory.create({
      data: {
        subscriptionId: BigInt(id),
        action: "reactivate",
        fromStatus: subscription.status,
        toStatus: "ACTIVE",
        reason,
        performedBy: BigInt(session.user.id),
      },
    });

    // Trigger provisioning job to reactivate access
    await prisma.provisioningJob.create({
      data: {
        subscriptionId: BigInt(id),
        projectId: subscription.projectId!,
        action: "REACTIVATE",
        status: "PENDING",
        payload: { reason, triggeredBy: "manual" } as any,
      },
    });

    // Create invoice for new period
    await prisma.invoice.create({
      data: {
        subscriptionId: BigInt(id),
        number: `INV-${id}-${Date.now()}`,
        amount: subscription.plan.price,
        status: "PENDING",
        dueDate: now,
      },
    });

    // Notify client
    await prisma.notification.create({
      data: {
        clientId: subscription.clientId,
        type: "PAYMENT_CONFIRMED",
        title: "Sistema reativado",
        message: `Sua assinatura "${subscription.plan.name}" foi reativada. Acesso liberado!`,
        link: `/dashboard/projects/${subscription.projectId}`,
      },
    });

    // Audit log
    await prisma.auditLog.create({
      data: {
        userId: BigInt(session.user.id),
        action: "REACTIVATE_SUBSCRIPTION",
        entityType: "Subscription",
        entityId: id,
        oldValues: subscription as any,
        newValues: updated as any,
      },
    });

    return NextResponse.json(updated);
  } catch (error) {
    console.error("Error reactivating subscription:", error);
    return NextResponse.json({ error: "Erro ao reativar assinatura" }, { status: 500 });
  }
}