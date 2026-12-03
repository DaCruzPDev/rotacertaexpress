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

    if (session.user.role !== "MASTER") {
      return NextResponse.json({ error: "Apenas MASTER pode cancelar assinaturas definitivamente" }, { status: 403 });
    }

    const { id } = await params;
    const body = await request.json().catch(() => ({}));
    const reason = body.reason || "Cancelamento manual";

    const subscription = await prisma.subscription.findUnique({
      where: { id: BigInt(id) },
      include: { client: true, project: true, plan: true },
    });

    if (!subscription) {
      return NextResponse.json({ error: "Assinatura não encontrada" }, { status: 404 });
    }

    if (subscription.status === "CANCELLED") {
      return NextResponse.json({ error: "Assinatura já cancelada" }, { status: 400 });
    }

    // Update subscription
    const updated = await prisma.subscription.update({
      where: { id: BigInt(id) },
      data: {
        status: "CANCELLED",
        cancelledAt: new Date(),
        cancellationReason: reason,
        autoRenew: false,
      },
    });

    // Create history
    await prisma.subscriptionHistory.create({
      data: {
        subscriptionId: BigInt(id),
        action: "cancel",
        fromStatus: subscription.status,
        toStatus: "CANCELLED",
        reason,
        performedBy: BigInt(session.user.id),
      },
    });

    // Trigger provisioning job to revoke access
    await prisma.provisioningJob.create({
      data: {
        subscriptionId: BigInt(id),
        projectId: subscription.projectId!,
        action: "REVOKE",
        status: "PENDING",
        payload: { reason, triggeredBy: "manual" } as any,
      },
    });

    // Notify client
    await prisma.notification.create({
      data: {
        clientId: subscription.clientId,
        type: "SYSTEM_SUSPENDED",
        title: "Assinatura cancelada",
        message: `Sua assinatura "${subscription.plan.name}" foi cancelada definitivamente. Motivo: ${reason}`,
        link: `/dashboard/projects/${subscription.projectId}`,
      },
    });

    // Audit log
    await prisma.auditLog.create({
      data: {
        userId: BigInt(session.user.id),
        action: "CANCEL_SUBSCRIPTION",
        entityType: "Subscription",
        entityId: id,
        oldValues: subscription as any,
        newValues: updated as any,
      },
    });

    return NextResponse.json(updated);
  } catch (error) {
    console.error("Error cancelling subscription:", error);
    return NextResponse.json({ error: "Erro ao cancelar assinatura" }, { status: 500 });
  }
}