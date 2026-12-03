"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { cn, formatCurrency, formatDate, formatDateTime } from "@/lib/utils";
import {
  CreditCard,
  DollarSign,
  AlertTriangle,
  Clock,
  FileText,
  Download,
  Eye,
  AlertCircle,
  CheckCircle,
  XCircle,
} from "lucide-react";
import Link from "next/link";

const mockInvoices = [
  { id: "1", number: "INV-001", subscription: { plan: { name: "Profissional" }, project: { name: "ERP Empresa Teste" } }, dueDate: "2026-12-15", amount: 199.90, status: "PENDING", pdfUrl: "#" },
  { id: "2", number: "INV-002", subscription: { plan: { name: "Profissional" }, project: { name: "ERP Empresa Teste" } }, dueDate: "2026-11-15", amount: 199.90, status: "PAID", paidAt: "2026-11-14T10:30:00", pdfUrl: "#" },
  { id: "3", number: "INV-003", subscription: { plan: { name: "Pro" }, project: { name: "App Delivery" } }, dueDate: "2026-12-20", amount: 299.90, status: "PENDING", pdfUrl: "#" },
  { id: "4", number: "INV-004", subscription: { plan: { name: "Pro" }, project: { name: "App Delivery" } }, dueDate: "2026-11-20", amount: 299.90, status: "PAID", paidAt: "2026-11-19T14:22:00", pdfUrl: "#" },
  { id: "5", number: "INV-005", subscription: { plan: { name: "Pagamento Único" }, project: { name: "Site Institucional" } }, dueDate: "2026-01-15", amount: 2990.00, status: "PAID", paidAt: "2026-01-10T09:15:00", pdfUrl: "#" },
];

const mockPayments = [
  { id: "1", date: "2026-11-14T10:30:00", amount: 199.90, method: "PIX", status: "CONFIRMED", invoice: "INV-002" },
  { id: "2", date: "2026-11-19T14:22:00", amount: 299.90, method: "PIX", status: "CONFIRMED", invoice: "INV-004" },
  { id: "3", date: "2026-01-10T09:15:00", amount: 2990.00, method: "CREDIT_CARD", status: "CONFIRMED", invoice: "INV-005" },
];

const statusColors: Record<string, string> = {
  PAID: "success",
  PENDING: "warning",
  OVERDUE: "destructive",
  CANCELLED: "secondary",
};

const statusLabels: Record<string, string> = {
  PAID: "Paga",
  PENDING: "Pendente",
  OVERDUE: "Vencida",
  CANCELLED: "Cancelada",
};

const methodLabels: Record<string, string> = {
  PIX: "PIX",
  CREDIT_CARD: "Cartão de Crédito",
  BOLETO: "Boleto",
};

export default function ClientFinancePage() {
  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Meu Financeiro</h1>
          <p className="text-muted-foreground mt-1">Acompanhe faturas, pagamentos e vencimentos</p>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid gap-4 md:grid-cols-4">
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Total Pago</p>
                <p className="text-2xl font-bold">{formatCurrency(5689.70)}</p>
              </div>
              <div className="p-3 rounded-xl bg-green-400/10"><DollarSign className="h-6 w-6 text-green-400" /></div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Pendente</p>
                <p className="text-2xl font-bold text-yellow-400">{formatCurrency(499.80)}</p>
              </div>
              <div className="p-3 rounded-xl bg-yellow-400/10"><Clock className="h-6 w-6 text-yellow-400" /></div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Vencidas</p>
                <p className="text-2xl font-bold text-red-400">{formatCurrency(0)}</p>
              </div>
              <div className="p-3 rounded-xl bg-red-400/10"><AlertCircle className="h-6 w-6 text-red-400" /></div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Próximo Vencimento</p>
                <p className="text-sm font-bold">15/12/2026</p>
              </div>
              <div className="p-3 rounded-xl bg-blue-400/10"><Calendar className="h-6 w-6 text-blue-400" /></div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Alert */}
      <div className="p-4 rounded-lg border bg-yellow-50 border-yellow-200 flex items-center gap-3">
        <AlertTriangle className="h-5 w-5 text-yellow-400" />
        <div className="flex-1">
          <p className="font-medium text-yellow-800">Faturas próximas do vencimento</p>
          <p className="text-sm text-yellow-700">Você tem 2 fatura(s) vencendo nos próximos 10 dias. Programe-se para evitar juros.</p>
        </div>
        <Button variant="outline" size="sm">Ver Detalhes</Button>
      </div>

      <Tabs defaultValue="invoices" className="space-y-4">
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="invoices">Minhas Faturas ({mockInvoices.length})</TabsTrigger>
          <TabsTrigger value="payments">Histórico de Pagamentos ({mockPayments.length})</TabsTrigger>
          <TabsTrigger value="subscriptions">Assinaturas</TabsTrigger>
        </TabsList>

        {/* Invoices Tab */}
        <TabsContent value="invoices" className="space-y-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle>Faturas</CardTitle>
              <div className="flex gap-2">
                <Button variant="outline" size="sm"><Download className="mr-2 h-4 w-4" /> Exportar CSV</Button>
              </div>
            </CardHeader>
            <CardContent>
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Fatura</TableHead>
                      <TableHead>Sistema</TableHead>
                      <TableHead>Plano</TableHead>
                      <TableHead>Vencimento</TableHead>
                      <TableHead>Valor</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead className="w-48">Ações</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {mockInvoices.map((invoice) => (
                      <TableRow key={invoice.id}>
                        <TableCell className="font-mono text-sm">{invoice.number}</TableCell>
                        <TableCell>{invoice.subscription.project.name}</TableCell>
                        <TableCell>{invoice.subscription.plan.name}</TableCell>
                        <TableCell className={cn(invoice.status === "OVERDUE" ? "text-red-400" : "")}>
                          {formatDate(invoice.dueDate)}
                        </TableCell>
                        <TableCell className="font-semibold">{formatCurrency(invoice.amount)}</TableCell>
                        <TableCell>
                          <Badge variant={statusColors[invoice.status] as any || "default"}>
                            {statusLabels[invoice.status] || invoice.status}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-2">
                            <Button variant="ghost" size="icon" asChild>
                              <a href={invoice.pdfUrl} target="_blank" rel="noopener noreferrer">
                                <Eye className="h-4 w-4" />
                              </a>
                            </Button>
                            <Button variant="ghost" size="icon" asChild>
                              <a href={invoice.pdfUrl} download>
                                <Download className="h-4 w-4" />
                              </a>
                            </Button>
                            {invoice.status === "PENDING" && (
                              <Button variant="default" size="sm" asChild>
                                <Link href="/checkout">Pagar</Link>
                              </Button>
                            )}
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Payments Tab */}
        <TabsContent value="payments" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Histórico de Pagamentos</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Data</TableHead>
                      <TableHead>Fatura</TableHead>
                      <TableHead>Valor</TableHead>
                      <TableHead>Método</TableHead>
                      <TableHead>Status</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {mockPayments.map((payment) => (
                      <TableRow key={payment.id}>
                        <TableCell>{formatDateTime(payment.date)}</TableCell>
                        <TableCell className="font-mono text-sm">{payment.invoice}</TableCell>
                        <TableCell className="font-semibold">{formatCurrency(payment.amount)}</TableCell>
                        <TableCell><Badge variant="outline">{methodLabels[payment.method]}</Badge></TableCell>
                        <TableCell>
                          <Badge variant={statusColors[payment.status] as any || "default"}>
                            {payment.status}
                          </Badge>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Subscriptions Tab */}
        <TabsContent value="subscriptions" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Minhas Assinaturas</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {[
                  { id: "1", project: "ERP Empresa Teste", plan: "Profissional", price: 199.90, status: "ACTIVE", nextDue: "2026-12-15", cycle: 12 },
                  { id: "2", project: "App Delivery", plan: "Pro", price: 299.90, status: "ACTIVE", nextDue: "2026-12-20", cycle: 8 },
                  { id: "3", project: "Site Institucional", plan: "Pagamento Único", price: 2990.00, status: "ACTIVE", nextDue: null, cycle: 1 },
                ].map((sub) => (
                  <div key={sub.id} className="p-4 rounded-lg border">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-4">
                        <div className="p-3 rounded-lg bg-primary/10"><CreditCard className="h-5 w-5 text-primary" /></div>
                        <div>
                          <p className="font-semibold">{sub.project}</p>
                          <p className="text-sm text-muted-foreground">{sub.plan} • {formatCurrency(sub.price)}/mês</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-4">
                        <Badge variant={statusColors[sub.status] as any || "default"}>{statusLabels[sub.status] || sub.status}</Badge>
                        {sub.nextDue && (
                          <span className={cn("text-sm font-medium", new Date(sub.nextDue) < new Date() ? "text-red-400" : "text-yellow-400")}>
                            Próximo: {formatDate(sub.nextDue)}
                          </span>
                        )}
                        <span className="text-sm text-muted-foreground">Ciclo #{sub.cycle}</span>
                        <Button variant="outline" size="sm" asChild>
                          <Link href="/checkout">Renovar</Link>
                        </Button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}

import { Calendar } from "lucide-react";