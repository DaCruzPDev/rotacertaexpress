import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { z } from "zod";

const projectSchema = z.object({
  clientId: z.string().transform((val) => BigInt(val)),
  name: z.string().min(2, "Nome deve ter pelo menos 2 caracteres"),
  commercialName: z.string().optional(),
  description: z.string().optional(),
  category: z.enum(["ERP", "CRM", "ECOMMERCE", "SAAS_PLATFORM", "INSTITUTIONAL_WEBSITE", "LANDING_PAGE", "MOBILE_APPLICATION", "INTERNAL_TOOL", "MARKETPLACE", "DASHBOARD", "API_SERVICE", "OTHER"]),
  type: z.enum(["SAAS", "WEBSITE", "MOBILE_APP", "WEB_SYSTEM", "CUSTOM_SYSTEM"]),
  logoUrl: z.string().url().optional().or(z.literal("")),
  urlAccess: z.string().url().optional().or(z.literal("")),
  urlAdmin: z.string().url().optional().or(z.literal("")),
  adminId: z.string().transform((val) => BigInt(val)).optional(),
  planId: z.string().transform((val) => BigInt(val)).optional(),
  deploymentFee: z.number().default(0),
  monthlyFee: z.number().default(0),
  dueDate: z.string().datetime().optional(),
  internalNotes: z.string().optional(),
  technicalDocs: z.string().optional(),
  hostingEnv: z.string().optional(),
  status: z.enum(["IN_DEVELOPMENT", "IN_TESTING", "AVAILABLE_FOR_SALE", "SOLD", "ACTIVE", "IN_MAINTENANCE", "SUSPENDED", "CANCELLED", "ARCHIVED"]).default("IN_DEVELOPMENT"),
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
    const clientId = searchParams.get("clientId") || "";
    const type = searchParams.get("type") || "";

    const where: any = {};

    if (search) {
      where.OR = [
        { name: { contains: search, mode: "insensitive" } },
        { commercialName: { contains: search, mode: "insensitive" } },
        { description: { contains: search, mode: "insensitive" } },
      ];
    }

    if (status) where.status = status;
    if (type) where.type = type;
    if (clientId) where.clientId = BigInt(clientId);

    // Non-master users only see their own projects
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

    const [projects, total] = await Promise.all([
      prisma.project.findMany({
        where,
        orderBy: { createdAt: "desc" },
        skip: (page - 1) * limit,
        take: limit,
        include: {
          client: { select: { id: true, name: true, email: true, company: true } },
          admin: { select: { id: true, name: true, email: true } },
          plan: { select: { id: true, name: true, price: true } },
          _count: { select: { subscriptions: true, tickets: true, bugReports: true } },
        },
      }),
      prisma.project.count({ where }),
    ]);

    return NextResponse.json({
      projects,
      pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
    });
  } catch (error) {
    console.error("Error fetching projects:", error);
    return NextResponse.json({ error: "Erro ao buscar projetos" }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
    }

    if (!["MASTER", "ADMIN", "DEVELOPER"].includes(session.user.role)) {
      return NextResponse.json({ error: "Sem permissão" }, { status: 403 });
    }

    const body = await request.json();
    const validated = projectSchema.parse(body);

    const project = await prisma.project.create({
      data: {
        clientId: validated.clientId,
        name: validated.name,
        commercialName: validated.commercialName,
        description: validated.description,
        category: validated.category,
        type: validated.type,
        logoUrl: validated.logoUrl || null,
        urlAccess: validated.urlAccess || null,
        urlAdmin: validated.urlAdmin || null,
        adminId: validated.adminId,
        planId: validated.planId,
        deploymentFee: validated.deploymentFee,
        monthlyFee: validated.monthlyFee,
        dueDate: validated.dueDate ? new Date(validated.dueDate) : null,
        internalNotes: validated.internalNotes,
        technicalDocs: validated.technicalDocs,
        hostingEnv: validated.hostingEnv,
        status: validated.status,
      },
      include: {
        client: true,
        admin: true,
        plan: true,
      },
    });

    await prisma.auditLog.create({
      data: {
        userId: BigInt(session.user.id),
        action: "CREATE_PROJECT",
        entityType: "Project",
        entityId: project.id.toString(),
        newValues: project as any,
      },
    });

    return NextResponse.json(project, { status: 201 });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: "Dados inválidos", details: error.errors }, { status: 400 });
    }
    console.error("Error creating project:", error);
    return NextResponse.json({ error: "Erro ao criar projeto" }, { status: 500 });
  }
}