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
    const reason = body.reason || "Suspensão manual";

    const subscription = await prisma.subscription.findUnique({
      where: { id: BigInt(id) },
      include: { client: true, project: true, plan: true },
    });

    if (!subscription) {
      return NextResponse.json({ error: "Assinatura não encontrada" }, { status: 404 });
    }

    if (subscription.status === "CANCELLED") {
      return NextResponse.json({ error: "Não é possível suspender assinatura cancelada" }, { status: 400 });
    }

    // Update subscription
    const updated = await prisma.subscription.update({
      where: { id: BigInt(id) },
      data: {
        status: "SUSPENDED",
        suspendedAt: new Date(),
        suspendedReason: reason,
      },
    });

    // Create history
    await prisma.subscriptionHistory.create({
      data: {
        subscriptionId: BigInt(id),
        action: "suspend",
        fromStatus: subscription.status,
        toStatus: "SUSPENDED",
        reason,
        performedBy: BigInt(session.user.id),
      },
    });

    // Trigger provisioning job to suspend access
    await prisma.provisioningJob.create({
      data: {
        subscriptionId: BigInt(id),
        projectId: subscription.projectId!,
        action: "SUSPEND",
        status: "PENDING",
        payload: { reason, triggeredBy: "manual" } as any,
      },
    });

    // Notify client
    await prisma.notification.create({
      data: {
        clientId: subscription.clientId,
        type: "SYSTEM_SUSPENDED",
        title: "Sistema suspenso",
        message: `Sua assinatura "${subscription.plan.name}" foi suspensa. Motivo: ${reason}`,
        link: `/dashboard/projects/${subscription.projectId}`,
      },
    });

    // Audit log
    await prisma.auditLog.create({
      data: {
        userId: BigInt(session.user.id),
        action: "SUSPEND_SUBSCRIPTION",
        entityType: "Subscription",
        entityId: id,
        oldValues: subscription as any,
        newValues: updated as any,
      },
    });

    return NextResponse.json(updated);
  } catch (error) {
    console.error("Error suspending subscription:", error);
    return NextResponse.json({ error: "Erro ao suspender assinatura" }, { status: 500 });
  }
}