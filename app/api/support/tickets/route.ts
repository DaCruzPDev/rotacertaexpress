import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { z } from "zod";

const ticketSchema = z.object({
  projectId: z.string().transform((val) => BigInt(val)).optional(),
  category: z.enum(["BUG", "IMPROVEMENT", "CHANGE_REQUEST", "INFO_UPDATE", "IMAGE_UPDATE", "TEXT_UPDATE", "NEW_FEATURE", "TECH_SUPPORT", "MAINTENANCE", "OTHER"]),
  title: z.string().min(5, "Título deve ter pelo menos 5 caracteres"),
  description: z.string().min(10, "Descrição deve ter pelo menos 10 caracteres"),
  priority: z.enum(["LOW", "MEDIUM", "HIGH", "CRITICAL"]).default("MEDIUM"),
});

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
    const category = searchParams.get("category") || "";
    const priority = searchParams.get("priority") || "";
    const projectId = searchParams.get("projectId") || "";
    const clientId = searchParams.get("clientId") || "";

    const where: any = {};

    // Client can only see their own tickets
    if (session.user.role === "CLIENT" || session.user.role === "PROJECT_ADMIN") {
      const client = await prisma.client.findFirst({
        where: { userId: BigInt(session.user.id) },
      });
      if (client) {
        where.clientId = client.id;
      } else {
        where.id = -1;
      }
    } else {
      // Admin filters
      if (clientId) where.clientId = BigInt(clientId);
    }

    if (projectId) where.projectId = BigInt(projectId);
    if (status) where.status = status;
    if (category) where.category = category;
    if (priority) where.priority = priority;
    if (search) {
      where.OR = [
        { title: { contains: search, mode: "insensitive" } },
        { description: { contains: search, mode: "insensitive" } },
      ];
    }

    const [tickets, total] = await Promise.all([
      prisma.supportTicket.findMany({
        where,
        orderBy: { createdAt: "desc" },
        skip: (page - 1) * limit,
        take: limit,
        include: {
          client: { select: { id: true, name: true, email: true, company: true } },
          project: { select: { id: true, name: true, commercialName: true } },
          assignedTo: { select: { id: true, name: true, email: true } },
          createdBy: { select: { id: true, name: true, email: true } },
          _count: { select: { messages: true, attachments: true } },
        },
      }),
      prisma.supportTicket.count({ where }),
    ]);

    return NextResponse.json({
      tickets,
      pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
    });
  } catch (error) {
    console.error("Error fetching tickets:", error);
    return NextResponse.json({ error: "Erro ao buscar chamados" }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
    }

    const body = await request.json();
    const validated = ticketSchema.parse(body);

    // Find client
    let clientId: bigint;
    if (session.user.role === "CLIENT" || session.user.role === "PROJECT_ADMIN") {
      const client = await prisma.client.findFirst({
        where: { userId: BigInt(session.user.id) },
      });
      if (!client) {
        return NextResponse.json({ error: "Cliente não encontrado" }, { status: 404 });
      }
      clientId = client.id;

      // Verify project belongs to client
      if (validated.projectId) {
        const project = await prisma.project.findFirst({
          where: { id: validated.projectId, clientId: client.id },
        });
        if (!project) {
          return NextResponse.json({ error: "Projeto não encontrado" }, { status: 404 });
        }
      }
    } else {
      if (!validated.projectId) {
        return NextResponse.json({ error: "Projeto é obrigatório para administradores" }, { status: 400 });
      }
      const project = await prisma.project.findUnique({
        where: { id: validated.projectId },
        select: { clientId: true },
      });
      if (!project) {
        return NextResponse.json({ error: "Projeto não encontrado" }, { status: 404 });
      }
      clientId = project.clientId;
    }

    const ticket = await prisma.supportTicket.create({
      data: {
        clientId,
        projectId: validated.projectId,
        createdById: BigInt(session.user.id),
        category: validated.category,
        title: validated.title,
        description: validated.description,
        priority: validated.priority,
        status: "NEW_REQUEST",
      },
      include: {
        client: true,
        project: true,
        createdBy: true,
      },
    });

    // Create initial message
    await prisma.ticketMessage.create({
      data: {
        ticketId: ticket.id,
        userId: BigInt(session.user.id),
        message: validated.description,
        isInternal: false,
      },
    });

    // Create notification for admins
    const admins = await prisma.user.findMany({
      where: { role: { in: ["MASTER", "ADMIN", "SUPPORT"] } },
      select: { id: true },
    });

    await prisma.notification.createMany({
      data: admins.map((admin) => ({
        userId: admin.id,
        type: "NEW_TICKET",
        title: "Novo chamado de suporte",
        message: `${ticket.client.name} abriu: ${ticket.title}`,
        link: `/dashboard/support/${ticket.id}`,
      })),
    });

    await prisma.auditLog.create({
      data: {
        userId: BigInt(session.user.id),
        action: "CREATE_TICKET",
        entityType: "SupportTicket",
        entityId: ticket.id.toString(),
        newValues: ticket as any,
      },
    });

    return NextResponse.json(ticket, { status: 201 });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: "Dados inválidos", details: error.errors }, { status: 400 });
    }
    console.error("Error creating ticket:", error);
    return NextResponse.json({ error: "Erro ao criar chamado" }, { status: 500 });
  }
}