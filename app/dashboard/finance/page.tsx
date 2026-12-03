"use client";

import { useState, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { cn, formatCurrency, formatDate, formatDateTime, getStatusColor } from "@/lib/utils";
import {
  DollarSign,
  CreditCard,
  AlertTriangle,
  TrendingUp,
  TrendingDown,
  Clock,
  Loader2,
  Filter,
  Download,
  BarChart3,
  Users,
  Package,
  MoreHorizontal,
  Eye,
  AlertCircle,
  CheckCircle,
  XCircle,
  Calendar,
} from "lucide-react";
import { DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuLabel } from "@/components/ui/dropdown-menu";
import { Select, SelectTrigger, SelectContent, SelectItem } from "@/components/ui/select";
import { Input } from "@/components/ui/input";

interface Subscription {
  id: string;
  status: string;
  currentPeriodStart: string;
  currentPeriodEnd: string;
  trialEnd?: string;
  billingCycle: number;
  autoRenew: boolean;
  client: { id: string; name: string; email: string; phone?: string; whatsapp?: string };
  project: { id: string; name: string; type: string };
  plan: { id: string; name: string; price: number; period: string; setupFee: number };
  _count: { invoices: number };
  invoices?: any[];
}

interface Invoice {
  id: string;
  number: string;
  amount: number;
  status: string;
  dueDate: string;
  paidAt?: string;
  subscription: {
    id: string;
    client: { name: string; email: string };
    plan: { name: string; price: number };
  };
}

export default function FinancePage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const clientId = searchParams.get("clientId");
  const projectId = searchParams.get("projectId");
  const subscriptionId = searchParams.get("subscriptionId");

  const [subscriptions, setSubscriptions] = useState<Subscription[]>([]);
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState("overview");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [stats, setStats] = useState({
    mrr: 0,
    arr: 0,
    activeSubs: 0,
    pastDue: 0,
    suspended: 0,
    cancelled: 0,
    pendingInvoices: 0,
    overdueInvoices: 0,
    thisMonthRevenue: 0,
  });

  useEffect(() => {
    fetchData();
  }, [clientId, projectId, subscriptionId, page, search, statusFilter]);

  const fetchData = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        page: page.toString(),
        limit: "20",
        search,
        status: statusFilter,
        ...(clientId && { clientId }),
        ...(projectId && { projectId }),
        ...(subscriptionId && { subscriptionId }),
      });

      const [subsRes, invRes, statsRes] = await Promise.all([
        fetch(`/api/finance/subscriptions?${params}`),
        fetch(`/api/finance/invoices?${params}`),
        fetch(`/api/finance/stats?${params}`),
      ]);

      const [subsData, invData, statsData] = await Promise.all([
        subsRes.json(),
        invRes.json(),
        statsRes.json(),
      ]);

      setSubscriptions(subsData.subscriptions);
      setInvoices(invData.invoices);
      setTotalPages(subsData.pagination?.totalPages || 1);
      setTotal(subsData.pagination?.total || 0);
      setStats(statsData);
    } catch (error) {
      console.error("Error fetching finance data:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleSuspend = async (id: string) => {
    if (!confirm("Suspender esta assinatura?")) return;
    try {
      await fetch(`/api/finance/subscriptions/${id}/suspend`, { method: "POST" });
      fetchData();
    } catch { alert("Erro ao suspender"); }
  };

  const handleReactivate = async (id: string) => {
    try {
      await fetch(`/api/finance/subscriptions/${id}/reactivate`, { method: "POST" });
      fetchData();
    } catch { alert("Erro ao reativar"); }
  };

  const handleCancel = async (id: string) => {
    if (!confirm("Cancelar definitivamente esta assinatura?")) return;
    try {
      await fetch(`/api/finance/subscriptions/${id}/cancel`, { method: "POST" });
      fetchData();
    } catch { alert("Erro ao cancelar"); }
  };

  const statusColors: Record<string, string> = {
    ACTIVE: "success",
    PAST_DUE: "warning",
    SUSPENDED: "destructive",
    CANCELLED: "destructive",
    TRIAL: "info",
    PENDING: "secondary",
    EXPIRED: "secondary",
  };

  const statusLabels: Record<string, string> = {
    ACTIVE: "Ativa",
    PAST_DUE: "Em atraso",
    SUSPENDED: "Suspensa",
    CANCELLED: "Cancelada",
    TRIAL: "Trial",
    PENDING: "Pendente",
    EXPIRED: "Expirada",
  };

  const invoiceStatusColors: Record<string, string> = {
    PAID: "success",
    PENDING: "warning",
    OVERDUE: "destructive",
    CANCELLED: "secondary",
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Financeiro</h1>
          <p className="text-muted-foreground mt-1">Controle financeiro, assinaturas e inadimplência</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" asChild>
            <a href="/dashboard/finance/export">
              <Download className="mr-2 h-4 w-4" />
              Exportar
            </a>
          </Button>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4 xl:grid-cols-8">
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">MRR</p>
                <p className="text-2xl font-bold">{formatCurrency(stats.mrr)}</p>
              </div>
              <div className="p-3 rounded-xl bg-purple-400/10">
                <DollarSign className="h-6 w-6 text-purple-400" />
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">ARR</p>
                <p className="text-2xl font-bold">{formatCurrency(stats.arr)}</p>
              </div>
              <div className="p-3 rounded-xl bg-blue-400/10">
                <TrendingUp className="h-6 w-6 text-blue-400" />
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Assinaturas Ativas</p>
                <p className="text-2xl font-bold">{stats.activeSubs}</p>
              </div>
              <div className="p-3 rounded-xl bg-green-400/10">
                <CheckCircle className="h-6 w-6 text-green-400" />
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Em Atraso</p>
                <p className="text-2xl font-bold text-yellow-400">{stats.pastDue}</p>
              </div>
              <div className="p-3 rounded-xl bg-yellow-400/10">
                <Clock className="h-6 w-6 text-yellow-400" />
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Suspensas</p>
                <p className="text-2xl font-bold text-red-400">{stats.suspended}</p>
              </div>
              <div className="p-3 rounded-xl bg-red-400/10">
                <XCircle className="h-6 w-6 text-red-400" />
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Faturas Pendentes</p>
                <p className="text-2xl font-bold">{stats.pendingInvoices}</p>
              </div>
              <div className="p-3 rounded-xl bg-orange-400/10">
                <Package className="h-6 w-6 text-orange-400" />
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Faturas Vencidas</p>
                <p className="text-2xl font-bold text-red-400">{stats.overdueInvoices}</p>
              </div>
              <div className="p-3 rounded-xl bg-red-400/10">
                <AlertTriangle className="h-6 w-6 text-red-400" />
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Receita do Mês</p>
                <p className="text-2xl font-bold">{formatCurrency(stats.thisMonthRevenue)}</p>
              </div>
              <div className="p-3 rounded-xl bg-emerald-400/10">
                <DollarSign className="h-6 w-6 text-emerald-400" />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-4">
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="overview">Visão Geral</TabsTrigger>
          <TabsTrigger value="subscriptions">Assinaturas</TabsTrigger>
          <TabsTrigger value="invoices">Faturas</TabsTrigger>
          <TabsTrigger value="delinquency">Inadimplência</TabsTrigger>
        </TabsList>

        {/* Overview Tab */}
        <TabsContent value="overview" className="space-y-6">
          {/* Revenue Chart */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center justify-between">
                <span className="flex items-center gap-2">
                  <BarChart3 className="h-5 w-5" />
                  Faturamento dos Últimos 12 Meses
                </span>
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="h-80 flex items-end justify-around gap-1 px-2">
                {/* Sample data - would come from API */}
                {[35, 42, 38, 55, 48, 62, 58, 71, 65, 78, 82, 89].map((value, index) => (
                  <div key={index} className="flex-1 flex flex-col items-center justify-end min-w-0">
                    <div
                      className="w-full bg-primary rounded-t transition-all hover:bg-primary/80 cursor-pointer"
                      style={{ height: `${value}%` }}
                      title={`R$ ${(value * 1000).toLocaleString()}`}
                    />
                    <span className="text-xs text-muted-foreground mt-1">
                      {["Jan", "Fev", "Mar", "Abr", "Mai", "Jun", "Jul", "Ago", "Set", "Out", "Nov", "Dez"][index]}
                    </span>
                  </div>
                ))}
              </div>
              <div className="flex items-center justify-between mt-4 text-sm">
                <span className="text-green-400 font-medium">
                  <TrendingUp className="inline h-3 w-3 mr-1" /> +24.5% vs ano anterior
                </span>
                <span className="text-muted-foreground">Total: R$ 567.890</span>
              </div>
            </CardContent>
          </Card>

          {/* Quick Actions */}
          <Card>
            <CardHeader>
              <CardTitle>Ações Rápidas</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <Button variant="outline" className="h-auto py-4 flex flex-col items-center gap-2" asChild>
                  <a href="/dashboard/finance/subscriptions/new">
                    <Plus className="h-6 w-6" />
                    <span>Nova Assinatura</span>
                  </a>
                </Button>
                <Button variant="outline" className="h-auto py-4 flex flex-col items-center gap-2" asChild>
                  <a href="/dashboard/finance/invoices/new">
                    <FileText className="h-6 w-6" />
                    <span>Gerar Fatura</span>
                  </a>
                </Button>
                <Button variant="outline" className="h-auto py-4 flex flex-col items-center gap-2" asChild>
                  <a href="/dashboard/finance/delinquency">
                    <AlertTriangle className="h-6 w-6" />
                    <span>Ver Inadimplentes</span>
                  </a>
                </Button>
                <Button variant="outline" className="h-auto py-4 flex flex-col items-center gap-2" asChild>
                  <a href="/dashboard/finance/reports">
                    <BarChart3 className="h-6 w-6" />
                    <span>Relatórios</span>
                  </a>
                </Button>
              </div>
            </CardContent>
          </Card>

          {/* Recent Invoices */}
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle>Faturas Recentes</CardTitle>
              <Button variant="outline" size="sm" asChild>
                <a href="/dashboard/finance/invoices">Ver todas</a>
              </Button>
            </CardHeader>
            <CardContent>
              {invoices.length > 0 ? (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Fatura</TableHead>
                      <TableHead>Cliente</TableHead>
                      <TableHead>Plano</TableHead>
                      <TableHead>Vencimento</TableHead>
                      <TableHead>Valor</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead className="w-40">Ações</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {invoices.slice(0, 10).map((invoice) => (
                      <TableRow key={invoice.id}>
                        <TableCell className="font-mono text-sm">{invoice.number}</TableCell>
                        <TableCell>{invoice.subscription.client.name}</TableCell>
                        <TableCell>{invoice.subscription.plan.name}</TableCell>
                        <TableCell>{formatDate(invoice.dueDate)}</TableCell>
                        <TableCell>{formatCurrency(invoice.amount)}</TableCell>
                        <TableCell>
                          <Badge variant={invoiceStatusColors[invoice.status] as any || "default"}>
                            {invoice.status}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button variant="ghost" size="icon"><MoreHorizontal className="h-4 w-4" /></Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end">
                              <DropdownMenuItem>Ver detalhes</DropdownMenuItem>
                              {invoice.status === "PENDING" && (
                                <DropdownMenuItem>Marcar como paga</DropdownMenuItem>
                              )}
                              {invoice.status === "OVERDUE" && (
                                <DropdownMenuItem>Enviar lembrete</DropdownMenuItem>
                              )}
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              ) : (
                <p className="text-muted-foreground text-center py-8">Nenhuma fatura encontrada</p>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Subscriptions Tab */}
        <TabsContent value="subscriptions" className="space-y-6">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle>Assinaturas ({total})</CardTitle>
              <div className="flex gap-2">
                <Select value={statusFilter} onValueChange={(v) => { setStatusFilter(v); setPage(1); }}>
                  <SelectTrigger className="w-[180px]">
                    <SelectContent>
                      <SelectItem value="">Todos</SelectItem>
                      <SelectItem value="ACTIVE">Ativas</SelectItem>
                      <SelectItem value="PAST_DUE">Em atraso</SelectItem>
                      <SelectItem value="SUSPENDED">Suspensas</SelectItem>
                      <SelectItem value="CANCELLED">Canceladas</SelectItem>
                      <SelectItem value="TRIAL">Trial</SelectItem>
                    </SelectContent>
                  </SelectTrigger>
                </Select>
                <Input placeholder="Buscar..." value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} className="w-64" />
              </div>
            </CardHeader>
            <CardContent>
              {loading ? (
                <div className="flex items-center justify-center h-64"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>
              ) : (
                <>
                  <div className="overflow-x-auto">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Assinatura</TableHead>
                          <TableHead>Cliente</TableHead>
                          <TableHead>Projeto</TableHead>
                          <TableHead>Plano</TableHead>
                          <TableHead>Status</TableHead>
                          <TableHead>Período</TableHead>
                          <TableHead>Próximo Vencimento</TableHead>
                          <TableHead className="w-56">Ações</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {subscriptions.length === 0 ? (
                          <TableRow>
                            <TableCell colSpan={8} className="text-center py-12 text-muted-foreground">
                              Nenhuma assinatura encontrada
                            </TableCell>
                          </TableRow>
                        ) : (
                          subscriptions.map((sub) => (
                            <TableRow key={sub.id}>
                              <TableCell>
                                <p className="font-medium font-mono text-sm">#{sub.id.slice(-6)}</p>
                                <p className="text-xs text-muted-foreground">Ciclo #{sub.billingCycle}</p>
                              </TableCell>
                              <TableCell>
                                <p className="font-medium">{sub.client.name}</p>
                                <p className="text-sm text-muted-foreground">{sub.client.email}</p>
                              </TableCell>
                              <TableCell>
                                <Badge variant="outline">{sub.project.type}</Badge>
                                <p className="text-sm">{sub.project.name}</p>
                              </TableCell>
                              <TableCell>
                                <p className="font-medium">{sub.plan.name}</p>
                                <p className="text-sm text-muted-foreground">{formatCurrency(Number(sub.plan.price))}/{sub.plan.period}</p>
                              </TableCell>
                              <TableCell>
                                <Badge variant={statusColors[sub.status] as any || "default"}>
                                  {statusLabels[sub.status] || sub.status}
                                </Badge>
                              </TableCell>
                              <TableCell>
                                {formatDate(sub.currentPeriodStart)} - {formatDate(sub.currentPeriodEnd)}
                              </TableCell>
                              <TableCell>
                                {sub.trialEnd && new Date(sub.trialEnd) > new Date() ? (
                                  <Badge variant="info">Trial até {formatDate(sub.trialEnd)}</Badge>
                                ) : (
                                  formatDate(sub.currentPeriodEnd)
                                )}
                              </TableCell>
                              <TableCell>
                                <DropdownMenu>
                                  <DropdownMenuTrigger asChild>
                                    <Button variant="ghost" size="icon" className="h-8 w-8">
                                      <MoreHorizontal className="h-4 w-4" />
                                    </Button>
                                  </DropdownMenuTrigger>
                                  <DropdownMenuContent align="end">
                                    <DropdownMenuLabel>
                                      <div className="font-medium">{sub.client.name}</div>
                                      <div className="text-xs text-muted-foreground">{sub.plan.name}</div>
                                    </DropdownMenuLabel>
                                    <DropdownMenuSeparator />
                                    <DropdownMenuItem onClick={() => router.push(`/dashboard/finance/subscriptions/${sub.id}`)}>
                                      <Eye className="mr-2 h-4 w-4" />
                                      Ver detalhes
                                    </DropdownMenuItem>
                                    {sub.status === "PAST_DUE" && (
                                      <>
                                        <DropdownMenuItem onClick={() => handleReactivate(sub.id)}>
                                          <CheckCircle className="mr-2 h-4 w-4" />
                                          Reativar
                                        </DropdownMenuItem>
                                        <DropdownMenuItem onClick={() => handleSuspend(sub.id)}>
                                          <XCircle className="mr-2 h-4 w-4" />
                                          Suspender
                                        </DropdownMenuItem>
                                      </>
                                    )}
                                    {sub.status === "SUSPENDED" && (
                                      <DropdownMenuItem onClick={() => handleReactivate(sub.id)}>
                                        <CheckCircle className="mr-2 h-4 w-4" />
                                        Reativar
                                      </DropdownMenuItem>
                                    )}
                                    {sub.status === "ACTIVE" && (
                                      <DropdownMenuItem onClick={() => handleSuspend(sub.id)} className="text-destructive">
                                        <XCircle className="mr-2 h-4 w-4" />
                                        Suspender
                                      </DropdownMenuItem>
                                    )}
                                    <DropdownMenuItem onClick={() => handleCancel(sub.id)} className="text-destructive">
                                      <Trash2 className="mr-2 h-4 w-4" />
                                      Cancelar
                                    </DropdownMenuItem>
                                  </DropdownMenuContent>
                                </DropdownMenu>
                              </TableCell>
                            </TableRow>
                          ))
                        )}
                      </TableBody>
                    </Table>
                  </div>

                  {totalPages > 1 && (
                    <div className="flex items-center justify-between px-4 py-3 border-t">
                      <p className="text-sm text-muted-foreground">
                        Mostrando {((page - 1) * 20) + 1} a {Math.min(page * 20, total)} de {total}
                      </p>
                      <div className="flex items-center gap-2">
                        <Button variant="outline" size="sm" onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={page === 1}>Anterior</Button>
                        <Button variant="outline" size="sm" onClick={() => setPage((p) => Math.min(totalPages, p + 1))} disabled={page === totalPages}>Próximo</Button>
                      </div>
                    </div>
                  )}
                </>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Invoices Tab */}
        <TabsContent value="invoices" className="space-y-6">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle>Faturas</CardTitle>
              <Button asChild>
                <a href="/dashboard/finance/invoices/new">
                  <Plus className="mr-2 h-4 w-4" />
                  Nova Fatura
                </a>
              </Button>
            </CardHeader>
            <CardContent>
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Fatura</TableHead>
                      <TableHead>Cliente</TableHead>
                      <TableHead>Assinatura</TableHead>
                      <TableHead>Vencimento</TableHead>
                      <TableHead>Valor</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Paga em</TableHead>
                      <TableHead className="w-40">Ações</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {invoices.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={8} className="text-center py-12 text-muted-foreground">
                          Nenhuma fatura encontrada
                        </TableCell>
                      </TableRow>
                    ) : (
                      invoices.map((invoice) => (
                        <TableRow key={invoice.id}>
                          <TableCell className="font-mono text-sm">{invoice.number}</TableCell>
                          <TableCell>{invoice.subscription.client.name}</TableCell>
                          <TableCell>{invoice.subscription.plan.name}</TableCell>
                          <TableCell>{formatDate(invoice.dueDate)}</TableCell>
                          <TableCell>{formatCurrency(invoice.amount)}</TableCell>
                          <TableCell>
                            <Badge variant={invoiceStatusColors[invoice.status] as any || "default"}>
                              {invoice.status}
                            </Badge>
                          </TableCell>
                          <TableCell>{invoice.paidAt ? formatDateTime(invoice.paidAt) : "—"}</TableCell>
                          <TableCell>
                            <DropdownMenu>
                              <DropdownMenuTrigger asChild>
                                <Button variant="ghost" size="icon"><MoreHorizontal className="h-4 w-4" /></Button>
                              </DropdownMenuTrigger>
                              <DropdownMenuContent align="end">
                                <DropdownMenuItem>Ver detalhes</DropdownMenuItem>
                                {invoice.status === "PENDING" && <DropdownMenuItem>Marcar como paga</DropdownMenuItem>}
                                {invoice.status === "OVERDUE" && <DropdownMenuItem>Enviar lembrete</DropdownMenuItem>}
                                <DropdownMenuItem>Baixar PDF</DropdownMenuItem>
                              </DropdownMenuContent>
                            </DropdownMenu>
                          </TableCell>
                        </TableRow>
                      ))}
                  </TableBody>
                </Table>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Delinquency Tab */}
        <TabsContent value="delinquency" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <AlertTriangle className="h-5 w-5 text-yellow-400" />
                Central de Inadimplência
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {[
                  { days: "1-3", label: "Vencimento hoje/atraso recente", color: "text-yellow-400", bg: "bg-yellow-400/10", icon: Clock },
                  { days: "4-10", label: "Atraso moderado", color: "text-orange-400", bg: "bg-orange-400/10", icon: AlertTriangle },
                  { days: "11-30", label: "Atraso crítico - risco de suspensão", color: "text-red-400", bg: "bg-red-400/10", icon: AlertCircle },
                  { days: "30+", label: "Suspenso por inadimplência", color: "text-red-600", bg: "bg-red-600/10", icon: XCircle },
                ].map((item) => (
                  <Card key={item.days} className={cn("border-l-4", item.bg.replace("bg-", "border-"))}>
                    <CardContent className="p-4">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <div className={cn("p-2 rounded-lg", item.bg)}>
                            <item.icon className={cn("h-5 w-5", item.color)} />
                          </div>
                          <div>
                            <p className="font-medium">{item.days} dias em atraso</p>
                            <p className="text-sm text-muted-foreground">{item.label}</p>
                          </div>
                        </div>
                        <Button variant="outline" size="sm">Ver clientes</Button>
                      </div>
                    </CardContent>
                  </Card>
                ))}

                {/* Overdue Subscriptions Table */}
                <div className="mt-6">
                  <h3 className="font-semibold mb-4">Assinaturas em Atraso</h3>
                  <div className="overflow-x-auto">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Cliente</TableHead>
                          <TableHead>Projeto</TableHead>
                          <TableHead>Plano</TableHead>
                          <TableHead>Vencimento</TableHead>
                          <TableHead>Dias Atraso</TableHead>
                          <TableHead>Valor</TableHead>
                          <TableHead>Status</TableHead>
                          <TableHead className="w-48">Ações</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {subscriptions.filter(s => s.status === "PAST_DUE" || s.status === "SUSPENDED").map((sub) => {
                          const dueDate = new Date(sub.currentPeriodEnd);
                          const daysOverdue = Math.floor((Date.now() - dueDate.getTime()) / (1000 * 60 * 60 * 24));
                          return (
                            <TableRow key={sub.id}>
                              <TableCell>
                                <p className="font-medium">{sub.client.name}</p>
                                <p className="text-sm text-muted-foreground">{sub.client.email}</p>
                              </TableCell>
                              <TableCell>{sub.project.name}</TableCell>
                              <TableCell>{sub.plan.name}</TableCell>
                              <TableCell>{formatDate(sub.currentPeriodEnd)}</TableCell>
                              <TableCell>
                                <Badge variant={daysOverdue > 30 ? "destructive" : daysOverdue > 10 ? "warning" : "default"}>
                                  {daysOverdue} dias
                                </Badge>
                              </TableCell>
                              <TableCell>{formatCurrency(Number(sub.plan.price))}</TableCell>
                              <TableCell>
                                <Badge variant={statusColors[sub.status] as any}>
                                  {statusLabels[sub.status]}
                                </Badge>
                              </TableCell>
                              <TableCell>
                                <DropdownMenu>
                                  <DropdownMenuTrigger asChild>
                                    <Button variant="ghost" size="icon"><MoreHorizontal className="h-4 w-4" /></Button>
                                  </DropdownMenuTrigger>
                                  <DropdownMenuContent align="end">
                                    <DropdownMenuItem onClick={() => handleReactivate(sub.id)}>
                                      <CheckCircle className="mr-2 h-4 w-4" />
                                      Reativar
                                    </DropdownMenuItem>
                                    <DropdownMenuItem onClick={() => handleSuspend(sub.id)}>
                                      <XCircle className="mr-2 h-4 w-4" />
                                      Suspender
                                    </DropdownMenuItem>
                                    <DropdownMenuSeparator />
                                    <DropdownMenuItem>Enviar cobrança WhatsApp</DropdownMenuItem>
                                    <DropdownMenuItem>Enviar cobrança E-mail</DropdownMenuItem>
                                    <DropdownMenuSeparator />
                                    <DropdownMenuItem>Gerar link de pagamento</DropdownMenuItem>
                                  </DropdownMenuContent>
                                </DropdownMenu>
                              </TableCell>
                            </TableRow>
                          );
                        })}
                      </TableBody>
                    </Table>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}

import { Plus, FileText, Trash2 } from "lucide-react";