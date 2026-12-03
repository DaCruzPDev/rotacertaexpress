import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { format, subDays, startOfDay, endOfDay, startOfMonth, endOfMonth, startOfWeek, endOfWeek, startOfYear, endOfYear } from "date-fns";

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
    const period = searchParams.get("period") || "month";

    // Calculate date range
    const now = new Date();
    let startDate: Date;
    let endDate: Date;

    switch (period) {
      case "today":
        startDate = startOfDay(now);
        endDate = endOfDay(now);
        break;
      case "week":
        startDate = startOfWeek(subDays(now, 7));
        endDate = endOfWeek(now);
        break;
      case "month":
        startDate = startOfMonth(now);
        endDate = endOfMonth(now);
        break;
      case "last_month":
        startDate = startOfMonth(subDays(now, 30));
        endDate = endOfMonth(subDays(now, 1));
        break;
      case "year":
        startDate = startOfYear(now);
        endDate = endOfYear(now);
        break;
      default:
        startDate = startOfMonth(now);
        endDate = endOfMonth(now);
    }

    // Build where clause for user access
    const where: any = {
      createdAt: { gte: startDate, lte: endDate },
    };

    // Non-master users only see their own data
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

    // Fetch data for reports
    const [
      orders,
      subscriptions,
      payments,
      invoices,
      clients,
      products,
    ] = await Promise.all([
      prisma.order.findMany({
        where,
        include: { items: true, payments: true, client: true },
      }),
      prisma.subscription.findMany({
        where: { ...where, status: { in: ["ACTIVE", "TRIAL", "PAST_DUE"] } },
        include: { plan: { include: { product: true } }, client: true },
      }),
      prisma.payment.findMany({
        where: { ...where, status: "CONFIRMED" },
        include: { order: true },
      }),
      prisma.invoice.findMany({
        where: { createdAt: { gte: startDate, lte: endDate } },
        include: { subscription: { include: { plan: { include: { product: true } }, client: true } } },
      }),
      prisma.client.findMany({ where: { createdAt: { gte: startDate, lte: endDate } } }),
      prisma.product.findMany({ include: { plans: true } }),
    ]);

    // Calculate KPIs
    const totalRevenue = orders.reduce((sum, o) => sum + Number(o.totalAmount), 0);
    const recurringRevenue = subscriptions
      .filter(s => s.status === "ACTIVE")
      .reduce((sum, s) => sum + Number(s.plan.price), 0);
    const oneTimeRevenue = orders
      .filter(o => o.items.some(i => i.product?.pricingModel === "ONE_TIME"))
      .reduce((sum, o) => sum + Number(o.totalAmount), 0);
    const setupRevenue = orders
      .filter(o => o.items.some(i => Number(i.unitPrice) > 0 && i.name.toLowerCase().includes("implantação")))
      .reduce((sum, o) => sum + Number(o.totalAmount), 0);
    const serviceRevenue = totalRevenue - recurringRevenue - oneTimeRevenue - setupRevenue;

    const pendingPayments = invoices
      .filter(i => i.status === "PENDING")
      .reduce((sum, i) => sum + Number(i.amount), 0);

    const overdueAmount = invoices
      .filter(i => i.status === "OVERDUE" || (i.status === "PENDING" && new Date(i.dueDate) < now))
      .reduce((sum, i) => sum + Number(i.amount), 0);

    const activeSubscriptions = subscriptions.filter(s => s.status === "ACTIVE").length;
    const churnedSubscriptions = await prisma.subscription.count({
      where: { status: "CANCELLED", cancelledAt: { gte: startDate, lte: endDate } },
    });
    const churnRate = activeSubscriptions > 0 ? (churnedSubscriptions / (activeSubscriptions + churnedSubscriptions)) * 100 : 0;

    const avgTicket = orders.length > 0 ? totalRevenue / orders.length : 0;
    const ltv = activeSubscriptions > 0 ? (recurringRevenue * 12) / activeSubscriptions : 0;

    // Revenue by period (monthly breakdown)
    const revenueByPeriod: any[] = [];
    const months = period === "year" ? 12 : period === "month" ? 1 : 1;
    // Simplified - would group by month in real implementation

    // Product revenue
    const productRevenueMap = new Map();
    for (const order of orders) {
      for (const item of order.items) {
        const key = item.productId?.toString() || "unknown";
        const existing = productRevenueMap.get(key) || { productId: key, productName: item.name, category: "OTHER", revenue: 0, subscriptions: 0, avgTicket: 0, count: 0 };
        existing.revenue += Number(item.totalPrice);
        existing.count += 1;
        productRevenueMap.set(key, existing);
      }
    }

    // Add subscription revenue to products
    for (const sub of subscriptions) {
      if (sub.status === "ACTIVE" && sub.plan.product) {
        const key = sub.plan.product.id.toString();
        const existing = productRevenueMap.get(key) || { productId: key, productName: sub.plan.product.name, category: sub.plan.product.category, revenue: 0, subscriptions: 0, avgTicket: 0, count: 0 };
        existing.revenue += Number(sub.plan.price) * 12; // Annual
        existing.subscriptions += 1;
        productRevenueMap.set(key, existing);
      }
    }

    const productRevenue = Array.from(productRevenueMap.values()).map(p => ({
      ...p,
      avgTicket: p.count > 0 ? p.revenue / p.count : 0,
    })).sort((a, b) => b.revenue - a.revenue);

    // Client revenue
    const clientRevenueMap = new Map();
    for (const order of orders) {
      const key = order.clientId?.toString() || "unknown";
      const existing = clientRevenueMap.get(key) || { clientId: key, clientName: order.customerName, company: "", totalRevenue: 0, activeSubscriptions: 0, totalPaid: 0, overdue: 0 };
      existing.totalRevenue += Number(order.totalAmount);
      clientRevenueMap.set(key, existing);
    }

    for (const payment of payments) {
      if (payment.order?.clientId) {
        const key = payment.order.clientId.toString();
        const existing = clientRevenueMap.get(key);
        if (existing) {
          existing.totalPaid += Number(payment.amount);
        }
      }
    }

    for (const sub of subscriptions) {
      if (sub.status === "ACTIVE") {
        const key = sub.clientId.toString();
        const existing = clientRevenueMap.get(key);
        if (existing) {
          existing.activeSubscriptions += 1;
        }
      }
    }

    const clientRevenue = Array.from(clientRevenueMap.values())
      .sort((a, b) => b.totalRevenue - a.totalRevenue);

    // Plan revenue
    const planRevenueMap = new Map();
    for (const sub of subscriptions) {
      if (sub.status === "ACTIVE") {
        const key = sub.planId.toString();
        const existing = planRevenueMap.get(key) || { planId: key, planName: sub.plan.name, productName: sub.plan.product?.name || "", revenue: 0, subscriptions: 0, mrr: 0 };
        existing.revenue += Number(sub.plan.price) * 12;
        existing.subscriptions += 1;
        existing.mrr += Number(sub.plan.price);
        planRevenueMap.set(key, existing);
      }
    }

    const planRevenue = Array.from(planRevenueMap.values())
      .sort((a, b) => b.mrr - a.mrr);

    return NextResponse.json({
      kpis: {
        totalRevenue,
        recurringRevenue,
        oneTimeRevenue,
        setupRevenue,
        serviceRevenue,
        pendingPayments,
        overdueAmount,
        churnRate,
        avgTicket,
        ltv,
      },
      revenue: revenueByPeriod,
      products: productRevenue,
      clients: clientRevenue,
      plans: planRevenue,
    });
  } catch (error) {
    console.error("Error fetching reports:", error);
    return NextResponse.json({ error: "Erro ao buscar relatórios" }, { status: 500 });
  }
}