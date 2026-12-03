import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { z } from "zod";

const updateTicketSchema = z.object({
  title: z.string().min(5).optional(),
  description: z.string().min(10).optional(),
  category: z.enum(["BUG", "IMPROVEMENT", "CHANGE_REQUEST", "INFO_UPDATE", "IMAGE_UPDATE", "TEXT_UPDATE", "NEW_FEATURE", "TECH_SUPPORT", "MAINTENANCE", "OTHER"]).optional(),
  priority: z.enum(["LOW", "MEDIUM", "HIGH", "CRITICAL"]).optional(),
  status: z.enum(["NEW_REQUEST", "AWAITING_ANALYSIS", "IN_ANALYSIS", "APPROVED", "AWAITING_QUOTE", "AWAITING_CLIENT_APPROVAL", "IN_DEVELOPMENT", "IN_TESTING", "COMPLETED", "REJECTED", "CANCELLED"]).optional(),
  assignedToId: z.string().transform((val) => val ? BigInt(val) : null).optional().nullable(),
  estimatedHours: z.number().optional().nullable(),
  quotedPrice: z.number().optional().nullable(),
  resolution: z.string().optional().nullable(),
});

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

    const ticket = await prisma.supportTicket.findUnique({
      where: { id: BigInt(id) },
      include: {
        client: { select: { id: true, name: true, email: true, company: true, phone: true, whatsapp: true } },
        project: { select: { id: true, name: true, type: true } },
        assignedTo: { select: { id: true, name: true, email: true, avatarUrl: true } },
        createdBy: { select: { id: true, name: true, email: true, avatarUrl: true, role: true } },
        messages: {
          include: { user: { select: { id: true, name: true, email: true, avatarUrl: true, role: true } } },
          orderBy: { createdAt: "asc" },
        },
        attachments: {
          orderBy: { createdAt: "desc" },
        },
        changeRequests: {
          orderBy: { createdAt: "desc" },
        },
        _count: { select: { messages: true, attachments: true } },
      },
    });

    if (!ticket) {
      return NextResponse.json({ error: "Chamado não encontrado" }, { status: 404 });
    }

    // Check permissions
    if (session.user.role !== "MASTER" && session.user.role !== "ADMIN") {
      const client = await prisma.client.findFirst({
        where: { userId: BigInt(session.user.id) },
      });
      if (!client || client.id !== ticket.clientId) {
        return NextResponse.json({ error: "Sem permissão" }, { status: 403 });
      }
    }

    return NextResponse.json(ticket);
  } catch (error) {
    console.error("Error fetching ticket:", error);
    return NextResponse.json({ error: "Erro ao buscar chamado" }, { status: 500 });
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

    if (!["MASTER", "ADMIN", "SUPPORT", "DEVELOPER"].includes(session.user.role)) {
      return NextResponse.json({ error: "Sem permissão" }, { status: 403 });
    }

    const { id } = await params;
    const body = await request.json();
    const validated = updateTicketSchema.parse(body);

    const existingTicket = await prisma.supportTicket.findUnique({
      where: { id: BigInt(id) },
      include: { client: true },
    });

    if (!existingTicket) {
      return NextResponse.json({ error: "Chamado não encontrado" }, { status: 404 });
    }

    // Client can only update their own tickets and only add messages
    if (session.user.role === "CLIENT" || session.user.role === "PROJECT_ADMIN") {
      const client = await prisma.client.findFirst({
        where: { userId: BigInt(session.user.id) },
      });
      if (!client || client.id !== existingTicket.clientId) {
        return NextResponse.json({ error: "Sem permissão" }, { status: 403 });
      }
      // Clients can't change status, priority, assignment, etc.
      delete validated.status;
      delete validated.priority;
      delete validated.assignedToId;
      delete validated.estimatedHours;
      delete validated.quotedPrice;
    }

    const updateData: any = { ...validated, updatedAt: new Date() };

    // Handle status transitions
    if (validated.status && validated.status !== existingTicket.status) {
      updateData.updatedAt = new Date();
      if (validated.status === "COMPLETED") {
        updateData.resolvedAt = new Date();
        updateData.resolvedBy = BigInt(session.user.id);
      }
    }

    const ticket = await prisma.supportTicket.update({
      where: { id: BigInt(id) },
      data: updateData,
      include: {
        client: true,
        project: true,
        assignedTo: true,
        createdBy: true,
      },
    });

    // Create notification for client if status changed
    if (validated.status && validated.status !== existingTicket.status) {
      await prisma.notification.create({
        data: {
          clientId: ticket.clientId,
          type: "NEW_TICKET",
          title: `Chamado atualizado: ${statusLabels[validated.status]}`,
          message: `Seu chamado "${ticket.title}" foi atualizado para: ${statusLabels[validated.status]}`,
          link: `/dashboard/support/${ticket.id}`,
        },
      });
    }

    await prisma.auditLog.create({
      data: {
        userId: BigInt(session.user.id),
        action: "UPDATE_TICKET",
        entityType: "SupportTicket",
        entityId: id,
        oldValues: existingTicket as any,
        newValues: ticket as any,
      },
    });

    return NextResponse.json(ticket);
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: "Dados inválidos", details: error.errors }, { status: 400 });
    }
    console.error("Error updating ticket:", error);
    return NextResponse.json({ error: "Erro ao atualizar chamado" }, { status: 500 });
  }
}

const statusLabels: Record<string, string> = {
  NEW_REQUEST: "Nova Solicitação", AWAITING_ANALYSIS: "Aguardando Análise", IN_ANALYSIS: "Em Análise",
  APPROVED: "Aprovada", AWAITING_QUOTE: "Aguardando Orçamento", AWAITING_CLIENT_APPROVAL: "Aguardando Aprovação Cliente",
  IN_DEVELOPMENT: "Em Desenvolvimento", IN_TESTING: "Em Testes", COMPLETED: "Concluída",
  REJECTED: "Rejeitada", CANCELLED: "Cancelada",
};