import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { z } from "zod";

const updatePlanSchema = z.object({
  name: z.string().min(2).optional(),
  description: z.string().optional().nullable(),
  price: z.number().min(0).optional(),
  period: z.enum(["MONTHLY", "QUARTERLY", "SEMI_ANNUAL", "ANNUAL"]).optional(),
  setupFee: z.number().min(0).optional(),
  userLimit: z.number().int().positive().optional().nullable(),
  trialDays: z.number().int().min(0).optional(),
  toleranceDays: z.number().int().min(0).optional(),
  features: z.array(z.string()).optional().nullable(),
  blockedFeatures: z.array(z.string()).optional().nullable(),
  isActive: z.boolean().optional(),
  sortOrder: z.number().int().optional(),
});

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(authOptions);
    const { id } = await params;

    const plan = await prisma.plan.findUnique({
      where: { id: BigInt(id) },
      include: {
        product: { select: { id: true, name: true, slug: true, category: true } },
        subscriptions: {
          include: {
            client: { select: { id: true, name: true, email: true } },
          },
          orderBy: { createdAt: "desc" },
        },
        _count: {
          select: { subscriptions: true },
        },
      },
    });

    if (!plan) {
      return NextResponse.json({ error: "Plano não encontrado" }, { status: 404 });
    }

    return NextResponse.json(plan);
  } catch (error) {
    console.error("Error fetching plan:", error);
    return NextResponse.json({ error: "Erro ao buscar plano" }, { status: 500 });
  }
}

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
    }

    if (!["MASTER", "ADMIN"].includes(session.user.role)) {
      return NextResponse.json({ error: "Sem permissão" }, { status: 403 });
    }

    const { id } = await params;
    const body = await request.json();
    const validated = updatePlanSchema.parse(body);

    const existingPlan = await prisma.plan.findUnique({
      where: { id: BigInt(id) },
    });

    if (!existingPlan) {
      return NextResponse.json({ error: "Plano não encontrado" }, { status: 404 });
    }

    const plan = await prisma.plan.update({
      where: { id: BigInt(id) },
      data: {
        ...validated,
        features: validated.features ? (validated.features as any) : undefined,
        blockedFeatures: validated.blockedFeatures ? (validated.blockedFeatures as any) : undefined,
        updatedAt: new Date(),
      },
      include: { product: true },
    });

    await prisma.auditLog.create({
      data: {
        userId: BigInt(session.user.id),
        action: "UPDATE_PLAN",
        entityType: "Plan",
        entityId: id,
        oldValues: existingPlan as any,
        newValues: plan as any,
      },
    });

    return NextResponse.json(plan);
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: "Dados inválidos", details: error.errors }, { status: 400 });
    }
    console.error("Error updating plan:", error);
    return NextResponse.json({ error: "Erro ao atualizar plano" }, { status: 500 });
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
    }

    if (session.user.role !== "MASTER") {
      return NextResponse.json({ error: "Apenas MASTER pode excluir planos" }, { status: 403 });
    }

    const { id } = await params;

    const plan = await prisma.plan.findUnique({
      where: { id: BigInt(id) },
    });

    if (!plan) {
      return NextResponse.json({ error: "Plano não encontrado" }, { status: 404 });
    }

    // Check if has active subscriptions
    const activeSubs = await prisma.subscription.count({
      where: { planId: BigInt(id), status: { in: ["ACTIVE", "TRIAL", "PAST_DUE"] } },
    });

    if (activeSubs > 0) {
      return NextResponse.json({ error: "Não é possível excluir plano com assinaturas ativas" }, { status: 400 });
    }

    await prisma.plan.update({
      where: { id: BigInt(id) },
      data: { deletedAt: new Date(), isActive: false },
    });

    await prisma.auditLog.create({
      data: {
        userId: BigInt(session.user.id),
        action: "DELETE_PLAN",
        entityType: "Plan",
        entityId: id,
        oldValues: plan as any,
      },
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Error deleting plan:", error);
    return NextResponse.json({ error: "Erro ao excluir plano" }, { status: 500 });
  }
}