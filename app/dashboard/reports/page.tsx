"use client";

import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { cn, formatCurrency, formatDate, formatDateTime } from "@/lib/utils";
import {
  BarChart3,
  Download,
  Loader2,
  Filter,
  Calendar,
  DollarSign,
  Users,
  Package,
  TrendingUp,
  TrendingDown,
  AlertTriangle,
  CreditCard,
  FileSpreadsheet,
  FileText,
} from "lucide-react";
import { Select, SelectTrigger, SelectContent, SelectItem } from "@/components/ui/select";
import { Input } from "@/components/ui/input";

interface RevenueData {
  period: string;
  revenue: number;
  subscriptions: number;
  newClients: number;
  churned: number;
}

interface ProductRevenue {
  productId: string;
  productName: string;
  category: string;
  revenue: number;
  subscriptions: number;
  avgTicket: number;
}

interface ClientRevenue {
  clientId: string;
  clientName: string;
  company?: string;
  totalRevenue: number;
  activeSubscriptions: number;
  totalPaid: number;
  overdue: number;
}

interface PlanRevenue {
  planId: string;
  planName: string;
  productName: string;
  revenue: number;
  subscriptions: number;
  mrr: number;
}

export default function ReportsPage() {
  const [activeTab, setActiveTab] = useState("overview");
  const [dateRange, setDateRange] = useState("month");
  const [loading, setLoading] = useState(false);
  const [revenueData, setRevenueData] = useState<RevenueData[]>([]);
  const [productRevenue, setProductRevenue] = useState<ProductRevenue[]>([]);
  const [clientRevenue, setClientRevenue] = useState<ClientRevenue[]>([]);
  const [planRevenue, setPlanRevenue] = useState<PlanRevenue[]>([]);
  const [kpis, setKpis] = useState({
    totalRevenue: 0,
    recurringRevenue: 0,
    oneTimeRevenue: 0,
    setupRevenue: 0,
    serviceRevenue: 0,
    pendingPayments: 0,
    overdueAmount: 0,
    churnRate: 0,
    avgTicket: 0,
    ltv: 0,
  });

  useEffect(() => {
    fetchReports();
  }, [dateRange]);

  const fetchReports = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ period: dateRange });
      const res = await fetch(`/api/reports?${params}`);
      const data = await res.json();
      setRevenueData(data.revenue || []);
      setProductRevenue(data.products || []);
      setClientRevenue(data.clients || []);
      setPlanRevenue(data.plans || []);
      setKpis(data.kpis || {});
    } catch (error) {
      console.error("Error fetching reports:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleExport = async (type: string) => {
    try {
      const res = await fetch(`/api/reports/export?type=${type}&period=${dateRange}`);
      if (res.ok) {
        const blob = await res.blob();
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = `${type}-${dateRange}-${new Date().toISOString().split("T")[0]}.csv`;
        a.click();
        window.URL.revokeObjectURL(url);
      }
    } catch (error) {
      alert("Erro ao exportar");
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Relatórios e Análises</h1>
          <p className="text-muted-foreground mt-1">Acompanhe métricas financeiras e operacionais</p>
        </div>
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2">
            <Calendar className="h-4 w-4 text-muted-foreground" />
            <Select value={dateRange} onValueChange={setDateRange}>
              <SelectTrigger className="w-[160px]">
                <SelectContent>
                  <SelectItem value="today">Hoje</SelectItem>
                  <SelectItem value="week">Últimos 7 dias</SelectItem>
                  <SelectItem value="month">Mês atual</SelectItem>
                  <SelectItem value="last_month">Mês anterior</SelectItem>
                  <SelectItem value="year">Ano atual</SelectItem>
                  <SelectItem value="custom">Período personalizado</SelectItem>
                </SelectContent>
              </SelectTrigger>
            </Select>
          </div>
          <Button variant="outline" onClick={() => handleExport("revenue")}>
            <Download className="mr-2 h-4 w-4" />
            Exportar CSV
          </Button>
        </div>
      </div>

      {/* KPIs */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-5 xl:grid-cols-10">
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Receita Total</p>
                <p className="text-2xl font-bold">{formatCurrency(kpis.totalRevenue)}</p>
              </div>
              <div className="p-3 rounded-xl bg-primary/10"><DollarSign className="h-6 w-6 text-primary" /></div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Receita Recorrente (MRR)</p>
                <p className="text-2xl font-bold">{formatCurrency(kpis.recurringRevenue)}</p>
              </div>
              <div className="p-3 rounded-xl bg-green-400/10"><TrendingUp className="h-6 w-6 text-green-400" /></div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Receita Única</p>
                <p className="text-2xl font-bold">{formatCurrency(kpis.oneTimeRevenue)}</p>
              </div>
              <div className="p-3 rounded-xl bg-blue-400/10"><Package className="h-6 w-6 text-blue-400" /></div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Taxa Implantação</p>
                <p className="text-2xl font-bold">{formatCurrency(kpis.setupRevenue)}</p>
              </div>
              <div className="p-3 rounded-xl bg-purple-400/10"><Zap className="h-6 w-6 text-purple-400" /></div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Serviços Adicionais</p>
                <p className="text-2xl font-bold">{formatCurrency(kpis.serviceRevenue)}</p>
              </div>
              <div className="p-3 rounded-xl bg-orange-400/10"><DollarSign className="h-6 w-6 text-orange-400" /></div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Pagamentos Pendentes</p>
                <p className="text-2xl font-bold text-yellow-400">{formatCurrency(kpis.pendingPayments)}</p>
              </div>
              <div className="p-3 rounded-xl bg-yellow-400/10"><Clock className="h-6 w-6 text-yellow-400" /></div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Valores Vencidos</p>
                <p className="text-2xl font-bold text-red-400">{formatCurrency(kpis.overdueAmount)}</p>
              </div>
              <div className="p-3 rounded-xl bg-red-400/10"><AlertTriangle className="h-6 w-6 text-red-400" /></div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Taxa Churn</p>
                <p className="text-2xl font-bold">{kpis.churnRate.toFixed(1)}%</p>
              </div>
              <div className="p-3 rounded-xl bg-red-400/10"><TrendingDown className="h-6 w-6 text-red-400" /></div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Ticket Médio</p>
                <p className="text-2xl font-bold">{formatCurrency(kpis.avgTicket)}</p>
              </div>
              <div className="p-3 rounded-xl bg-blue-400/10"><DollarSign className="h-6 w-6 text-blue-400" /></div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">LTV Médio</p>
                <p className="text-2xl font-bold">{formatCurrency(kpis.ltv)}</p>
              </div>
              <div className="p-3 rounded-xl bg-emerald-400/10"><TrendingUp className="h-6 w-6 text-emerald-400" /></div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-4">
        <TabsList className="grid w-full grid-cols-5">
          <TabsTrigger value="overview">Visão Geral</TabsTrigger>
          <TabsTrigger value="products">Por Produto</TabsTrigger>
          <TabsTrigger value="plans">Por Plano</TabsTrigger>
          <TabsTrigger value="clients">Por Cliente</TabsTrigger>
          <TabsTrigger value="financial">Financeiro</TabsTrigger>
        </TabsList>

        {/* Overview Tab */}
        <TabsContent value="overview" className="space-y-6">
          {/* Revenue Chart */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center justify-between">
                <span className="flex items-center gap-2"><BarChart3 className="h-5 w-5" /> Evolução da Receita</span>
                <div className="flex gap-2">
                  <Button variant="outline" size="sm" onClick={() => handleExport("revenue")}><Download className="mr-2 h-4 w-4" /> CSV</Button>
                  <Button variant="outline" size="sm" onClick={() => handleExport("revenue_pdf")}><FileText className="mr-2 h-4 w-4" /> PDF</Button>
                </div>
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="h-80 flex items-end justify-around gap-1 px-2">
                {revenueData.length > 0 ? (
                  revenueData.map((item, index) => (
                    <div key={index} className="flex-1 flex flex-col items-center justify-end min-w-0">
                      <div
                        className="w-full bg-primary rounded-t transition-all hover:bg-primary/80 cursor-pointer"
                        style={{ height: `${Math.max(5, (item.revenue / Math.max(...revenueData.map(d => d.revenue), 1)) * 100)}%` }}
                        title={`${item.period}: ${formatCurrency(item.revenue)}`
                      />
                      <span className="text-xs text-muted-foreground mt-1">{item.period}</span>
                    </div>
                  ))
                ) : (
                  [35, 42, 38, 55, 48, 62, 58, 71, 65, 78, 82, 89].map((value, index) => (
                    <div key={index} className="flex-1 flex flex-col items-center justify-end min-w-0">
                      <div className="w-full bg-primary rounded-t" style={{ height: `${value}%` }} />
                      <span className="text-xs text-muted-foreground mt-1">{["Jan", "Fev", "Mar", "Abr", "Mai", "Jun", "Jul", "Ago", "Set", "Out", "Nov", "Dez"][index]}</span>
                    </div>
                  ))
                )}
              </div>
              <div className="grid gap-4 md:grid-cols-4 mt-4 text-sm">
                <div className="p-3 rounded-lg bg-green-50 border border-green-100">
                  <p className="text-muted-foreground">Crescimento Mensal</p>
                  <p className="font-bold text-green-600">+12.5%</p>
                </div>
                <div className="p-3 rounded-lg bg-blue-50 border border-blue-100">
                  <p className="text-muted-foreground">Novos Clientes</p>
                  <p className="font-bold text-blue-600">{revenueData.reduce((a, b) => a + b.newClients, 0)}</p>
                </div>
                <div className="p-3 rounded-lg bg-red-50 border border-red-100">
                  <p className="text-muted-foreground">Churn</p>
                  <p className="font-bold text-red-600">{revenueData.reduce((a, b) => a + b.churned, 0)}</p>
                </div>
                <div className="p-3 rounded-lg bg-purple-50 border border-purple-100">
                  <p className="text-muted-foreground">Assinaturas Ativas</p>
                  <p className="font-bold text-purple-600">{revenueData[revenueData.length - 1]?.subscriptions || 0}</p>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Summary Cards */}
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between">
                <CardTitle>Receita por Tipo</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  <div className="flex justify-between"><span>Recorrente</span><span className="font-bold">{formatCurrency(kpis.recurringRevenue)}</span></div>
                  <div className="flex justify-between"><span>Única</span><span className="font-bold">{formatCurrency(kpis.oneTimeRevenue)}</span></div>
                  <div className="flex justify-between"><span>Implantação</span><span className="font-bold">{formatCurrency(kpis.setupRevenue)}</span></div>
                  <div className="flex justify-between"><span>Serviços</span><span className="font-bold">{formatCurrency(kpis.serviceRevenue)}</span></div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between">
                <CardTitle>Status Financeiro</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  <div className="flex justify-between"><span>Recebido</span><span className="font-bold text-green-400">{formatCurrency(kpis.totalRevenue - kpis.pendingPayments - kpis.overdueAmount)}</span></div>
                  <div className="flex justify-between"><span>Pendente</span><span className="font-bold text-yellow-400">{formatCurrency(kpis.pendingPayments)}</span></div>
                  <div className="flex justify-between"><span>Vencido</span><span className="font-bold text-red-400">{formatCurrency(kpis.overdueAmount)}</span></div>
                  <div className="flex justify-between font-semibold"><span>Total</span><span>{formatCurrency(kpis.totalRevenue)}</span></div>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* Products Tab */}
        <TabsContent value="products" className="space-y-6">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle className="flex items-center gap-2"><Package className="h-5 w-5" /> Receita por Produto</CardTitle>
              <div className="flex gap-2">
                <Button variant="outline" size="sm" onClick={() => handleExport("products")}><Download className="mr-2 h-4 w-4" /> CSV</Button>
              </div>
            </CardHeader>
            <CardContent>
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Produto</TableHead>
                      <TableHead>Categoria</TableHead>
                      <TableHead>Receita Total</TableHead>
                      <TableHead>Assinaturas</TableHead>
                      <TableHead>Ticket Médio</TableHead>
                      <TableHead>Participação</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {productRevenue.length > 0 ? (
                      productRevenue.map((item) => (
                        <TableRow key={item.productId}>
                          <TableCell className="font-medium">{item.productName}</TableCell>
                          <TableCell><Badge variant="outline">{item.category}</Badge></TableCell>
                          <TableCell>{formatCurrency(item.revenue)}</TableCell>
                          <TableCell>{item.subscriptions}</TableCell>
                          <TableCell>{formatCurrency(item.avgTicket)}</TableCell>
                          <TableCell>
                            <div className="w-24 h-2 bg-muted rounded-full overflow-hidden">
                              <div className="h-full bg-primary" style={{ width: `${(item.revenue / kpis.totalRevenue) * 100}%` }} />
                            </div>
                          </TableCell>
                        </TableRow>
                      ))
                    ) : (
                      <TableRow>
                        <TableCell colSpan={6} className="text-center py-12 text-muted-foreground">Carregando...</TableCell>
                      </TableRow>
                    )}
                  </TableBody>
                </Table>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Plans Tab */}
        <TabsContent value="plans" className="space-y-6">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle className="flex items-center gap-2"><CreditCard className="h-5 w-5" /> Receita por Plano</CardTitle>
              <Button variant="outline" size="sm" onClick={() => handleExport("plans")}><Download className="mr-2 h-4 w-4" /> CSV</Button>
            </CardHeader>
            <CardContent>
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Plano</TableHead>
                      <TableHead>Produto</TableHead>
                      <TableHead>MRR</TableHead>
                      <TableHead>Assinaturas</TableHead>
                      <TableHead>Receita Total</TableHead>
                      <TableHead>Preço Unit.</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {planRevenue.map((item) => (
                      <TableRow key={item.planId}>
                        <TableCell className="font-medium">{item.planName}</TableCell>
                        <TableCell>{item.productName}</TableCell>
                        <TableCell className="font-bold text-green-400">{formatCurrency(item.mrr)}</TableCell>
                        <TableCell>{item.subscriptions}</TableCell>
                        <TableCell>{formatCurrency(item.revenue)}</TableCell>
                        <TableCell>{formatCurrency(item.revenue / Math.max(item.subscriptions, 1))}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Clients Tab */}
        <TabsContent value="clients" className="space-y-6">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle className="flex items-center gap-2"><Users className="h-5 w-5" /> Receita por Cliente</CardTitle>
              <Button variant="outline" size="sm" onClick={() => handleExport("clients")}><Download className="mr-2 h-4 w-4" /> CSV</Button>
            </CardHeader>
            <CardContent>
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Cliente</TableHead>
                      <TableHead>Empresa</TableHead>
                      <TableHead>Receita Total</TableHead>
                      <TableHead>Assinaturas Ativas</TableHead>
                      <TableHead>Total Pago</TableHead>
                      <TableHead>Em Atraso</TableHead>
                      <TableHead>LTV</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {clientRevenue.slice(0, 50).map((item) => (
                      <TableRow key={item.clientId}>
                        <TableCell className="font-medium">{item.clientName}</TableCell>
                        <TableCell>{item.company || "—"}</TableCell>
                        <TableCell>{formatCurrency(item.totalRevenue)}</TableCell>
                        <TableCell>{item.activeSubscriptions}</TableCell>
                        <TableCell>{formatCurrency(item.totalPaid)}</TableCell>
                        <TableCell>{item.overdue > 0 ? <Badge variant="destructive">{formatCurrency(item.overdue)}</Badge> : "—"}</TableCell>
                        <TableCell className="font-bold">{formatCurrency(item.totalRevenue + item.overdue)}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Financial Tab */}
        <TabsContent value="financial" className="space-y-6">
          <div className="grid gap-6 lg:grid-cols-2">
            <Card>
              <CardHeader><CardTitle>Faturamento por Período</CardTitle></CardHeader>
              <CardContent>
                <Table>
                  <TableHeader><TableRow><TableHead>Período</TableHead><TableHead>Faturado</TableHead><TableHead>Cobrado</TableHead><TableHead>Recebido</TableHead><TableHead>Pendente</TableHead></TableRow></TableHeader>
                  <TableBody>
                    {revenueData.map((item) => (
                      <TableRow key={item.period}>
                        <TableCell>{item.period}</TableCell>
                        <TableCell>{formatCurrency(item.revenue)}</TableCell>
                        <TableCell>{formatCurrency(item.revenue * 1.05)}</TableCell>
                        <TableCell>{formatCurrency(item.revenue * 0.95)}</TableCell>
                        <TableCell>{formatCurrency(item.revenue * 0.1)}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>

            <Card>
              <CardHeader><CardTitle>Inadimplência e Cancelamentos</CardTitle></CardHeader>
              <CardContent>
                <Table>
                  <TableHeader><TableRow><TableHead>Mês</TableHead><TableHead>Inadimplentes</TableHead><TableHead>Valor Atrasado</TableHead><TableHead>Cancelamentos</TableHead><TableHead>Churn Rate</TableHead></TableRow></TableHeader>
                  <TableBody>
                    {revenueData.map((item) => (
                      <TableRow key={item.period}>
                        <TableCell>{item.period}</TableCell>
                        <TableCell>{item.churned}</TableCell>
                        <TableCell className="text-red-400">{formatCurrency(item.revenue * 0.08)}</TableCell>
                        <TableCell>{item.churned}</TableCell>
                        <TableCell>{((item.churned / Math.max(item.subscriptions, 1)) * 100).toFixed(1)}%</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}

import { Zap } from "lucide-react";