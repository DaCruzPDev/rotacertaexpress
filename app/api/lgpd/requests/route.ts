import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { z } from "zod";

const lgpdRequestSchema = z.object({
  type: z.enum(["ACCESS", "RECTIFICATION", "ERASURE", "PORTABILITY", "RESTRICTION", "OBJECTION"]),
  reason: z.string().min(10, "Descreva o motivo da solicitação"),
});

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
    }

    const body = await request.json();
    const validated = lgpdRequestSchema.parse(body);

    // Find client
    const client = await prisma.client.findFirst({
      where: { userId: BigInt(session.user.id) },
    });

    if (!client) {
      return NextResponse.json({ error: "Cliente não encontrado" }, { status: 404 });
    }

    // Create LGPD request (stored as audit log with special type)
    const requestRecord = await prisma.auditLog.create({
      data: {
        userId: BigInt(session.user.id),
        action: `LGPD_${validated.type}`,
        entityType: "LGPDRequest",
        entityId: `req-${Date.now()}`,
        newValues: {
          clientId: client.id.toString(),
          type: validated.type,
          reason: validated.reason,
          status: "PENDING",
          requestedAt: new Date().toISOString(),
        } as any,
      },
    });

    // Notify admins
    const admins = await prisma.user.findMany({
      where: { role: { in: ["MASTER", "ADMIN"] }, status: "ACTIVE" },
      select: { id: true },
    });

    await prisma.notification.createMany({
      data: admins.map((admin) => ({
        userId: admin.id,
        type: "NEW_TICKET",
        title: `Solicitação LGPD: ${validated.type}`,
        message: `Cliente ${client.name} solicitou ${validated.type.toLowerCase()} de dados.`,
        link: `/dashboard/admin/lgpd/${requestRecord.id}`,
      })),
    });

    return NextResponse.json({
      id: requestRecord.id,
      type: validated.type,
      status: "PENDING",
      message: "Solicitação registrada. Nossa equipe entrará em contato em até 15 dias úteis.",
    }, { status: 201 });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: "Dados inválidos", details: error.errors }, { status: 400 });
    }
    console.error("Error creating LGPD request:", error);
    return NextResponse.json({ error: "Erro ao registrar solicitação" }, { status: 500 });
  }
}

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
    }

    // Client can see their own requests
    if (session.user.role === "CLIENT" || session.user.role === "PROJECT_ADMIN") {
      const client = await prisma.client.findFirst({
        where: { userId: BigInt(session.user.id) },
      });

      if (!client) {
        return NextResponse.json({ requests: [] });
      }

      const requests = await prisma.auditLog.findMany({
        where: {
          action: { startsWith: "LGPD_" },
          newValues: { path: ["clientId"], equals: client.id.toString() },
        },
        orderBy: { createdAt: "desc" },
      });

      return NextResponse.json({ requests });
    }

    // Admin can see all
    if (["MASTER", "ADMIN"].includes(session.user.role)) {
      const { searchParams } = new URL(request.url);
      const page = parseInt(searchParams.get("page") || "1");
      const limit = parseInt(searchParams.get("limit") || "20");
      const status = searchParams.get("status") || "";

      const where: any = {
        action: { startsWith: "LGPD_" },
      };

      if (status) {
        where.newValues = { path: ["status"], equals: status };
      }

      const [requests, total] = await Promise.all([
        prisma.auditLog.findMany({
          where,
          orderBy: { createdAt: "desc" },
          skip: (page - 1) * limit,
          take: limit,
        }),
        prisma.auditLog.count({ where }),
      ]);

      return NextResponse.json({
        requests,
        pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
      });
    }

    return NextResponse.json({ error: "Sem permissão" }, { status: 403 });
  } catch (error) {
    console.error("Error fetching LGPD requests:", error);
    return NextResponse.json({ error: "Erro ao buscar solicitações" }, { status: 500 });
  }
}