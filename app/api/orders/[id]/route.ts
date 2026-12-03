import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
    }

    const { id } = await params;

    const order = await prisma.order.findUnique({
      where: { id: BigInt(id) },
      include: {
        client: { select: { id: true, name: true, email: true, phone: true, whatsapp: true } },
        items: {
          include: {
            product: { select: { id: true, name: true, slug: true } },
            plan: { select: { id: true, name: true, price: true } },
          },
        },
        payments: {
          include: { webhookEvents: true },
          orderBy: { createdAt: "desc" },
        },
        subscription: {
          include: { plan: { select: { id: true, name: true } } },
        },
      },
    });

    if (!order) {
      return NextResponse.json({ error: "Pedido não encontrado" }, { status: 404 });
    }

    // Check permissions
    if (session.user.role !== "MASTER" && session.user.role !== "ADMIN") {
      const client = await prisma.client.findFirst({
        where: { userId: BigInt(session.user.id) },
      });
      if (!client || client.id !== order.clientId) {
        return NextResponse.json({ error: "Sem permissão" }, { status: 403 });
      }
    }

    return NextResponse.json(order);
  } catch (error) {
    console.error("Error fetching order:", error);
    return NextResponse.json({ error: "Erro ao buscar pedido" }, { status: 500 });
  }
}