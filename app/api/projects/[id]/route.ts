import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { z } from "zod";

const updateProjectSchema = z.object({
  name: z.string().min(2).optional(),
  commercialName: z.string().optional().nullable(),
  description: z.string().optional().nullable(),
  category: z.enum(["ERP", "CRM", "ECOMMERCE", "SAAS_PLATFORM", "INSTITUTIONAL_WEBSITE", "LANDING_PAGE", "MOBILE_APPLICATION", "INTERNAL_TOOL", "MARKETPLACE", "DASHBOARD", "API_SERVICE", "OTHER"]).optional(),
  type: z.enum(["SAAS", "WEBSITE", "MOBILE_APP", "WEB_SYSTEM", "CUSTOM_SYSTEM"]).optional(),
  logoUrl: z.string().url().optional().nullable(),
  urlAccess: z.string().url().optional().nullable(),
  urlAdmin: z.string().url().optional().nullable(),
  adminId: z.string().transform((val) => val ? BigInt(val) : null).optional().nullable(),
  planId: z.string().transform((val) => val ? BigInt(val) : null).optional().nullable(),
  deploymentFee: z.number().optional(),
  monthlyFee: z.number().optional(),
  dueDate: z.string().datetime().optional().nullable(),
  internalNotes: z.string().optional().nullable(),
  technicalDocs: z.string().optional().nullable(),
  hostingEnv: z.string().optional().nullable(),
  status: z.enum(["IN_DEVELOPMENT", "IN_TESTING", "AVAILABLE_FOR_SALE", "SOLD", "ACTIVE", "IN_MAINTENANCE", "SUSPENDED", "CANCELLED", "ARCHIVED"]).optional(),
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

    const project = await prisma.project.findUnique({
      where: { id: BigInt(id) },
      include: {
        client: { select: { id: true, name: true, email: true, company: true, phone: true } },
        admin: { select: { id: true, name: true, email: true } },
        plan: { select: { id: true, name: true, price: true, period: true, userLimit: true, features: true } },
        integration: true,
        subscriptions: {
          include: { plan: { select: { id: true, name: true, price: true } } },
          orderBy: { createdAt: "desc" },
        },
        tickets: {
          include: { project: { select: { id: true, name: true } } },
          orderBy: { createdAt: "desc" },
        },
        bugReports: {
          orderBy: { createdAt: "desc" },
        },
        _count: {
          select: { subscriptions: true, tickets: true, bugReports: true },
        },
      },
    });

    if (!project) {
      return NextResponse.json({ error: "Projeto não encontrado" }, { status: 404 });
    }

    // Check permissions
    if (session.user.role !== "MASTER" && session.user.role !== "ADMIN") {
      const client = await prisma.client.findFirst({
        where: { userId: BigInt(session.user.id) },
      });
      if (!client || client.id !== project.clientId) {
        return NextResponse.json({ error: "Sem permissão" }, { status: 403 });
      }
    }

    return NextResponse.json(project);
  } catch (error) {
    console.error("Error fetching project:", error);
    return NextResponse.json({ error: "Erro ao buscar projeto" }, { status: 500 });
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

    if (!["MASTER", "ADMIN", "DEVELOPER"].includes(session.user.role)) {
      return NextResponse.json({ error: "Sem permissão" }, { status: 403 });
    }

    const { id } = await params;
    const body = await request.json();
    const validated = updateProjectSchema.parse(body);

    const existingProject = await prisma.project.findUnique({
      where: { id: BigInt(id) },
    });

    if (!existingProject) {
      return NextResponse.json({ error: "Projeto não encontrado" }, { status: 404 });
    }

    const project = await prisma.project.update({
      where: { id: BigInt(id) },
      data: {
        ...validated,
        dueDate: validated.dueDate ? new Date(validated.dueDate) : null,
        updatedAt: new Date(),
      },
      include: {
        client: true,
        admin: true,
        plan: true,
        integration: true,
      },
    });

    await prisma.auditLog.create({
      data: {
        userId: BigInt(session.user.id),
        action: "UPDATE_PROJECT",
        entityType: "Project",
        entityId: id,
        oldValues: existingProject as any,
        newValues: project as any,
      },
    });

    return NextResponse.json(project);
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: "Dados inválidos", details: error.errors }, { status: 400 });
    }
    console.error("Error updating project:", error);
    return NextResponse.json({ error: "Erro ao atualizar projeto" }, { status: 500 });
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
      return NextResponse.json({ error: "Apenas MASTER pode excluir projetos" }, { status: 403 });
    }

    const { id } = await params;

    const project = await prisma.project.findUnique({
      where: { id: BigInt(id) },
    });

    if (!project) {
      return NextResponse.json({ error: "Projeto não encontrado" }, { status: 404 });
    }

    await prisma.project.update({
      where: { id: BigInt(id) },
      data: { deletedAt: new Date(), status: "ARCHIVED" },
    });

    await prisma.auditLog.create({
      data: {
        userId: BigInt(session.user.id),
        action: "DELETE_PROJECT",
        entityType: "Project",
        entityId: id,
        oldValues: project as any,
      },
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Error deleting project:", error);
    return NextResponse.json({ error: "Erro ao excluir projeto" }, { status: 500 });
  }
}