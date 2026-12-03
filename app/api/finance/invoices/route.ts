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

    if (!["MASTER", "ADMIN", "FINANCE", "SUPPORT"].includes(session.user.role)) {
      return NextResponse.json({ error: "Sem permissão" }, { status: 403 });
    }

    const { searchParams } = new URL(request.url);
    const page = parseInt(searchParams.get("page") || "1");
    const limit = parseInt(searchParams.get("limit") || "20");
    const search = searchParams.get("search") || "";
    const status = searchParams.get("status") || "";
    const clientId = searchParams.get("clientId") || "";
    const subscriptionId = searchParams.get("subscriptionId") || "";

    const where: any = {};

    if (search) {
      where.OR = [
        { number: { contains: search, mode: "insensitive" } },
        { subscription: { client: { name: { contains: search, mode: "insensitive" } } } },
        { subscription: { client: { email: { contains: search, mode: "insensitive" } } } },
      ];
    }

    if (status) where.status = status;
    if (clientId) where.subscription = { clientId: BigInt(clientId) };
    if (subscriptionId) where.subscriptionId = BigInt(subscriptionId);

    // Non-master users only see their own
    if (session.user.role !== "MASTER" && session.user.role !== "ADMIN") {
      const client = await prisma.client.findFirst({
        where: { userId: BigInt(session.user.id) },
      });
      if (client) {
        where.subscription = { clientId: client.id };
      } else {
        where.id = -1;
      }
    }

    const [invoices, total] = await Promise.all([
      prisma.invoice.findMany({
        where,
        orderBy: { createdAt: "desc" },
        skip: (page - 1) * limit,
        take: limit,
        include: {
          subscription: {
            include: {
              client: { select: { id: true, name: true, email: true } },
              plan: { select: { id: true, name: true, price: true } },
            },
          },
        },
      }),
      prisma.invoice.count({ where }),
    ]);

    return NextResponse.json({
      invoices,
      pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
    });
  } catch (error) {
    console.error("Error fetching invoices:", error);
    return NextResponse.json({ error: "Erro ao buscar faturas" }, { status: 500 });
  }
}