import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
    }

    if (!["MASTER", "ADMIN", "FINANCE", "SUPPORT", "DEVELOPER"].includes(session.user.role)) {
      return NextResponse.json({ error: "Sem permissão" }, { status: 403 });
    }

    const { searchParams } = new URL(request.url);
    const page = parseInt(searchParams.get("page") || "1");
    const limit = parseInt(searchParams.get("limit") || "20");
    const search = searchParams.get("search") || "";
    const status = searchParams.get("status") || "";
    const clientId = searchParams.get("clientId") || "";
    const projectId = searchParams.get("projectId") || "";
    const subscriptionId = searchParams.get("subscriptionId") || "";

    const where: any = {};

    if (search) {
      where.OR = [
        { client: { name: { contains: search, mode: "insensitive" } } },
        { client: { email: { contains: search, mode: "insensitive" } } },
        { project: { name: { contains: search, mode: "insensitive" } } },
        { plan: { name: { contains: search, mode: "insensitive" } } },
      ];
    }

    if (status) where.status = status;
    if (clientId) where.clientId = BigInt(clientId);
    if (projectId) where.projectId = BigInt(projectId);
    if (subscriptionId) where.id = BigInt(subscriptionId);

    // Non-master users only see their own
    if (session.user.role !== "MASTER" && session.user.role !== "ADMIN") {
      const client = await prisma.client.findFirst({
        where: { userId: BigInt(session.user.id) },
      });
      if (client) {
        where.clientId = client.id;
      } else {
        where.id = -1;
      }
    }

    const [subscriptions, total] = await Promise.all([
      prisma.subscription.findMany({
        where,
        orderBy: { createdAt: "desc" },
        skip: (page - 1) * limit,
        take: limit,
        include: {
          client: { select: { id: true, name: true, email: true, phone: true, whatsapp: true } },
          project: { select: { id: true, name: true, type: true } },
          plan: { select: { id: true, name: true, price: true, period: true, setupFee: true } },
          _count: { select: { invoices: true } },
          invoices: {
            orderBy: { createdAt: "desc" },
            take: 5,
          },
        },
      }),
      prisma.subscription.count({ where }),
    ]);

    return NextResponse.json({
      subscriptions,
      pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
    });
  } catch (error) {
    console.error("Error fetching subscriptions:", error);
    return NextResponse.json({ error: "Erro ao buscar assinaturas" }, { status: 500 });
  }
}