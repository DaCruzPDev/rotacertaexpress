import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { z } from "zod";

const messageSchema = z.object({
  message: z.string().min(1, "Mensagem não pode ser vazia"),
  isInternal: z.boolean().default(false),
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

    const { id } = await params;
    const body = await request.json();
    const validated = messageSchema.parse(body);

    const ticket = await prisma.supportTicket.findUnique({
      where: { id: BigInt(id) },
      include: { client: true, assignedTo: true, createdBy: true },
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
      // Clients can't send internal messages
      if (validated.isInternal) {
        return NextResponse.json({ error: "Clientes não podem enviar mensagens internas" }, { status: 403 });
      }
    }

    // Support/Dev can only access tickets assigned to them or their projects
    if (["SUPPORT", "DEVELOPER"].includes(session.user.role)) {
      if (ticket.assignedToId !== BigInt(session.user.id) && ticket.createdById !== BigInt(session.user.id)) {
        return NextResponse.json({ error: "Sem permissão" }, { status: 403 });
      }
    }

    const message = await prisma.ticketMessage.create({
      data: {
        ticketId: BigInt(id),
        userId: BigInt(session.user.id),
        message: validated.message,
        isInternal: validated.isInternal,
      },
      include: {
        user: { select: { id: true, name: true, email: true, avatarUrl: true, role: true } },
      },
    });

    // Create notifications
    const notifyUsers: bigint[] = [];

    // Notify client if message is from staff
    if (!validated.isInternal && session.user.role !== "CLIENT" && session.user.role !== "PROJECT_ADMIN") {
      notifyUsers.push(ticket.client.userId!);
    }

    // Notify assigned staff if message is from client
    if (!validated.isInternal && (session.user.role === "CLIENT" || session.user.role === "PROJECT_ADMIN")) {
      if (ticket.assignedToId) notifyUsers.push(ticket.assignedToId);
      if (ticket.createdById !== ticket.assignedToId) notifyUsers.push(ticket.createdById);
    }

    // Notify on internal messages
    if (validated.isInternal) {
      if (ticket.assignedToId && ticket.assignedToId !== BigInt(session.user.id)) {
        notifyUsers.push(ticket.assignedToId);
      }
      if (ticket.createdById && ticket.createdById !== BigInt(session.user.id) && ticket.createdById !== ticket.assignedToId) {
        notifyUsers.push(ticket.createdById);
      }
    }

    // Remove duplicates and sender
    const uniqueNotifyUsers = [...new Set(notifyUsers)].filter(id => id !== BigInt(session.user.id));

    await prisma.notification.createMany({
      data: uniqueNotifyUsers.map(userId => ({
        userId,
        type: "NEW_TICKET",
        title: `Nova mensagem em: ${ticket.title}`,
        message: validated.isInternal
          ? `[Interno] ${session.user.name}: ${validated.message.substring(0, 100)}...`
          : `${session.user.name}: ${validated.message.substring(0, 100)}...`,
        link: `/dashboard/support/${ticket.id}`,
      })),
    });

    // Update ticket updatedAt
    await prisma.supportTicket.update({
      where: { id: BigInt(id) },
      data: { updatedAt: new Date() },
    });

    return NextResponse.json(message, { status: 201 });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: "Dados inválidos", details: error.errors }, { status: 400 });
    }
    console.error("Error creating message:", error);
    return NextResponse.json({ error: "Erro ao enviar mensagem" }, { status: 500 });
  }
}