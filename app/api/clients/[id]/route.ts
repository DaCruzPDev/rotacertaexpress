import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { z } from "zod";

const updateClientSchema = z.object({
  name: z.string().min(2).optional(),
  email: z.string().email().optional(),
  cpfCnpj: z.string().min(11).optional(),
  phone: z.string().optional().nullable(),
  whatsapp: z.string().optional().nullable(),
  company: z.string().optional().nullable(),
  address: z.string().optional().nullable(),
  city: z.string().optional().nullable(),
  state: z.string().optional().nullable(),
  zipCode: z.string().optional().nullable(),
  origin: z.string().optional().nullable(),
  notes: z.string().optional().nullable(),
  status: z.enum(["ACTIVE", "INACTIVE", "BLOCKED", "PROSPECT"]).optional(),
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

    // Check permissions
    const client = await prisma.client.findUnique({
      where: { id: BigInt(id) },
      include: {
        user: { select: { id: true, name: true, email: true, avatarUrl: true, role: true, status: true, lastLoginAt: true } },
        projects: {
          include: {
            plan: { select: { id: true, name: true } },
          },
          orderBy: { createdAt: "desc" },
        },
        subscriptions: {
          include: {
            plan: { select: { id: true, name: true, price: true, product: { select: { name: true } } } },
          },
          orderBy: { createdAt: "desc" },
        },
        orders: {
          include: {
            payments: { select: { method: true } },
          },
          orderBy: { createdAt: "desc" },
        },
        tickets: {
          include: {
            project: { select: { id: true, name: true } },
          },
          orderBy: { createdAt: "desc" },
        },
        _count: {
          select: { projects: true, subscriptions: true, orders: true, tickets: true },
        },
      },
    });

    if (!client) {
      return NextResponse.json({ error: "Cliente não encontrado" }, { status: 404 });
    }

    // Check access permissions
    if (session.user.role !== "MASTER" && session.user.role !== "ADMIN") {
      const userClient = await prisma.client.findFirst({
        where: { userId: BigInt(session.user.id) },
      });
      if (!userClient || userClient.id !== client.id) {
        return NextResponse.json({ error: "Sem permissão" }, { status: 403 });
      }
    }

    return NextResponse.json(client);
  } catch (error) {
    console.error("Error fetching client:", error);
    return NextResponse.json({ error: "Erro ao buscar cliente" }, { status: 500 });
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

    if (!["MASTER", "ADMIN", "SUPPORT"].includes(session.user.role)) {
      return NextResponse.json({ error: "Sem permissão" }, { status: 403 });
    }

    const { id } = await params;
    const body = await request.json();
    const validated = updateClientSchema.parse(body);

    // Check if client exists
    const existingClient = await prisma.client.findUnique({
      where: { id: BigInt(id) },
      include: { user: true },
    });

    if (!existingClient) {
      return NextResponse.json({ error: "Cliente não encontrado" }, { status: 404 });
    }

    // Check email uniqueness if changing
    if (validated.email && validated.email !== existingClient.email) {
      const emailExists = await prisma.client.findUnique({
        where: { email: validated.email },
      });
      if (emailExists) {
        return NextResponse.json({ error: "E-mail já cadastrado" }, { status: 400 });
      }
    }

    // Check CPF/CNPJ uniqueness if changing
    if (validated.cpfCnpj && validated.cpfCnpj !== existingClient.cpfCnpj) {
      const cpfCnpjExists = await prisma.client.findUnique({
        where: { cpfCnpj: validated.cpfCnpj },
      });
      if (cpfCnpjExists) {
        return NextResponse.json({ error: "CPF/CNPJ já cadastrado" }, { status: 400 });
      }
    }

    const client = await prisma.client.update({
      where: { id: BigInt(id) },
      data: {
        ...validated,
        updatedAt: new Date(),
      },
      include: {
        user: { select: { id: true, name: true, email: true, avatarUrl: true, role: true, status: true, lastLoginAt: true } },
        _count: {
          select: { projects: true, subscriptions: true, orders: true, tickets: true },
        },
      },
    });

    // Update user email if changed
    if (validated.email && validated.email !== existingClient.email) {
      await prisma.user.update({
        where: { id: existingClient.userId },
        data: { email: validated.email },
      });
    }

    await prisma.auditLog.create({
      data: {
        userId: BigInt(session.user.id),
        action: "UPDATE_CLIENT",
        entityType: "Client",
        entityId: id,
        oldValues: existingClient as any,
        newValues: client as any,
      },
    });

    return NextResponse.json(client);
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: "Dados inválidos", details: error.errors }, { status: 400 });
    }
    console.error("Error updating client:", error);
    return NextResponse.json({ error: "Erro ao atualizar cliente" }, { status: 500 });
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
      return NextResponse.json({ error: "Apenas MASTER pode excluir clientes" }, { status: 403 });
    }

    const { id } = await params;

    const client = await prisma.client.findUnique({
      where: { id: BigInt(id) },
      include: { user: true },
    });

    if (!client) {
      return NextResponse.json({ error: "Cliente não encontrado" }, { status: 404 });
    }

    // Soft delete - mark as deleted
    await prisma.client.update({
      where: { id: BigInt(id) },
      data: { deletedAt: new Date(), status: "INACTIVE" },
    });

    // Also deactivate user
    await prisma.user.update({
      where: { id: client.userId },
      data: { status: "INACTIVE", deletedAt: new Date() },
    });

    await prisma.auditLog.create({
      data: {
        userId: BigInt(session.user.id),
        action: "DELETE_CLIENT",
        entityType: "Client",
        entityId: id,
        oldValues: client as any,
      },
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Error deleting client:", error);
    return NextResponse.json({ error: "Erro ao excluir cliente" }, { status: 500 });
  }
}