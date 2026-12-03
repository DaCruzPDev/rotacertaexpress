import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { z } from "zod";

const updateProductSchema = z.object({
  name: z.string().min(2).optional(),
  slug: z.string().min(2).regex(/^[a-z0-9-]+$/).optional(),
  category: z.enum(["SAAS", "MOBILE_APP", "WEBSITE", "WEB_SYSTEM", "CUSTOM_PLATFORM", "MANAGEMENT_SYSTEM", "OTHER"]).optional(),
  description: z.string().optional().nullable(),
  shortDescription: z.string().max(500).optional().nullable(),
  features: z.array(z.string()).optional().nullable(),
  gallery: z.array(z.string().url()).optional().nullable(),
  demoUrl: z.string().url().optional().nullable(),
  pricingModel: z.enum(["FREE", "ONE_TIME", "RECURRING"]).optional(),
  published: z.boolean().optional(),
  sortOrder: z.number().int().optional(),
  metaTitle: z.string().optional().nullable(),
  metaDescription: z.string().optional().nullable(),
});

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(authOptions);
    const { id } = await params;

    const where: any = { id: BigInt(id) };

    // Public access - only published products
    if (!session) {
      where.published = true;
    }

    const product = await prisma.product.findUnique({
      where,
      include: {
        plans: {
          where: { isActive: true },
          orderBy: { sortOrder: "asc" },
        },
        _count: {
          select: { plans: true, orders: true },
        },
      },
    });

    if (!product) {
      return NextResponse.json({ error: "Produto não encontrado" }, { status: 404 });
    }

    // Check permissions for non-published products
    if (!product.published && session) {
      if (!["MASTER", "ADMIN"].includes(session.user.role)) {
        return NextResponse.json({ error: "Produto não encontrado" }, { status: 404 });
      }
    }

    return NextResponse.json(product);
  } catch (error) {
    console.error("Error fetching product:", error);
    return NextResponse.json({ error: "Erro ao buscar produto" }, { status: 500 });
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

    if (!["MASTER", "ADMIN"].includes(session.user.role)) {
      return NextResponse.json({ error: "Sem permissão" }, { status: 403 });
    }

    const { id } = await params;
    const body = await request.json();
    const validated = updateProductSchema.parse(body);

    const existingProduct = await prisma.product.findUnique({
      where: { id: BigInt(id) },
    });

    if (!existingProduct) {
      return NextResponse.json({ error: "Produto não encontrado" }, { status: 404 });
    }

    // Check slug uniqueness if changing
    if (validated.slug && validated.slug !== existingProduct.slug) {
      const slugExists = await prisma.product.findUnique({
        where: { slug: validated.slug },
      });
      if (slugExists) {
        return NextResponse.json({ error: "Slug já existe" }, { status: 400 });
      }
    }

    const product = await prisma.product.update({
      where: { id: BigInt(id) },
      data: {
        ...validated,
        features: validated.features ? (validated.features as any) : undefined,
        gallery: validated.gallery ? (validated.gallery as any) : undefined,
        updatedAt: new Date(),
      },
      include: { plans: true },
    });

    await prisma.auditLog.create({
      data: {
        userId: BigInt(session.user.id),
        action: "UPDATE_PRODUCT",
        entityType: "Product",
        entityId: id,
        oldValues: existingProduct as any,
        newValues: product as any,
      },
    });

    return NextResponse.json(product);
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: "Dados inválidos", details: error.errors }, { status: 400 });
    }
    console.error("Error updating product:", error);
    return NextResponse.json({ error: "Erro ao atualizar produto" }, { status: 500 });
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
      return NextResponse.json({ error: "Apenas MASTER pode excluir produtos" }, { status: 403 });
    }

    const { id } = await params;

    const product = await prisma.product.findUnique({
      where: { id: BigInt(id) },
    });

    if (!product) {
      return NextResponse.json({ error: "Produto não encontrado" }, { status: 404 });
    }

    await prisma.product.update({
      where: { id: BigInt(id) },
      data: { deletedAt: new Date(), published: false },
    });

    await prisma.auditLog.create({
      data: {
        userId: BigInt(session.user.id),
        action: "DELETE_PRODUCT",
        entityType: "Product",
        entityId: id,
        oldValues: product as any,
      },
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Error deleting product:", error);
    return NextResponse.json({ error: "Erro ao excluir produto" }, { status: 500 });
  }
}