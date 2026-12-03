import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { z } from "zod";

const clientSchema = z.object({
  name: z.string().min(2, "Nome deve ter pelo menos 2 caracteres"),
  email: z.string().email("E-mail inválido"),
  cpfCnpj: z.string().min(11, "CPF/CNPJ inválido"),
  phone: z.string().optional(),
  whatsapp: z.string().optional(),
  company: z.string().optional(),
  address: z.string().optional(),
  city: z.string().optional(),
  state: z.string().optional(),
  zipCode: z.string().optional(),
  origin: z.string().optional(),
  notes: z.string().optional(),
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

    const where: any = {};

    if (search) {
      where.OR = [
        { name: { contains: search, mode: "insensitive" } },
        { email: { contains: search, mode: "insensitive" } },
        { cpfCnpj: { contains: search } },
        { company: { contains: search, mode: "insensitive" } },
      ];
    }

    if (status) {
      where.status = status;
    }

    // Non-master users only see their own clients
    if (session.user.role !== "MASTER" && session.user.role !== "ADMIN") {
      const client = await prisma.client.findFirst({
        where: { userId: BigInt(session.user.id) },
      });
      if (client) {
        where.id = client.id;
      } else {
        where.id = -1; // No results
      }
    }

    const [clients, total] = await Promise.all([
      prisma.client.findMany({
        where,
        orderBy: { createdAt: "desc" },
        skip: (page - 1) * limit,
        take: limit,
        include: {
          user: { select: { id: true, name: true, email: true, avatarUrl: true } },
          _count: { select: { projects: true, subscriptions: true, orders: true, tickets: true } },
        },
      }),
      prisma.client.count({ where }),
    ]);

    return NextResponse.json({
      clients,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    console.error("Error fetching clients:", error);
    return NextResponse.json({ error: "Erro ao buscar clientes" }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
    }

    // Only MASTER, ADMIN, SUPPORT can create clients
    if (!["MASTER", "ADMIN", "SUPPORT"].includes(session.user.role)) {
      return NextResponse.json({ error: "Sem permissão" }, { status: 403 });
    }

    const body = await request.json();
    const validated = clientSchema.parse(body);

    // Check if CPF/CNPJ already exists
    const existingCpfCnpj = await prisma.client.findUnique({
      where: { cpfCnpj: validated.cpfCnpj },
    });
    if (existingCpfCnpj) {
      return NextResponse.json({ error: "CPF/CNPJ já cadastrado" }, { status: 400 });
    }

    // Check if email already exists
    const existingEmail = await prisma.client.findUnique({
      where: { email: validated.email },
    });
    if (existingEmail) {
      return NextResponse.json({ error: "E-mail já cadastrado" }, { status: 400 });
    }

    // Create user account for client
    const bcrypt = require("bcryptjs");
    const tempPassword = Math.random().toString(36).slice(-10);
    const passwordHash = await bcrypt.hash(tempPassword, 12);

    const user = await prisma.user.create({
      data: {
        email: validated.email,
        name: validated.name,
        passwordHash,
        role: "CLIENT",
        status: "ACTIVE",
      },
    });

    // Create client
    const client = await prisma.client.create({
      data: {
        userId: user.id,
        cpfCnpj: validated.cpfCnpj,
        name: validated.name,
        email: validated.email,
        phone: validated.phone,
        whatsapp: validated.whatsapp,
        company: validated.company,
        address: validated.address,
        city: validated.city,
        state: validated.state,
        zipCode: validated.zipCode,
        origin: validated.origin,
        notes: validated.notes,
        status: "ACTIVE",
      },
      include: { user: true },
    });

    // Log audit
    await prisma.auditLog.create({
      data: {
        userId: BigInt(session.user.id),
        action: "CREATE_CLIENT",
        entityType: "Client",
        entityId: client.id.toString(),
        newValues: client as any,
      },
    });

    return NextResponse.json(client, { status: 201 });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: "Dados inválidos", details: error.errors }, { status: 400 });
    }
    console.error("Error creating client:", error);
    return NextResponse.json({ error: "Erro ao criar cliente" }, { status: 500 });
  }
}