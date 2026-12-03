"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { cn, formatCurrency, formatDate } from "@/lib/utils";
import {
  CreditCard,
  Briefcase,
  Calendar,
  AlertTriangle,
  TicketCheck,
  Bug,
  DollarSign,
  ExternalLink,
  TrendingUp,
  CheckCircle,
  Clock,
  AlertCircle,
} from "lucide-react";
import Link from "next/link";

interface ClientDashboardData {
  client: {
    name: string;
    email: string;
    company?: string;
  };
  projects: any[];
  subscriptions: any[];
  nextDue: any;
  overdueCount: number;
  openTickets: number;
  openBugs: number;
}

export default function ClientDashboardPage() {
  // In a real app, this would come from server-side fetching
  const mockData: ClientDashboardData = {
    client: {
      name: "João Silva",
      email: "joao@empresa.com.br",
      company: "Empresa Teste LTDA",
    },
    projects: [
      {
        id: "1",
        name: "ERP Empresa Teste",
        commercialName: "Sistema de Gestão - Empresa Teste",
        type: "SAAS",
        status: "ACTIVE",
        urlAccess: "https://empresa-teste.cnai.com.br",
        urlAdmin: "https://empresa-teste.cnai.com.br/admin",
        plan: { name: "Profissional", price: 199.90 },
        dueDate: "2026-12-15",
      },
      {
        id: "2",
        name: "App Delivery",
        commercialName: "Delivery Próprio - Empresa Teste",
        type: "MOBILE_APP",
        status: "ACTIVE",
        urlAccess: "https://delivery.empresa-teste.cnai.com.br",
        plan: { name: "Pro", price: 299.90 },
        dueDate: "2026-12-20",
      },
      {
        id: "3",
        name: "Site Institucional",
        commercialName: "Site Institucional - Empresa Teste",
        type: "WEBSITE",
        status: "ACTIVE",
        urlAccess: "https://empresa-teste.com.br",
        plan: { name: "Pagamento Único", price: 2990.00 },
        dueDate: null,
      },
    ],
    subscriptions: [
      { id: "1", plan: { name: "Profissional", price: 199.90 }, status: "ACTIVE", currentPeriodEnd: "2026-12-15", project: { name: "ERP Empresa Teste" } },
      { id: "2", plan: { name: "Pro", price: 299.90 }, status: "ACTIVE", currentPeriodEnd: "2026-12-20", project: { name: "App Delivery" } },
      { id: "3", plan: { name: "Pagamento Único", price: 2990.00 }, status: "ACTIVE", currentPeriodEnd: null, project: { name: "Site Institucional" } },
    ],
    nextDue: { project: "ERP Empresa Teste", date: "2026-12-15", amount: 199.90 },
    overdueCount: 0,
    openTickets: 1,
    openBugs: 0,
  };

  const statusColors: Record<string, string> = {
    ACTIVE: "success",
    SUSPENDED: "destructive",
    CANCELLED: "destructive",
    IN_DEVELOPMENT: "info",
    IN_TESTING: "warning",
  };

  const statusLabels: Record<string, string> = {
    ACTIVE: "Ativo",
    SUSPENDED: "Suspenso",
    CANCELLED: "Cancelado",
    IN_DEVELOPMENT: "Em desenvolvimento",
    IN_TESTING: "Em testes",
  };

  return (
    <div className="space-y-6">
      {/* Welcome Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">
            Olá, {mockData.client.name.split(" ")[0]}! 👋
          </h1>
          <p className="text-muted-foreground mt-1">
            {mockData.client.company || "Bem-vindo ao seu painel"}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Badge variant="success" className="text-xs">Conta Ativa</Badge>
        </div>
      </div>

      {/* Alerts */}
      {mockData.overdueCount > 0 && (
        <div className="p-4 rounded-lg border bg-yellow-50 border-yellow-200 flex items-center gap-3">
          <AlertTriangle className="h-5 w-5 text-yellow-400" />
          <div>
            <p className="font-medium text-yellow-800">Atenção: Pagamentos em atraso</p>
            <p className="text-sm text-yellow-700">Você tem {mockData.overdueCount} mensalidade(s) vencida(s). Regularize para evitar suspensão.</p>
          </div>
          <Button variant="outline" size="sm" className="ml-auto" asChild>
            <Link href="/client/finance">Ver Financeiro</Link>
          </Button>
        </div>
      )}

      {/* Quick Stats */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-5">
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Meus Sistemas</p>
                <p className="text-2xl font-bold">{mockData.projects.filter(p => p.status === "ACTIVE").length}</p>
              </div>
              <div className="p-3 rounded-xl bg-blue-400/10">
                <Briefcase className="h-6 w-6 text-blue-400" />
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Assinaturas Ativas</p>
                <p className="text-2xl font-bold">{mockData.subscriptions.filter(s => s.status === "ACTIVE").length}</p>
              </div>
              <div className="p-3 rounded-xl bg-purple-400/10">
                <CreditCard className="h-6 w-6 text-purple-400" />
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Próximo Vencimento</p>
                <p className="text-sm font-bold">{mockData.nextDue ? formatDate(mockData.nextDue.date) : "—"}</p>
              </div>
              <div className="p-3 rounded-xl bg-yellow-400/10">
                <Calendar className="h-6 w-6 text-yellow-400" />
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Chamados Abertos</p>
                <p className="text-2xl font-bold text-orange-400">{mockData.openTickets}</p>
              </div>
              <div className="p-3 rounded-xl bg-orange-400/10">
                <TicketCheck className="h-6 w-6 text-orange-400" />
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Bugs Abertos</p>
                <p className="text-2xl font-bold text-red-400">{mockData.openBugs}</p>
              </div>
              <div className="p-3 rounded-xl bg-red-400/10">
                <Bug className="h-6 w-6 text-red-400" />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Main Content */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* My Systems */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="flex items-center gap-2">
              <Briefcase className="h-5 w-5" />
              Meus Sistemas
            </CardTitle>
            <Button variant="outline" size="sm" asChild>
              <Link href="/client/projects">Ver todos</Link>
            </Button>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {mockData.projects.map((project) => (
                <div key={project.id} className="p-4 rounded-lg border hover:bg-muted/50 transition-colors">
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <h3 className="font-semibold">{project.name}</h3>
                        <Badge variant={statusColors[project.status] as any || "default"}>
                          {statusLabels[project.status] || project.status}
                        </Badge>
                        <Badge variant="outline">{project.type}</Badge>
                      </div>
                      <p className="text-sm text-muted-foreground mt-1">{project.commercialName}</p>
                      <div className="flex items-center gap-4 mt-2 text-sm">
                        <span className="text-muted-foreground">Plano: <span className="font-medium">{project.plan.name}</span></span>
                        <span className="text-muted-foreground">{formatCurrency(Number(project.plan.price))}</span>
                        {project.dueDate && (
                          <span className={cn("font-medium", new Date(project.dueDate) < new Date() ? "text-red-400" : "text-yellow-400")}>
                            Vence: {formatDate(project.dueDate)}
                          </span>
                        )}
                      </div>
                    </div>
                    <div className="flex items-center gap-2 flex-shrink-0">
                      {project.urlAccess && (
                        <Button variant="outline" size="sm" asChild>
                          <Link href={project.urlAccess} target="_blank" rel="noopener noreferrer">
                            <ExternalLink className="mr-2 h-4 w-4" />
                            Acessar
                          </Link>
                        </Button>
                      )}
                      {project.urlAdmin && (
                        <Button variant="ghost" size="sm" asChild>
                          <Link href={project.urlAdmin} target="_blank" rel="noopener noreferrer">
                            <Shield className="h-4 w-4" />
                            Admin
                          </Link>
                        </Button>
                      )}
                      <Button variant="ghost" size="sm" asChild>
                        <Link href={`/client/support/new?projectId=${project.id}`}>
                          <TicketCheck className="h-4 w-4" />
                          Suporte
                        </Link>
                      </Button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Subscriptions & Finance */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="flex items-center gap-2">
              <CreditCard className="h-5 w-5" />
              Minhas Assinaturas
            </CardTitle>
            <Button variant="outline" size="sm" asChild>
              <Link href="/client/subscriptions">Ver todas</Link>
            </Button>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {mockData.subscriptions.map((sub) => (
                <div key={sub.id} className="p-4 rounded-lg border">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-4">
                      <div className="p-3 rounded-lg bg-primary/10">
                        <CreditCard className="h-5 w-5 text-primary" />
                      </div>
                      <div>
                        <p className="font-semibold">{sub.project.name}</p>
                        <p className="text-sm text-muted-foreground">{sub.plan.name}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-4">
                      <div className="text-right">
                        <p className="font-bold">{formatCurrency(Number(sub.plan.price))}</p>
                        <p className="text-xs text-muted-foreground">/mês</p>
                      </div>
                      <Badge variant={statusColors[sub.status] as any || "default"}>
                        {statusLabels[sub.status] || sub.status}
                      </Badge>
                      {sub.currentPeriodEnd && (
                        <span className={cn("text-sm font-medium", new Date(sub.currentPeriodEnd) < new Date() ? "text-red-400" : "text-yellow-400")}>
                          {formatDate(sub.currentPeriodEnd)}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
            <div className="mt-4 pt-4 border-t">
              <Button variant="outline" asChild className="w-full">
                <Link href="/client/finance">
                  <DollarSign className="mr-2 h-4 w-4" />
                  Ver Financeiro Completo
                </Link>
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Quick Actions & Recent Activity */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Quick Actions */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Zap className="h-5 w-5" />
              Ações Rápidas
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid gap-4 sm:grid-cols-2">
              <Button variant="outline" className="h-auto py-4 flex flex-col items-center gap-2" asChild>
                <Link href="/client/support/new">
                  <TicketCheck className="h-8 w-8" />
                  <span>Novo Chamado</span>
                  <span className="text-xs text-muted-foreground">Reportar problema ou solicitar</span>
                </Link>
              </Button>
              <Button variant="outline" className="h-auto py-4 flex flex-col items-center gap-2" asChild>
                <Link href="/client/finance">
                  <DollarSign className="h-8 w-8" />
                  <span>Ver Pagamentos</span>
                  <span className="text-xs text-muted-foreground">Histórico e faturas</span>
                </Link>
              </Button>
              <Button variant="outline" className="h-auto py-4 flex flex-col items-center gap-2" asChild>
                <Link href="/client/projects">
                  <Briefcase className="h-8 w-8" />
                  <span>Meus Sistemas</span>
                  <span className="text-xs text-muted-foreground">Acessar e gerenciar</span>
                </Link>
              </Button>
              <Button variant="outline" className="h-auto py-4 flex flex-col items-center gap-2" asChild>
                <Link href="/client/settings">
                  <Shield className="h-8 w-8" />
                  <span>Configurações</span>
                  <span className="text-xs text-muted-foreground">Perfil e preferências</span>
                </Link>
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Recent Activity */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Clock className="h-5 w-5" />
              Atividade Recente
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <ActivityItem
                icon={CheckCircle}
                color="text-green-400"
                title="Pagamento confirmado"
                description="PIX de R$ 199,90 - Plano Profissional (ERP)"
                time="há 2 dias"
              />
              <ActivityItem
                icon={AlertCircle}
                color="text-yellow-400"
                title="Vencimento próximo"
                description="Plano Pro (App Delivery) vence em 5 dias"
                time="há 1 dia"
              />
              <ActivityItem
                icon={TicketCheck}
                color="text-orange-400"
                title="Chamado atualizado"
                description="Seu chamado foi movido para 'Em Desenvolvimento'"
                time="há 3 horas"
              />
              <ActivityItem
                icon={ExternalLink}
                color="text-blue-400"
                title="Novo acesso liberado"
                description="Site Institucional publicado em empresa-teste.com.br"
                time="há 5 dias"
              />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Next Due Highlight */}
      {mockData.nextDue && (
        <Card className="border-primary">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-4">
                <div className="p-3 rounded-xl bg-primary/10">
                  <Calendar className="h-6 w-6 text-primary" />
                </div>
                <div>
                  <p className="font-semibold">Próximo Vencimento</p>
                  <p className="text-sm text-muted-foreground">
                    {mockData.nextDue.project} • {formatCurrency(mockData.nextDue.amount)}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <Badge variant="default" className="text-lg px-4 py-2">
                  {formatDate(mockData.nextDue.date)}
                </Badge>
                <Button variant="outline" asChild>
                  <Link href="/client/finance">Pagar Agora</Link>
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}

function ActivityItem({ icon: Icon, color, title, description, time }: { icon: React.ComponentType<{ className?: string }>; color: string; title: string; description: string; time: string }) {
  return (
    <div className="flex items-start gap-4 p-3 rounded-lg border hover:bg-muted/50 transition-colors">
      <div className={cn("p-2 rounded-lg", color.replace("text-", "bg-").replace("400", "100"))}>
        <Icon className={cn("h-5 w-5", color)} />
      </div>
      <div className="flex-1 min-w-0">
        <p className="font-medium">{title}</p>
        <p className="text-sm text-muted-foreground mt-0.5">{description}</p>
      </div>
      <div className="flex items-center gap-2 text-sm text-muted-foreground whitespace-nowrap">
        <span>{time}</span>
      </div>
    </div>
  );
}