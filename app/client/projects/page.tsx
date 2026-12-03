"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { cn, formatCurrency, formatDate } from "@/lib/utils";
import {
  CreditCard,
  Briefcase,
  Calendar,
  AlertTriangle,
  TicketCheck,
  ExternalLink,
  Shield,
  DollarSign,
} from "lucide-react";
import Link from "next/link";

const mockProjects = [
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
    description: "Sistema ERP completo para gestão financeira, estoque e vendas.",
    features: ["Financeiro completo", "Estoque", "Vendas/PDV", "Relatórios", "NF-e ilimitado"],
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
    description: "Aplicativo de delivery próprio para restaurantes.",
    features: ["App iOS/Android", "Painel admin", "Fidelidade", "Cupons", "Relatórios"],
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
    description: "Site institucional responsivo com CMS.",
    features: ["Design responsivo", "CMS", "SEO", "Blog", "WhatsApp"],
  },
];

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

export default function ClientProjectsPage() {
  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Meus Sistemas</h1>
          <p className="text-muted-foreground mt-1">Gerencie e acesse seus projetos contratados</p>
        </div>
      </div>

      <div className="grid gap-6">
        {mockProjects.map((project) => (
          <Card key={project.id} className="overflow-hidden">
            <CardHeader className="pb-2">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="text-xl font-bold">{project.name}</h2>
                    <Badge variant={statusColors[project.status] as any || "default"}>
                      {statusLabels[project.status] || project.status}
                    </Badge>
                    <Badge variant="outline">{project.type}</Badge>
                  </div>
                  <p className="text-sm text-muted-foreground mt-1">{project.commercialName}</p>
                </div>
                <div className="flex items-center gap-2">
                  {project.urlAccess && (
                    <Button variant="outline" size="sm" asChild>
                      <Link href={project.urlAccess} target="_blank" rel="noopener noreferrer">
                        <ExternalLink className="mr-2 h-4 w-4" />
                        Acessar Sistema
                      </Link>
                    </Button>
                  )}
                  {project.urlAdmin && (
                    <Button variant="ghost" size="sm" asChild>
                      <Link href={project.urlAdmin} target="_blank" rel="noopener noreferrer">
                        <Shield className="mr-2 h-4 w-4" />
                        Admin
                      </Link>
                    </Button>
                  )}
                  <Button variant="outline" size="sm" asChild>
                    <Link href={`/client/support/new?projectId=${project.id}`}>
                      <TicketCheck className="mr-2 h-4 w-4" />
                      Suporte
                    </Link>
                  </Button>
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <p className="text-muted-foreground">{project.description}</p>

              <div className="grid gap-4 sm:grid-cols-3">
                <div className="p-4 rounded-lg border">
                  <p className="text-sm text-muted-foreground">Plano Atual</p>
                  <p className="font-semibold">{project.plan.name}</p>
                  <p className="text-sm text-muted-foreground">{formatCurrency(Number(project.plan.price))}/mês</p>
                </div>
                <div className="p-4 rounded-lg border">
                  <p className="text-sm text-muted-foreground">Próximo Vencimento</p>
                  {project.dueDate ? (
                    <p className={cn("font-semibold", new Date(project.dueDate) < new Date() ? "text-red-400" : "text-yellow-400")}>
                      {formatDate(project.dueDate)}
                    </p>
                  ) : (
                    <p className="font-semibold text-green-400">Pagamento único</p>
                  )}
                </div>
                <div className="p-4 rounded-lg border">
                  <p className="text-sm text-muted-foreground">Status Financeiro</p>
                  <Badge variant={project.dueDate && new Date(project.dueDate) < new Date() ? "destructive" : "success"}>
                    {project.dueDate && new Date(project.dueDate) < new Date() ? "Em atraso" : "Em dia"}
                  </Badge>
                </div>
              </div>

              <div className="pt-4 border-t">
                <h3 className="font-medium mb-3">Funcionalidades Incluídas</h3>
                <div className="flex flex-wrap gap-2">
                  {project.features.map((feature, i) => (
                    <Badge key={i} variant="outline" className="text-xs">{feature}</Badge>
                  ))}
                </div>
              </div>

              <div className="flex flex-wrap gap-2 pt-4">
                <Button variant="outline" asChild>
                  <Link href={`/client/support/new?projectId=${project.id}`}>
                    <TicketCheck className="mr-2 h-4 w-4" />
                    Abrir Chamado
                  </Link>
                </Button>
                <Button variant="ghost" asChild>
                  <Link href={`/client/finance?projectId=${project.id}`}>
                    <DollarSign className="mr-2 h-4 w-4" />
                    Ver Financeiro
                  </Link>
                </Button>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}

import { TicketCheck } from "lucide-react";