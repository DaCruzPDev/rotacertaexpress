"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { cn, formatCurrency, formatDate } from "@/lib/utils";
import {
  Users,
  Briefcase,
  CreditCard,
  DollarSign,
  TrendingUp,
  TrendingDown,
  AlertTriangle,
  Clock,
  ShoppingCart,
  ArrowUpRight,
  ArrowDownRight,
} from "lucide-react";

const stats = [
  {
    name: "Total de Clientes",
    value: "247",
    change: "+12%",
    icon: Users,
    color: "text-blue-400",
    bgColor: "bg-blue-400/10",
  },
  {
    name: "Projetos Ativos",
    value: "89",
    change: "+5",
    icon: Briefcase,
    color: "text-green-400",
    bgColor: "bg-green-400/10",
  },
  {
    name: "Assinaturas Ativas",
    value: "156",
    change: "+8%",
    icon: CreditCard,
    color: "text-purple-400",
    bgColor: "bg-purple-400/10",
  },
  {
    name: "MRR (Mensal)",
    value: formatCurrency(45670),
    change: "+15.2%",
    icon: DollarSign,
    color: "text-emerald-400",
    bgColor: "bg-emerald-400/10",
  },
  {
    name: "Próximos Vencimentos (7d)",
    value: "23",
    change: "Atenção",
    icon: Clock,
    color: "text-yellow-400",
    bgColor: "bg-yellow-400/10",
  },
  {
    name: "Inadimplentes",
    value: "7",
    change: "Crítico",
    icon: AlertTriangle,
    color: "text-red-400",
    bgColor: "bg-red-400/10",
  },
];

const recentActivity = [
  { type: "new_client", title: "Novo cliente cadastrado", detail: "Empresa TechCorp LTDA", time: "há 15 min", icon: Users, color: "text-blue-400" },
  { type: "new_purchase", title: "Nova compra realizada", detail: "Sistema ERP - Plano Premium (R$ 299,00)", time: "há 32 min", icon: ShoppingCart, color: "text-green-400" },
  { type: "payment_confirmed", title: "Pagamento confirmado", detail: "PIX de R$ 199,00 - Maria Santos", time: "há 1 hora", icon: CreditCard, color: "text-emerald-400" },
  { type: "subscription_due", title: "Vencimento próximo", detail: "Sistema CRM - Plano Básico vence em 3 dias", time: "há 2 horas", icon: Clock, color: "text-yellow-400" },
  { type: "system_suspended", title: "Sistema suspenso", detail: "App Mobile - Inadimplência 15 dias", time: "há 4 horas", icon: AlertTriangle, color: "text-red-400" },
  { type: "new_ticket", title: "Novo chamado de suporte", detail: "Bug no módulo de relatórios - Prioridade Alta", time: "há 5 horas", icon: AlertTriangle, color: "text-orange-400" },
  { type: "bug_reported", title: "Bug crítico reportado", detail: "Falha no login SSO - Cliente Enterprise", time: "há 6 horas", icon: AlertTriangle, color: "text-red-400" },
  { type: "ticket_completed", title: "Solicitação concluída", detail: "Alteração de layout - Cliente StartupXYZ", time: "há 8 horas", icon: ArrowUpRight, color: "text-green-400" },
];

export default function DashboardPage() {
  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Dashboard</h1>
          <p className="text-muted-foreground mt-1">Visão geral da CN AI Developers</p>
        </div>
        <div className="flex items-center gap-2">
          <Badge variant="success" className="text-xs">Sistema Online</Badge>
          <Badge variant="info" className="text-xs">v1.0.0-beta</Badge>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
        {stats.map((stat) => {
          const Icon = stat.icon;
          return (
            <Card key={stat.name} className="relative overflow-hidden">
              <CardContent className="p-6">
                <div className="flex items-start justify-between">
                  <div>
                    <p className="text-sm font-medium text-muted-foreground">{stat.name}</p>
                    <p className="text-2xl font-bold mt-1">{stat.value}</p>
                    <div className="flex items-center gap-1 mt-2">
                      <span className={cn("text-sm font-medium", stat.change.startsWith("+") || stat.change.includes("%") ? "text-green-400" : "text-red-400")}>
                        {stat.change}
                      </span>
                      <span className="text-xs text-muted-foreground">vs mês anterior</span>
                    </div>
                  </div>
                  <div className={cn("p-3 rounded-xl", stat.bgColor)}>
                    <Icon className={cn("h-6 w-6", stat.color)} />
                  </div>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Charts & Activity */}
      <div className="grid gap-4 lg:grid-cols-2">
        {/* Revenue Chart Placeholder */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center justify-between">
              Faturamento Mensal
              <Badge variant="secondary">Últimos 12 meses</Badge>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-64 flex items-end justify-around gap-1 px-2">
              {[35, 42, 38, 55, 48, 62, 58, 71, 65, 78, 82, 89].map((value, index) => (
                <div key={index} className="flex-1 flex flex-col items-center justify-end min-w-0">
                  <div
                    className="w-full bg-primary rounded-t transition-all hover:bg-primary/80"
                    style={{ height: `${value}%` }}
                  />
                  <span className="text-xs text-muted-foreground mt-1">
                    {["Jan", "Fev", "Mar", "Abr", "Mai", "Jun", "Jul", "Ago", "Set", "Out", "Nov", "Dez"][index]}
                  </span>
                </div>
              ))}
            </div>
            <div className="flex items-center justify-between mt-4 text-sm">
              <span className="text-green-400 font-medium">
                <TrendingUp className="inline h-3 w-3 mr-1" /> +24.5%
              </span>
              <span className="text-muted-foreground">R$ 567.890 total</span>
            </div>
          </CardContent>
        </Card>

        {/* Subscriptions Chart */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center justify-between">
              Assinaturas: Ativas vs Canceladas
              <Badge variant="secondary">Este ano</Badge>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-64 flex items-end justify-around gap-2 px-2">
              {[
                { active: 120, cancelled: 15 },
                { active: 135, cancelled: 12 },
                { active: 142, cancelled: 18 },
                { active: 156, cancelled: 10 },
                { active: 168, cancelled: 8 },
                { active: 175, cancelled: 14 },
              ].map((data, index) => (
                <div key={index} className="flex-1 flex flex-col items-center justify-end gap-1 min-w-0">
                  <div className="w-full flex gap-1 justify-center">
                    <div
                      className="bg-green-500 rounded-t transition-all hover:bg-green-400"
                      style={{ width: "50%", height: `${(data.active / 180) * 100}%` }}
                    />
                    <div
                      className="bg-red-500 rounded-t transition-all hover:bg-red-400"
                      style={{ width: "50%", height: `${(data.cancelled / 30) * 100}%` }}
                    />
                  </div>
                  <span className="text-xs text-muted-foreground">
                    {["Jan", "Fev", "Mar", "Abr", "Mai", "Jun"][index]}
                  </span>
                </div>
              ))}
            </div>
            <div className="flex items-center justify-between mt-4 text-sm">
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 rounded bg-green-500" />
                <span>Ativas: 175</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 rounded bg-red-500" />
                <span>Canceladas: 14</span>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Recent Activity */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center justify-between">
            Atividade Recente
            <Badge variant="secondary">Últimas 24h</Badge>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {recentActivity.map((activity, index) => {
              const Icon = activity.icon;
              return (
                <div
                  key={index}
                  className={cn(
                    "flex items-start gap-4 p-4 rounded-lg border transition-colors hover:bg-muted/50",
                    index === 0 && "bg-primary/5 border-primary/20"
                  )}
                >
                  <div className={cn("p-2 rounded-lg", activity.color.replace("text-", "bg-").replace("400", "100"))}>
                    <Icon className={cn("h-5 w-5", activity.color)} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-medium">{activity.title}</p>
                    <p className="text-sm text-muted-foreground mt-0.5">{activity.detail}</p>
                  </div>
                  <div className="flex items-center gap-2 text-sm text-muted-foreground whitespace-nowrap">
                    <span>{activity.time}</span>
                    {index === 0 && <Badge variant="default" className="text-xs">Novo</Badge>}
                  </div>
                </div>
              );
            })}
          </div>
          <div className="mt-4 text-center">
            <button className="text-primary hover:underline text-sm font-medium">Ver toda a atividade</button>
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
            <a href="/dashboard/clients/new" className="flex flex-col items-center gap-2 p-4 rounded-lg border hover:bg-muted/50 transition-colors">
              <Users className="h-8 w-8 text-primary" />
              <span className="font-medium">Novo Cliente</span>
              <span className="text-xs text-muted-foreground">Cadastrar cliente</span>
            </a>
            <a href="/dashboard/projects/new" className="flex flex-col items-center gap-2 p-4 rounded-lg border hover:bg-muted/50 transition-colors">
              <Briefcase className="h-8 w-8 text-green-400" />
              <span className="font-medium">Novo Projeto</span>
              <span className="text-xs text-muted-foreground">Registrar projeto</span>
            </a>
            <a href="/dashboard/products/new" className="flex flex-col items-center gap-2 p-4 rounded-lg border hover:bg-muted/50 transition-colors">
              <ShoppingCart className="h-8 w-8 text-purple-400" />
              <span className="font-medium">Novo Produto</span>
              <span className="text-xs text-muted-foreground">Publicar na loja</span>
            </a>
            <a href="/dashboard/support/new" className="flex flex-col items-center gap-2 p-4 rounded-lg border hover:bg-muted/50 transition-colors">
              <AlertTriangle className="h-8 w-8 text-orange-400" />
              <span className="font-medium">Novo Chamado</span>
              <span className="text-xs text-muted-foreground">Criar solicitação</span>
            </a>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}