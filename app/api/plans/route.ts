import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { z } from "zod";

const planSchema = z.object({
  productId: z.string().transform((val) => BigInt(val)),
  name: z.string().min(2, "Nome deve ter pelo menos 2 caracteres"),
  description: z.string().optional(),
  price: z.number().min(0, "Preço deve ser positivo"),
  period: z.enum(["MONTHLY", "QUARTERLY", "SEMI_ANNUAL", "ANNUAL"]).default("MONTHLY"),
  setupFee: z.number().default(0),
  userLimit: z.number().int().positive().optional(),
  trialDays: z.number().int().min(0).default(0),
  toleranceDays: z.number().int().min(0).default(3),
  features: z.array(z.string()).optional(),
  blockedFeatures: z.array(z.string()).optional(),
  isActive: z.boolean().default(true),
  sortOrder: z.number().int().default(0),
});

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    const { searchParams } = new URL(request.url);
    const productId = searchParams.get("productId") || "";
    const activeOnly = searchParams.get("active") === "true";

    const where: any = {};
    if (productId) where.productId = BigInt(productId);
    if (activeOnly) where.isActive = true;

    const plans = await prisma.plan.findMany({
      where,
      orderBy: [{ productId: "asc" }, { sortOrder: "asc" }],
      include: {
        product: { select: { id: true, name: true, slug: true } },
        _count: { select: { subscriptions: true } },
      },
    });

    return NextResponse.json({ plans });
  } catch (error) {
    console.error("Error fetching plans:", error);
    return NextResponse.json({ error: "Erro ao buscar planos" }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
    }

    if (!["MASTER", "ADMIN"].includes(session.user.role)) {
      return NextResponse.json({ error: "Sem permissão" }, { status: 403 });
    }

    const body = await request.json();
    const validated = planSchema.parse(body);

    const plan = await prisma.plan.create({
      data: {
        productId: validated.productId,
        name: validated.name,
        description: validated.description,
        price: validated.price,
        period: validated.period,
        setupFee: validated.setupFee,
        userLimit: validated.userLimit,
        trialDays: validated.trialDays,
        toleranceDays: validated.toleranceDays,
        features: validated.features ? (validated.features as any) : null,
        blockedFeatures: validated.blockedFeatures ? (validated.blockedFeatures as any) : null,
        isActive: validated.isActive,
        sortOrder: validated.sortOrder,
      },
      include: { product: true },
    });

    await prisma.auditLog.create({
      data: {
        userId: BigInt(session.user.id),
        action: "CREATE_PLAN",
        entityType: "Plan",
        entityId: plan.id.toString(),
        newValues: plan as any,
      },
    });

    return NextResponse.json(plan, { status: 201 });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: "Dados inválidos", details: error.errors }, { status: 400 });
    }
    console.error("Error creating plan:", error);
    return NextResponse.json({ error: "Erro ao criar plano" }, { status: 500 });
  }
}