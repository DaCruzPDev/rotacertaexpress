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

    const { searchParams } = new URL(request.url);
    const page = parseInt(searchParams.get("page") || "1");
    const limit = parseInt(searchParams.get("limit") || "20");
    const search = searchParams.get("search") || "";
    const status = searchParams.get("status") || "";
    const clientId = searchParams.get("clientId") || "";
    const projectId = searchParams.get("projectId") || "";

    const where: any = {};

    if (search) {
      where.OR = [
        { customerName: { contains: search, mode: "insensitive" } },
        { customerEmail: { contains: search, mode: "insensitive" } },
        { externalId: { contains: search } },
      ];
    }

    if (status) where.status = status;
    if (clientId) where.clientId = BigInt(clientId);

    // Non-master users only see their own orders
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

    const [orders, total] = await Promise.all([
      prisma.order.findMany({
        where,
        orderBy: { createdAt: "desc" },
        skip: (page - 1) * limit,
        take: limit,
        include: {
          client: { select: { id: true, name: true, email: true } },
          items: {
            include: {
              product: { select: { id: true, name: true, slug: true } },
              plan: { select: { id: true, name: true, price: true } },
            },
          },
          payments: {
            select: { id: true, method: true, status: true, amount: true, paidAt: true },
          },
          subscription: { select: { id: true, planId: true } },
        },
      }),
      prisma.order.count({ where }),
    ]);

    return NextResponse.json({
      orders,
      pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
    });
  } catch (error) {
    console.error("Error fetching orders:", error);
    return NextResponse.json({ error: "Erro ao buscar pedidos" }, { status: 500 });
  }
}