import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { z } from "zod";
import bcrypt from "bcryptjs";

const updateUserSchema = z.object({
  name: z.string().min(2).optional(),
  email: z.string().email().optional(),
  role: z.enum(["MASTER", "ADMIN", "SUPPORT", "DEVELOPER", "FINANCE", "CLIENT", "PROJECT_ADMIN"]).optional(),
  status: z.enum(["ACTIVE", "INACTIVE", "SUSPENDED"]).optional(),
  password: z.string().min(8).optional(),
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

    if (session.user.role !== "MASTER" && session.user.role !== "ADMIN") {
      return NextResponse.json({ error: "Sem permissão" }, { status: 403 });
    }

    const { id } = await params;

    const user = await prisma.user.findUnique({
      where: { id: BigInt(id) },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        status: true,
        avatarUrl: true,
        lastLoginAt: true,
        createdAt: true,
        updatedAt: true,
        _count: {
          select: { adminProjects: true, assignedTickets: true },
        },
      },
    });

    if (!user) {
      return NextResponse.json({ error: "Usuário não encontrado" }, { status: 404 });
    }

    return NextResponse.json(user);
  } catch (error) {
    console.error("Error fetching user:", error);
    return NextResponse.json({ error: "Erro ao buscar usuário" }, { status: 500 });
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

    if (session.user.role !== "MASTER") {
      return NextResponse.json({ error: "Apenas MASTER pode editar usuários administrativos" }, { status: 403 });
    }

    const { id } = await params;
    const body = await request.json();
    const validated = updateUserSchema.parse(body);

    const existingUser = await prisma.user.findUnique({
      where: { id: BigInt(id) },
    });

    if (!existingUser) {
      return NextResponse.json({ error: "Usuário não encontrado" }, { status: 404 });
    }

    // Check email uniqueness if changing
    if (validated.email && validated.email !== existingUser.email) {
      const emailExists = await prisma.user.findUnique({
        where: { email: validated.email },
      });
      if (emailExists) {
        return NextResponse.json({ error: "E-mail já cadastrado" }, { status: 400 });
      }
    }

    // Prevent demoting the last MASTER
    if (existingUser.role === "MASTER" && validated.role && validated.role !== "MASTER") {
      const masterCount = await prisma.user.count({
        where: { role: "MASTER", status: "ACTIVE" },
      });
      if (masterCount <= 1) {
        return NextResponse.json({ error: "Não é possível remover o último MASTER ativo" }, { status: 400 });
      }
    }

    const updateData: any = { ...validated, updatedAt: new Date() };

    // Hash password if provided
    if (validated.password) {
      updateData.passwordHash = await bcrypt.hash(validated.password, 12);
    }
    delete updateData.password;

    const user = await prisma.user.update({
      where: { id: BigInt(id) },
      data: updateData,
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        status: true,
        avatarUrl: true,
        lastLoginAt: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    await prisma.auditLog.create({
      data: {
        userId: BigInt(session.user.id),
        action: "UPDATE_USER",
        entityType: "User",
        entityId: id,
        oldValues: existingUser as any,
        newValues: user as any,
      },
    });

    return NextResponse.json(user);
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: "Dados inválidos", details: error.errors }, { status: 400 });
    }
    console.error("Error updating user:", error);
    return NextResponse.json({ error: "Erro ao atualizar usuário" }, { status: 500 });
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
      return NextResponse.json({ error: "Apenas MASTER pode excluir usuários" }, { status: 403 });
    }

    const { id } = await params;

    // Prevent self-deletion
    if (BigInt(id) === BigInt(session.user.id)) {
      return NextResponse.json({ error: "Não é possível excluir a si mesmo" }, { status: 400 });
    }

    const user = await prisma.user.findUnique({
      where: { id: BigInt(id) },
    });

    if (!user) {
      return NextResponse.json({ error: "Usuário não encontrado" }, { status: 404 });
    }

    // Prevent deleting the last MASTER
    if (user.role === "MASTER") {
      const masterCount = await prisma.user.count({
        where: { role: "MASTER", status: "ACTIVE" },
      });
      if (masterCount <= 1) {
        return NextResponse.json({ error: "Não é possível excluir o último MASTER ativo" }, { status: 400 });
      }
    }

    await prisma.user.update({
      where: { id: BigInt(id) },
      data: { status: "INACTIVE", deletedAt: new Date() },
    });

    await prisma.auditLog.create({
      data: {
        userId: BigInt(session.user.id),
        action: "DELETE_USER",
        entityType: "User",
        entityId: id,
        oldValues: user as any,
      },
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Error deleting user:", error);
    return NextResponse.json({ error: "Erro ao excluir usuário" }, { status: 500 });
  }
}