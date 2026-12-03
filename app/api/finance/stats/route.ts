import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
    }

    if (!["MASTER", "ADMIN", "FINANCE"].includes(session.user.role)) {
      return NextResponse.json({ error: "Sem permissão" }, { status: 403 });
    }

    const { searchParams } = new URL(request.url);
    const clientId = searchParams.get("clientId") || "";
    const projectId = searchParams.get("projectId") || "";
    const subscriptionId = searchParams.get("subscriptionId") || "";

    const where: any = {};

    if (clientId) where.clientId = BigInt(clientId);
    if (projectId) where.projectId = BigInt(projectId);
    if (subscriptionId) where.id = BigInt(subscriptionId);

    // Non-master users only see their own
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

    // Get all subscriptions for stats
    const subscriptions = await prisma.subscription.findMany({
      where,
      include: {
        plan: { select: { price: true } },
        invoices: { select: { amount: true, status: true, dueDate: true, paidAt: true } },
      },
    });

    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const endOfMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0);

    // Calculate stats
    let mrr = 0;
    let arr = 0;
    let activeSubs = 0;
    let pastDue = 0;
    let suspended = 0;
    let cancelled = 0;
    let trial = 0;
    let pendingInvoices = 0;
    let overdueInvoices = 0;
    let thisMonthRevenue = 0;

    for (const sub of subscriptions) {
      const monthlyPrice = Number(sub.plan.price);

      switch (sub.status) {
        case "ACTIVE":
        case "TRIAL":
          mrr += monthlyPrice;
          arr += monthlyPrice * 12;
          if (sub.status === "ACTIVE") activeSubs++;
          else trial++;
          break;
        case "PAST_DUE":
          pastDue++;
          mrr += monthlyPrice; // Still counts for MRR
          arr += monthlyPrice * 12;
          break;
        case "SUSPENDED":
          suspended++;
          break;
        case "CANCELLED":
          cancelled++;
          break;
        case "PENDING":
          break;
      }

      // Check invoices
      for (const invoice of sub.invoices) {
        if (invoice.status === "PENDING") {
          pendingInvoices++;
          if (new Date(invoice.dueDate) < now) {
            overdueInvoices++;
          }
        }
        if (invoice.status === "PAID" && invoice.paidAt) {
          const paidDate = new Date(invoice.paidAt);
          if (paidDate >= startOfMonth && paidDate <= endOfMonth) {
            thisMonthRevenue += Number(invoice.amount);
          }
        }
      }
    }

    return NextResponse.json({
      mrr,
      arr,
      activeSubs,
      pastDue,
      suspended,
      cancelled,
      trial,
      pendingInvoices,
      overdueInvoices,
      thisMonthRevenue,
      totalSubscriptions: subscriptions.length,
    });
  } catch (error) {
    console.error("Error fetching finance stats:", error);
    return NextResponse.json({ error: "Erro ao buscar estatísticas" }, { status: 500 });
  }
}