import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { z } from "zod";

const productSchema = z.object({
  category: z.enum(["SAAS", "MOBILE_APP", "WEBSITE", "WEB_SYSTEM", "CUSTOM_PLATFORM", "MANAGEMENT_SYSTEM", "OTHER"]),
  name: z.string().min(2, "Nome deve ter pelo menos 2 caracteres"),
  slug: z.string().min(2, "Slug deve ter pelo menos 2 caracteres").regex(/^[a-z0-9-]+$/, "Slug inválido"),
  description: z.string().optional(),
  shortDescription: z.string().max(500).optional(),
  features: z.array(z.string()).optional(),
  gallery: z.array(z.string().url()).optional(),
  demoUrl: z.string().url().optional().or(z.literal("")),
  pricingModel: z.enum(["FREE", "ONE_TIME", "RECURRING"]).default("RECURRING"),
  published: z.boolean().default(false),
  metaTitle: z.string().optional(),
  metaDescription: z.string().optional(),
});

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    const { searchParams } = new URL(request.url);
    const page = parseInt(searchParams.get("page") || "1");
    const limit = parseInt(searchParams.get("limit") || "20");
    const search = searchParams.get("search") || "";
    const category = searchParams.get("category") || "";
    const publishedOnly = searchParams.get("published") === "true";

    const where: any = {};

    if (publishedOnly) {
      where.published = true;
    } else if (session) {
      // Admin can see all, filter by search
      if (search) {
        where.OR = [
          { name: { contains: search, mode: "insensitive" } },
          { slug: { contains: search, mode: "insensitive" } },
          { description: { contains: search, mode: "insensitive" } },
        ];
      }
      if (category) where.category = category;
    } else {
      // Public access - only published
      where.published = true;
      if (search) {
        where.OR = [
          { name: { contains: search, mode: "insensitive" } },
          { description: { contains: search, mode: "insensitive" } },
        ];
      }
      if (category) where.category = category;
    }

    const [products, total] = await Promise.all([
      prisma.product.findMany({
        where,
        orderBy: [{ sortOrder: "asc" }, { createdAt: "desc" }],
        skip: (page - 1) * limit,
        take: limit,
        include: {
          plans: { where: { isActive: true }, orderBy: { sortOrder: "asc" } },
          _count: { select: { plans: true, orders: true } },
        },
      }),
      prisma.product.count({ where }),
    ]);

    return NextResponse.json({
      products,
      pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
    });
  } catch (error) {
    console.error("Error fetching products:", error);
    return NextResponse.json({ error: "Erro ao buscar produtos" }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
    }

    if (!["MASTER", "ADMIN"].includes(session.user.role)) {
      return NextResponse.json({ error: "Sem permissão" }, { status: 403 });
    }

    const body = await request.json();
    const validated = productSchema.parse(body);

    // Check slug uniqueness
    const existingSlug = await prisma.product.findUnique({
      where: { slug: validated.slug },
    });
    if (existingSlug) {
      return NextResponse.json({ error: "Slug já existe" }, { status: 400 });
    }

    const product = await prisma.product.create({
      data: {
        category: validated.category,
        name: validated.name,
        slug: validated.slug,
        description: validated.description,
        shortDescription: validated.shortDescription,
        features: validated.features ? (validated.features as any) : null,
        gallery: validated.gallery ? (validated.gallery as any) : null,
        demoUrl: validated.demoUrl || null,
        pricingModel: validated.pricingModel,
        published: validated.published,
        metaTitle: validated.metaTitle,
        metaDescription: validated.metaDescription,
      },
    });

    await prisma.auditLog.create({
      data: {
        userId: BigInt(session.user.id),
        action: "CREATE_PRODUCT",
        entityType: "Product",
        entityId: product.id.toString(),
        newValues: product as any,
      },
    });

    return NextResponse.json(product, { status: 201 });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: "Dados inválidos", details: error.errors }, { status: 400 });
    }
    console.error("Error creating product:", error);
    return NextResponse.json({ error: "Erro ao criar produto" }, { status: 500 });
  }
}