import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { z } from "zod";

const quoteSchema = z.object({
  estimatedHours: z.number().positive().optional(),
  quotedPrice: z.number().positive(),
  description: z.string().min(10, "Descrição deve ter pelo menos 10 caracteres"),
});

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
    }

    if (!["MASTER", "ADMIN", "SUPPORT", "DEVELOPER"].includes(session.user.role)) {
      return NextResponse.json({ error: "Sem permissão" }, { status: 403 });
    }

    const { id } = await params;
    const body = await request.json();
    const validated = quoteSchema.parse(body);

    const ticket = await prisma.supportTicket.findUnique({
      where: { id: BigInt(id) },
      include: { client: true },
    });

    if (!ticket) {
      return NextResponse.json({ error: "Chamado não encontrado" }, { status: 404 });
    }

    if (ticket.status !== "IN_ANALYSIS" && ticket.status !== "AWAITING_QUOTE") {
      return NextResponse.json({ error: "Chamado não está em fase de orçamento" }, { status: 400 });
    }

    const updatedTicket = await prisma.supportTicket.update({
      where: { id: BigInt(id) },
      data: {
        status: "AWAITING_QUOTE",
        estimatedHours: validated.estimatedHours,
        quotedPrice: validated.quotedPrice,
        updatedAt: new Date(),
      },
    });

    // Create change request for tracking
    const changeRequest = await prisma.changeRequest.create({
      data: {
        clientId: ticket.clientId,
        projectId: ticket.projectId,
        ticketId: BigInt(id),
        title: `Orçamento para: ${ticket.title}`,
        description: validated.description,
        type: "service",
        estimatedHours: validated.estimatedHours,
        quotedPrice: validated.quotedPrice,
        includesInPlan: false,
        status: "quoted",
      },
    });

    // Notify client
    await prisma.notification.create({
      data: {
        clientId: ticket.clientId,
        type: "QUOTE_AWAITING_APPROVAL",
        title: "Orçamento recebido",
        message: `Você recebeu um orçamento de ${formatCurrency(Number(validated.quotedPrice))} para o chamado "${ticket.title}".`,
        link: `/dashboard/support/${ticket.id}`,
      },
    });

    // Audit log
    await prisma.auditLog.create({
      data: {
        userId: BigInt(session.user.id),
        action: "SEND_QUOTE",
        entityType: "SupportTicket",
        entityId: id,
        newValues: { quotedPrice: validated.quotedPrice, estimatedHours: validated.estimatedHours } as any,
      },
    });

    return NextResponse.json({ ticket: updatedTicket, changeRequest });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: "Dados inválidos", details: error.errors }, { status: 400 });
    }
    console.error("Error sending quote:", error);
    return NextResponse.json({ error: "Erro ao enviar orçamento" }, { status: 500 });
  }
}

function formatCurrency(value: number): string {
  return new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(value);
}