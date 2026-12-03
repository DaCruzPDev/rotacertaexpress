import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { createPixCharge, createCreditCardCharge } from "@/lib/pagbank";
import { z } from "zod";

const checkoutSchema = z.object({
  planId: z.string().transform((val) => BigInt(val)),
  paymentMethod: z.enum(["PIX", "CREDIT_CARD"]),
  installments: z.number().int().min(1).max(12).default(1),
  customerName: z.string().min(2),
  customerEmail: z.string().email(),
  customerPhone: z.string().optional(),
  customerDocument: z.string().min(11),
  customerId: z.string().transform((val) => BigInt(val)).optional(), // For existing clients
});

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    const body = await request.json();
    const validated = checkoutSchema.parse(body);

    // Get plan details
    const plan = await prisma.plan.findUnique({
      where: { id: validated.planId },
      include: { product: true },
    });

    if (!plan || !plan.isActive) {
      return NextResponse.json({ error: "Plano não encontrado ou inativo" }, { status: 404 });
    }

    let client: any = null;

    // Find or create client
    if (validated.customerId) {
      client = await prisma.client.findUnique({
        where: { id: validated.customerId },
        include: { user: true },
      });
    } else {
      client = await prisma.client.findFirst({
        where: { email: validated.customerEmail },
        include: { user: true },
      });
    }

    // If no client found, create new one
    if (!client) {
      const bcrypt = require("bcryptjs");
      const tempPassword = Math.random().toString(36).slice(-10);
      const passwordHash = await bcrypt.hash(tempPassword, 12);

      const user = await prisma.user.create({
        data: {
          email: validated.customerEmail,
          name: validated.customerName,
          passwordHash,
          role: "CLIENT",
          status: "ACTIVE",
        },
      });

      client = await prisma.client.create({
        data: {
          userId: user.id,
          cpfCnpj: validated.customerDocument.replace(/\D/g, ""),
          name: validated.customerName,
          email: validated.customerEmail,
          phone: validated.customerPhone,
          status: "ACTIVE",
        },
        include: { user: true },
      });
    }

    // Create order
    const totalAmount = Number(plan.price) + Number(plan.setupFee);
    const order = await prisma.order.create({
      data: {
        clientId: client.id,
        customerName: validated.customerName,
        customerEmail: validated.customerEmail,
        customerPhone: validated.customerPhone,
        customerDocument: validated.customerDocument.replace(/\D/g, ""),
        status: "PENDING",
        totalAmount,
        currency: "BRL",
        items: [{
          productId: plan.productId,
          planId: plan.id,
          name: `${plan.product.name} - ${plan.name}`,
          quantity: 1,
          unitPrice: plan.price,
          totalPrice: plan.price,
        }] as any,
      },
    });

    // Create subscription record (pending)
    const subscription = await prisma.subscription.create({
      data: {
        orderId: order.id,
        clientId: client.id,
        planId: plan.id,
        status: "PENDING",
        currentPeriodStart: new Date(),
        currentPeriodEnd: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
        autoRenew: true,
      },
    });

    // Create payment record
    const payment = await prisma.payment.create({
      data: {
        orderId: order.id,
        subscriptionId: subscription.id,
        method: validated.paymentMethod,
        status: "PENDING",
        amount: totalAmount,
        netAmount: totalAmount,
        currency: "BRL",
      },
    });

    // Create charge in PagBank
    const webhookUrl = `${process.env.NEXT_PUBLIC_APP_URL}/api/webhooks/pagbank`;
    const items = [{
      name: `${plan.product.name} - ${plan.name}`,
      quantity: 1,
      unitAmount: Number(plan.price),
    }];

    if (Number(plan.setupFee) > 0) {
      items.push({
        name: `Taxa de implantação - ${plan.product.name}`,
        quantity: 1,
        unitAmount: Number(plan.setupFee),
      });
    }

    let pagbankResponse: any;

    if (validated.paymentMethod === "PIX") {
      pagbankResponse = await createPixCharge(
        order.id.toString(),
        {
          name: validated.customerName,
          email: validated.customerEmail,
          taxId: validated.customerDocument.replace(/\D/g, ""),
          phone: validated.customerPhone,
        },
        items,
        totalAmount,
        webhookUrl
      );
    } else {
      pagbankResponse = await createCreditCardCharge(
        order.id.toString(),
        {
          name: validated.customerName,
          email: validated.customerEmail,
          taxId: validated.customerDocument.replace(/\D/g, ""),
          phone: validated.customerPhone,
        },
        items,
        totalAmount,
        webhookUrl,
        validated.installments
      );
    }

    // Update order and payment with PagBank response
    await prisma.order.update({
      where: { id: order.id },
      data: { externalId: pagbankResponse.id },
    });

    await prisma.payment.update({
      where: { id: payment.id },
      data: { externalTransactionId: pagbankResponse.charges[0]?.id },
    });

    // Return checkout info to frontend
    return NextResponse.json({
      orderId: order.id.toString(),
      paymentId: payment.id.toString(),
      pixQrCode: pagbankResponse.charges[0]?.payment_method?.pix?.qr_code,
      pixQrCodeBase64: pagbankResponse.charges[0]?.payment_method?.pix?.qr_code_base64,
      pixExpiresAt: pagbankResponse.charges[0]?.payment_method?.pix?.expires_at,
      checkoutUrl: pagbankResponse.links?.find((l: any) => l.rel === "pay")?.href,
      amount: totalAmount,
    });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: "Dados inválidos", details: error.errors }, { status: 400 });
    }
    console.error("Checkout error:", error);
    return NextResponse.json({ error: "Erro ao processar checkout" }, { status: 500 });
  }
}