"use client";

import { useState, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { cn, formatCurrency, formatDate, formatDateTime, getStatusColor } from "@/lib/utils";
import {
  Edit,
  Trash2,
  Plus,
  ExternalLink,
  CreditCard,
  Briefcase,
  TicketCheck,
  Bug,
  DollarSign,
  Loader2,
  AlertTriangle,
  CheckCircle,
  XCircle,
  Clock,
  Mail,
  Phone,
  MapPin,
  Building,
  User,
  Shield,
  History,
  Globe,
  Server,
  Key,
  Wrench,
  Zap,
} from "lucide-react";
import { DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuLabel } from "@/components/ui/dropdown-menu";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectTrigger, SelectContent, SelectItem } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";

interface Project {
  id: string;
  name: string;
  commercialName?: string;
  description?: string;
  category: string;
  type: string;
  logoUrl?: string;
  urlAccess?: string;
  urlAdmin?: string;
  adminId?: string;
  planId?: string;
  marketingDate?: string;
  status: string;
  deploymentFee: number;
  monthlyFee: number;
  dueDate?: string;
  internalNotes?: string;
  technicalDocs?: string;
  hostingEnv?: string;
  integrationStatus: string;
  automationStatus?: string;
  createdAt: string;
  updatedAt: string;
  client: {
    id: string;
    name: string;
    email: string;
    company?: string;
    phone?: string;
  };
  admin?: {
    id: string;
    name: string;
    email: string;
  };
  plan?: {
    id: string;
    name: string;
    price: number;
    period: string;
    userLimit?: number;
    features?: string[];
  };
  integration?: {
    apiUrl?: string;
    adminUrl?: string;
    integrationKey?: string;
    projectIdentifier?: string;
    authMethod?: string;
    status: string;
    lastSyncAt?: string;
    integrationVersion?: string;
  };
  _count: {
    subscriptions: number;
    tickets: number;
    bugReports: number;
  };
  subscriptions?: any[];
  tickets?: any[];
  bugReports?: any[];
}

export default function ProjectDetailPage() {
  const params = useParams();
  const router = useRouter();
  const projectId = params.id as string;

  const [project, setProject] = useState<Project | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState("overview");
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [formData, setFormData] = useState({
    name: "",
    commercialName: "",
    description: "",
    category: "SAAS_PLATFORM",
    type: "SAAS",
    logoUrl: "",
    urlAccess: "",
    urlAdmin: "",
    adminId: "",
    planId: "",
    deploymentFee: 0,
    monthlyFee: 0,
    dueDate: "",
    internalNotes: "",
    technicalDocs: "",
    hostingEnv: "",
    status: "IN_DEVELOPMENT",
  });

  useEffect(() => {
    fetchProject();
  }, [projectId]);

  const fetchProject = async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/projects/${projectId}`);
      if (res.ok) {
        const data = await res.json();
        setProject(data);
        setFormData({
          name: data.name,
          commercialName: data.commercialName || "",
          description: data.description || "",
          category: data.category,
          type: data.type,
          logoUrl: data.logoUrl || "",
          urlAccess: data.urlAccess || "",
          urlAdmin: data.urlAdmin || "",
          adminId: data.adminId?.toString() || "",
          planId: data.planId?.toString() || "",
          deploymentFee: Number(data.deploymentFee),
          monthlyFee: Number(data.monthlyFee),
          dueDate: data.dueDate ? new Date(data.dueDate).toISOString().slice(0, 16) : "",
          internalNotes: data.internalNotes || "",
          technicalDocs: data.technicalDocs || "",
          hostingEnv: data.hostingEnv || "",
          status: data.status,
        });
      }
    } catch (error) {
      console.error("Error fetching project:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await fetch(`/api/projects/${projectId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData),
      });
      if (res.ok) {
        setEditDialogOpen(false);
        fetchProject();
      }
    } catch (error) {
      alert("Erro ao atualizar projeto");
    }
  };

  const handleDelete = async () => {
    try {
      const res = await fetch(`/api/projects/${projectId}`, { method: "DELETE" });
      if (res.ok) {
        router.push("/dashboard/projects");
      }
    } catch (error) {
      alert("Erro ao excluir projeto");
    }
  };

  const handleStatusChange = async (newStatus: string) => {
    try {
      const res = await fetch(`/api/projects/${projectId}/status`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: newStatus }),
      });
      if (res.ok) {
        fetchProject();
      }
    } catch (error) {
      alert("Erro ao alterar status");
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!project) {
    return (
      <div className="text-center py-12">
        <h2 className="text-xl font-semibold">Projeto não encontrado</h2>
        <Button onClick={() => router.push("/dashboard/projects")} variant="outline" className="mt-4">
          Voltar
        </Button>
      </div>
    );
  }

  const statusColors: Record<string, string> = {
    IN_DEVELOPMENT: "info",
    IN_TESTING: "warning",
    AVAILABLE_FOR_SALE: "success",
    SOLD: "success",
    ACTIVE: "success",
    IN_MAINTENANCE: "warning",
    SUSPENDED: "destructive",
    CANCELLED: "destructive",
    ARCHIVED: "secondary",
  };

  const statusLabels: Record<string, string> = {
    IN_DEVELOPMENT: "Em desenvolvimento",
    IN_TESTING: "Em testes",
    AVAILABLE_FOR_SALE: "Disponível p/ venda",
    SOLD: "Vendido",
    ACTIVE: "Ativo",
    IN_MAINTENANCE: "Em manutenção",
    SUSPENDED: "Suspenso",
    CANCELLED: "Cancelado",
    ARCHIVED: "Arquivado",
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-center gap-4">
          <Button variant="outline" onClick={() => router.back()}>
            <ExternalLink className="mr-2 h-4 w-4" />
            Voltar
          </Button>
          <div>
            <h1 className="text-3xl font-bold tracking-tight">{project.name}</h1>
            <p className="text-muted-foreground">{project.commercialName || project.type}</p>
          </div>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <Badge variant={statusColors[project.status] as any || "default"}>
            {statusLabels[project.status] || project.status}
          </Badge>
          <Select value={project.status} onValueChange={handleStatusChange}>
            <SelectTrigger className="w-[200px]">
              <SelectContent>
                <SelectItem value="IN_DEVELOPMENT">Em desenvolvimento</SelectItem>
                <SelectItem value="IN_TESTING">Em testes</SelectItem>
                <SelectItem value="AVAILABLE_FOR_SALE">Disponível p/ venda</SelectItem>
                <SelectItem value="SOLD">Vendido</SelectItem>
                <SelectItem value="ACTIVE">Ativo</SelectItem>
                <SelectItem value="IN_MAINTENANCE">Em manutenção</SelectItem>
                <SelectItem value="SUSPENDED">Suspenso</SelectItem>
                <SelectItem value="CANCELLED">Cancelado</SelectItem>
                <SelectItem value="ARCHIVED">Arquivado</SelectItem>
              </SelectContent>
            </SelectTrigger>
          </Select>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline">
                <MoreHorizontal className="mr-2 h-4 w-4" />
                Ações
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuLabel>Gerenciar</DropdownMenuLabel>
              <DropdownMenuItem onClick={() => setEditDialogOpen(true)}>
                <Edit className="mr-2 h-4 w-4" />
                Editar
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => router.push(`/dashboard/finance?projectId=${project.id}`)}>
                <CreditCard className="mr-2 h-4 w-4" />
                Financeiro
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => router.push(`/dashboard/support/new?projectId=${project.id}`)}>
                <TicketCheck className="mr-2 h-4 w-4" />
                Novo chamado
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={() => setDeleteDialogOpen(true)} className="text-destructive">
                <Trash2 className="mr-2 h-4 w-4" />
                Excluir
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>

      {/* Quick Stats */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-5">
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Mensalidade</p>
                <p className="text-2xl font-bold">{formatCurrency(project.monthlyFee)}</p>
              </div>
              <div className="p-3 rounded-xl bg-green-400/10">
                <DollarSign className="h-6 w-6 text-green-400" />
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Implantação</p>
                <p className="text-2xl font-bold">{formatCurrency(project.deploymentFee)}</p>
              </div>
              <div className="p-3 rounded-xl bg-blue-400/10">
                <Zap className="h-6 w-6 text-blue-400" />
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Próximo Vencimento</p>
                <p className="text-sm font-bold">{project.dueDate ? formatDate(project.dueDate) : "—"}</p>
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
                <p className="text-sm font-medium text-muted-foreground">Chamados</p>
                <p className="text-2xl font-bold">{project._count.tickets}</p>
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
                <p className="text-sm font-medium text-muted-foreground">Bugs</p>
                <p className="text-2xl font-bold">{project._count.bugReports}</p>
              </div>
              <div className="p-3 rounded-xl bg-red-400/10">
                <Bug className="h-6 w-6 text-red-400" />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-4">
        <TabsList className="grid w-full grid-cols-6">
          <TabsTrigger value="overview">Visão Geral</TabsTrigger>
          <TabsTrigger value="integration">Integração</TabsTrigger>
          <TabsTrigger value="financial">Financeiro</TabsTrigger>
          <TabsTrigger value="tickets">Chamados</TabsTrigger>
          <TabsTrigger value="bugs">Bugs</TabsTrigger>
          <TabsTrigger value="history">Histórico</TabsTrigger>
        </TabsList>

        {/* Overview Tab */}
        <TabsContent value="overview" className="space-y-6">
          <div className="grid gap-6 lg:grid-cols-2">
            {/* Info Básica */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Briefcase className="h-5 w-5" />
                  Informações do Projeto
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid gap-2 sm:grid-cols-2">
                  <div>
                    <Label className="text-xs text-muted-foreground">Nome</Label>
                    <p className="font-medium">{project.name}</p>
                  </div>
                  <div>
                    <Label className="text-xs text-muted-foreground">Nome Comercial</Label>
                    <p className="font-medium">{project.commercialName || "—"}</p>
                  </div>
                  <div>
                    <Label className="text-xs text-muted-foreground">Tipo</Label>
                    <Badge variant="outline">{project.type}</Badge>
                  </div>
                  <div>
                    <Label className="text-xs text-muted-foreground">Categoria</Label>
                    <Badge variant="outline">{project.category}</Badge>
                  </div>
                  <div>
                    <Label className="text-xs text-muted-foreground">Status</Label>
                    <Badge variant={statusColors[project.status] as any}>{statusLabels[project.status]}</Badge>
                  </div>
                  <div>
                    <Label className="text-xs text-muted-foreground">Data Criação</Label>
                    <p className="font-medium">{formatDate(project.createdAt)}</p>
                  </div>
                  <div>
                    <Label className="text-xs text-muted-foreground">Data Comercialização</Label>
                    <p className="font-medium">{project.marketingDate ? formatDate(project.marketingDate) : "—"}</p>
                  </div>
                </div>
                {project.description && (
                  <div className="pt-4 border-t">
                    <Label className="text-xs text-muted-foreground">Descrição</Label>
                    <p className="mt-1 text-sm">{project.description}</p>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Cliente & Admin */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Users className="h-5 w-5" />
                  Cliente e Responsável
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="p-4 rounded-lg border">
                  <p className="font-medium">{project.client.name}</p>
                  <p className="text-sm text-muted-foreground">{project.client.email}</p>
                  {project.client.company && <p className="text-sm text-muted-foreground">{project.client.company}</p>}
                  {project.client.phone && <p className="text-sm text-muted-foreground">{project.client.phone}</p>}
                  <Button variant="outline" size="sm" className="mt-2" onClick={() => router.push(`/dashboard/clients/${project.client.id}`)}>
                    <ExternalLink className="mr-2 h-3 w-3" />
                    Ver cliente
                  </Button>
                </div>
                {project.admin && (
                  <div className="p-4 rounded-lg border bg-muted/50">
                    <Label className="text-xs text-muted-foreground">Administrador Responsável</Label>
                    <p className="font-medium">{project.admin.name}</p>
                    <p className="text-sm text-muted-foreground">{project.admin.email}</p>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* URLs & Acesso */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Globe className="h-5 w-5" />
                  URLs de Acesso
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {project.urlAccess && (
                  <div className="flex items-center justify-between p-3 rounded-lg border">
                    <div className="flex items-center gap-3">
                      <Server className="h-5 w-5 text-primary" />
                      <div>
                        <p className="text-sm font-medium">URL de Acesso</p>
                        <p className="text-xs text-muted-foreground truncate max-w-xs">{project.urlAccess}</p>
                      </div>
                    </div>
                    <Button variant="outline" size="sm" asChild>
                      <a href={project.urlAccess} target="_blank" rel="noopener noreferrer">
                        <ExternalLink className="h-3 w-3" />
                        Abrir
                      </a>
                    </Button>
                  </div>
                )}
                {project.urlAdmin && (
                  <div className="flex items-center justify-between p-3 rounded-lg border">
                    <div className="flex items-center gap-3">
                      <Key className="h-5 w-5 text-purple-400" />
                      <div>
                        <p className="text-sm font-medium">URL Administrativa</p>
                        <p className="text-xs text-muted-foreground truncate max-w-xs">{project.urlAdmin}</p>
                      </div>
                    </div>
                    <Button variant="outline" size="sm" asChild>
                      <a href={project.urlAdmin} target="_blank" rel="noopener noreferrer">
                        <ExternalLink className="h-3 w-3" />
                        Abrir
                      </a>
                    </Button>
                  </div>
                )}
                {!project.urlAccess && !project.urlAdmin && (
                  <p className="text-muted-foreground text-sm text-center py-4">Nenhuma URL cadastrada</p>
                )}
              </CardContent>
            </Card>

            {/* Plano */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <CreditCard className="h-5 w-5" />
                  Plano Contratado
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {project.plan ? (
                  <div className="space-y-3">
                    <div className="flex items-center justify-between p-3 rounded-lg border">
                      <div>
                        <p className="font-medium">{project.plan.name}</p>
                        <p className="text-sm text-muted-foreground">{project.plan.period} • {project.plan.userLimit ? `${project.plan.userLimit} usuários` : "Usuários ilimitados"}</p>
                      </div>
                      <div className="text-right">
                        <p className="font-bold">{formatCurrency(Number(project.plan.price))}</p>
                        <p className="text-xs text-muted-foreground">/mês</p>
                      </div>
                    </div>
                    {project.plan.features && project.plan.features.length > 0 && (
                      <div>
                        <Label className="text-xs text-muted-foreground">Recursos Incluídos</Label>
                        <div className="flex flex-wrap gap-2 mt-1">
                          {project.plan.features.map((feature: string, i: number) => (
                            <Badge key={i} variant="outline" className="text-xs">{feature}</Badge>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                ) : (
                  <p className="text-muted-foreground text-center py-4">Nenhum plano vinculado</p>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Notas e Documentação */}
          <div className="grid gap-6 lg:grid-cols-2">
            {project.internalNotes && (
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <History className="h-5 w-5" />
                    Observações Internas
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-sm">{project.internalNotes}</p>
                </CardContent>
              </Card>
            )}
            {project.technicalDocs && (
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <FileText className="h-5 w-5" />
                    Documentação Técnica
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-sm">{project.technicalDocs}</p>
                </CardContent>
              </Card>
            )}
          </div>
        </TabsContent>

        {/* Integration Tab */}
        <TabsContent value="integration" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center justify-between">
                <span className="flex items-center gap-2">
                  <Wrench className="h-5 w-5" />
                  Configuração de Integração
                </span>
                <Badge variant={project.integration?.status === "CONNECTED" ? "success" : "default"}>
                  {project.integration?.status || "PENDING"}
                </Badge>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {project.integration ? (
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="grid gap-2">
                    <Label>URL da API</Label>
                    <Input value={project.integration.apiUrl || ""} disabled />
                  </div>
                  <div className="grid gap-2">
                    <Label>URL Administrativa</Label>
                    <Input value={project.integration.adminUrl || ""} disabled />
                  </div>
                  <div className="grid gap-2">
                    <Label>Chave de Integração</Label>
                    <Input value={project.integration.integrationKey || ""} disabled type="password" />
                  </div>
                  <div className="grid gap-2">
                    <Label>Identificador do Projeto</Label>
                    <Input value={project.integration.projectIdentifier || ""} disabled />
                  </div>
                  <div className="grid gap-2">
                    <Label>Método de Autenticação</Label>
                    <Input value={project.integration.authMethod || ""} disabled />
                  </div>
                  <div className="grid gap-2">
                    <Label>Versão da Integração</Label>
                    <Input value={project.integration.integrationVersion || ""} disabled />
                  </div>
                  <div className="grid gap-2">
                    <Label>Última Sincronização</Label>
                    <Input value={project.integration.lastSyncAt ? formatDateTime(project.integration.lastSyncAt) : "Nunca"} disabled />
                  </div>
                </div>
              ) : (
                <div className="text-center py-12">
                  <Wrench className="mx-auto h-12 w-12 text-muted-foreground/50 mb-4" />
                  <p className="text-muted-foreground">Nenhuma integração configurada</p>
                  <Button className="mt-4" onClick={() => setEditDialogOpen(true)}>
                    <Plus className="mr-2 h-4 w-4" />
                    Configurar Integração
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Provisioning Actions */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Zap className="h-5 w-5" />
                Ações de Provisionamento
              </CardTitle>
            </CardHeader>
            <CardContent className="grid gap-4 sm:grid-cols-3">
              <Button variant="outline" className="h-auto py-4 flex flex-col items-center gap-2" disabled={!project.integration}>
                <Server className="h-6 w-6" />
                <span>Provisionar</span>
              </Button>
              <Button variant="outline" className="h-auto py-4 flex flex-col items-center gap-2" disabled={!project.integration}>
                <CheckCircle className="h-6 w-6" />
                <span>Ativar</span>
              </Button>
              <Button variant="outline" className="h-auto py-4 flex flex-col items-center gap-2" disabled={!project.integration}>
                <XCircle className="h-6 w-6" />
                <span>Suspender</span>
              </Button>
              <Button variant="outline" className="h-auto py-4 flex flex-col items-center gap-2" disabled={!project.integration}>
                <RotateCcw className="h-6 w-6" />
                <span>Reativar</span>
              </Button>
              <Button variant="outline" className="h-auto py-4 flex flex-col items-center gap-2" disabled={!project.integration}>
                <CreditCard className="h-6 w-6" />
                <span>Atualizar Plano</span>
              </Button>
              <Button variant="destructive" className="h-auto py-4 flex flex-col items-center gap-2" disabled={!project.integration}>
                <Trash2 className="h-6 w-6" />
                <span>Revogar</span>
              </Button>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Financial Tab */}
        <TabsContent value="financial" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Resumo Financeiro</CardTitle>
            </CardHeader>
            <CardContent className="grid gap-4 md:grid-cols-3">
              <div className="p-4 rounded-lg border">
                <p className="text-sm text-muted-foreground">Mensalidade</p>
                <p className="text-2xl font-bold">{formatCurrency(project.monthlyFee)}</p>
              </div>
              <div className="p-4 rounded-lg border">
                <p className="text-sm text-muted-foreground">Taxa de Implantação</p>
                <p className="text-2xl font-bold">{formatCurrency(project.deploymentFee)}</p>
              </div>
              <div className="p-4 rounded-lg border">
                <p className="text-sm text-muted-foreground">Próximo Vencimento</p>
                <p className="text-xl font-bold">{project.dueDate ? formatDate(project.dueDate) : "—"}</p>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Assinaturas ({project._count.subscriptions})</CardTitle>
            </CardHeader>
            <CardContent>
              {project.subscriptions && project.subscriptions.length > 0 ? (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Status</TableHead>
                      <TableHead>Plano</TableHead>
                      <TableHead>Início</TableHead>
                      <TableHead>Fim</TableHead>
                      <TableHead>Ciclo</TableHead>
                      <TableHead>Ações</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {project.subscriptions.map((sub: any) => (
                      <TableRow key={sub.id}>
                        <TableCell><Badge variant={getStatusColor(sub.status) as any}>{sub.status}</Badge></TableCell>
                        <TableCell>{sub.plan?.name}</TableCell>
                        <TableCell>{formatDate(sub.currentPeriodStart)}</TableCell>
                        <TableCell>{formatDate(sub.currentPeriodEnd)}</TableCell>
                        <TableCell>{sub.billingCycle}º ciclo</TableCell>
                        <TableCell>
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button variant="ghost" size="icon"><MoreHorizontal className="h-4 w-4" /></Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end">
                              <DropdownMenuItem>Ver detalhes</DropdownMenuItem>
                              <DropdownMenuItem>Renovar</DropdownMenuItem>
                              <DropdownMenuSeparator />
                              <DropdownMenuItem className="text-destructive">Cancelar</DropdownMenuItem>
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              ) : (
                <p className="text-muted-foreground text-center py-8">Nenhuma assinatura vinculada</p>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Tickets Tab */}
        <TabsContent value="tickets" className="space-y-6">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle>Chamados ({project._count.tickets})</CardTitle>
              <Button asChild>
                <a href={`/dashboard/support/new?projectId=${project.id}`}>
                  <Plus className="mr-2 h-4 w-4" />
                  Novo Chamado
                </a>
              </Button>
            </CardHeader>
            <CardContent>
              {project.tickets && project.tickets.length > 0 ? (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Título</TableHead>
                      <TableHead>Categoria</TableHead>
                      <TableHead>Prioridade</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Criado em</TableHead>
                      <TableHead>Ações</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {project.tickets.map((ticket: any) => (
                      <TableRow key={ticket.id}>
                        <TableCell>
                          <p className="font-medium">{ticket.title}</p>
                          <p className="text-sm text-muted-foreground truncate max-w-xs">{ticket.description}</p>
                        </TableCell>
                        <TableCell><Badge variant="outline">{ticket.category}</Badge></TableCell>
                        <TableCell><Badge variant={ticket.priority === "CRITICAL" ? "destructive" : ticket.priority === "HIGH" ? "warning" : "default"}>{ticket.priority}</Badge></TableCell>
                        <TableCell><Badge variant={getStatusColor(ticket.status) as any}>{ticket.status}</Badge></TableCell>
                        <TableCell>{formatDate(ticket.createdAt)}</TableCell>
                        <TableCell>
                          <Button variant="ghost" size="icon" onClick={() => router.push(`/dashboard/support/${ticket.id}`)}>
                            <Eye className="h-4 w-4" />
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              ) : (
                <div className="text-center py-12 text-muted-foreground">
                  <TicketCheck className="mx-auto h-12 w-12 text-muted-foreground/50 mb-4" />
                  <p>Nenhum chamado para este projeto</p>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Bugs Tab */}
        <TabsContent value="bugs" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Bugs Reportados ({project._count.bugReports})</CardTitle>
            </CardHeader>
            <CardContent>
              {project.bugReports && project.bugReports.length > 0 ? (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Título</TableHead>
                      <TableHead>Severidade</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Responsável</TableHead>
                      <TableHead>Criado em</TableHead>
                      <TableHead>Ações</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {project.bugReports.map((bug: any) => (
                      <TableRow key={bug.id}>
                        <TableCell>
                          <p className="font-medium">{bug.title}</p>
                          <p className="text-sm text-muted-foreground truncate max-w-xs">{bug.description}</p>
                        </TableCell>
                        <TableCell><Badge variant={bug.severity === "CRITICAL" ? "destructive" : bug.severity === "HIGH" ? "warning" : "default"}>{bug.severity}</Badge></TableCell>
                        <TableCell><Badge variant={getStatusColor(bug.status) as any}>{bug.status}</Badge></TableCell>
                        <TableCell>{bug.assignedTo?.name || "—"}</TableCell>
                        <TableCell>{formatDate(bug.createdAt)}</TableCell>
                        <TableCell>
                          <Button variant="ghost" size="icon"><Eye className="h-4 w-4" /></Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              ) : (
                <div className="text-center py-12 text-muted-foreground">
                  <Bug className="mx-auto h-12 w-12 text-muted-foreground/50 mb-4" />
                  <p>Nenhum bug reportado para este projeto</p>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* History Tab */}
        <TabsContent value="history" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Histórico de Alterações</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="flex items-start gap-4 p-4 rounded-lg border">
                  <div className="p-2 rounded-lg bg-primary/10">
                    <Zap className="h-5 w-5 text-primary" />
                  </div>
                  <div className="flex-1">
                    <p className="font-medium">Projeto criado</p>
                    <p className="text-sm text-muted-foreground">{formatDateTime(project.createdAt)}</p>
                  </div>
                </div>
                {project.updatedAt !== project.createdAt && (
                  <div className="flex items-start gap-4 p-4 rounded-lg border">
                    <div className="p-2 rounded-lg bg-blue-400/10">
                      <Edit className="h-5 w-5 text-blue-400" />
                    </div>
                    <div className="flex-1">
                      <p className="font-medium">Última atualização</p>
                      <p className="text-sm text-muted-foreground">{formatDateTime(project.updatedAt)}</p>
                    </div>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Edit Dialog */}
      <Dialog open={editDialogOpen} onOpenChange={setEditDialogOpen}>
        <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Editar Projeto</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleEdit}>
            <div className="grid gap-4 py-4">
              <div className="grid gap-2 sm:grid-cols-2">
                <div className="grid gap-2">
                  <Label htmlFor="name">Nome *</Label>
                  <Input id="name" value={formData.name} onChange={(e) => setFormData({...formData, name: e.target.value})} required />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="commercialName">Nome Comercial</Label>
                  <Input id="commercialName" value={formData.commercialName} onChange={(e) => setFormData({...formData, commercialName: e.target.value})} />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="type">Tipo *</Label>
                  <Select value={formData.type} onValueChange={(v) => setFormData({...formData, type: v})}>
                    <SelectTrigger><SelectContent>
                      <SelectItem value="SAAS">SaaS</SelectItem>
                      <SelectItem value="WEBSITE">Site</SelectItem>
                      <SelectItem value="MOBILE_APP">App Mobile</SelectItem>
                      <SelectItem value="WEB_SYSTEM">Sistema Web</SelectItem>
                      <SelectItem value="CUSTOM_SYSTEM">Sistema Personalizado</SelectItem>
                    </SelectContent></SelectTrigger>
                  </Select>
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="category">Categoria *</Label>
                  <Select value={formData.category} onValueChange={(v) => setFormData({...formData, category: v})}>
                    <SelectTrigger><SelectContent>
                      <SelectItem value="ERP">ERP</SelectItem>
                      <SelectItem value="CRM">CRM</SelectItem>
                      <SelectItem value="ECOMMERCE">E-commerce</SelectItem>
                      <SelectItem value="SAAS_PLATFORM">SaaS Platform</SelectItem>
                      <SelectItem value="INSTITUTIONAL_WEBSITE">Site Institucional</SelectItem>
                      <SelectItem value="LANDING_PAGE">Landing Page</SelectItem>
                      <SelectItem value="MOBILE_APPLICATION">App Mobile</SelectItem>
                      <SelectItem value="INTERNAL_TOOL">Ferramenta Interna</SelectItem>
                      <SelectItem value="MARKETPLACE">Marketplace</SelectItem>
                      <SelectItem value="DASHBOARD">Dashboard</SelectItem>
                      <SelectItem value="API_SERVICE">API Service</SelectItem>
                      <SelectItem value="OTHER">Outro</SelectItem>
                    </SelectContent></SelectTrigger>
                  </Select>
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="status">Status</Label>
                  <Select value={formData.status} onValueChange={(v) => setFormData({...formData, status: v})}>
                    <SelectTrigger><SelectContent>
                      <SelectItem value="IN_DEVELOPMENT">Em desenvolvimento</SelectItem>
                      <SelectItem value="IN_TESTING">Em testes</SelectItem>
                      <SelectItem value="AVAILABLE_FOR_SALE">Disponível p/ venda</SelectItem>
                      <SelectItem value="SOLD">Vendido</SelectItem>
                      <SelectItem value="ACTIVE">Ativo</SelectItem>
                      <SelectItem value="IN_MAINTENANCE">Em manutenção</SelectItem>
                      <SelectItem value="SUSPENDED">Suspenso</SelectItem>
                      <SelectItem value="CANCELLED">Cancelado</SelectItem>
                      <SelectItem value="ARCHIVED">Arquivado</SelectItem>
                    </SelectContent></SelectTrigger>
                  </Select>
                </div>
              </div>
              <div className="grid gap-2">
                <Label htmlFor="description">Descrição</Label>
                <Textarea id="description" value={formData.description} onChange={(e) => setFormData({...formData, description: e.target.value})} rows={3} />
              </div>
              <div className="grid gap-2 sm:grid-cols-2">
                <div className="grid gap-2">
                  <Label htmlFor="logoUrl">URL do Logo</Label>
                  <Input id="logoUrl" type="url" value={formData.logoUrl} onChange={(e) => setFormData({...formData, logoUrl: e.target.value})} />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="urlAccess">URL de Acesso</Label>
                  <Input id="urlAccess" type="url" value={formData.urlAccess} onChange={(e) => setFormData({...formData, urlAccess: e.target.value})} />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="urlAdmin">URL Admin</Label>
                  <Input id="urlAdmin" type="url" value={formData.urlAdmin} onChange={(e) => setFormData({...formData, urlAdmin: e.target.value})} />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="deploymentFee">Taxa Implantação</Label>
                  <Input id="deploymentFee" type="number" step="0.01" value={formData.deploymentFee} onChange={(e) => setFormData({...formData, deploymentFee: parseFloat(e.target.value) || 0})} />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="monthlyFee">Mensalidade</Label>
                  <Input id="monthlyFee" type="number" step="0.01" value={formData.monthlyFee} onChange={(e) => setFormData({...formData, monthlyFee: parseFloat(e.target.value) || 0})} />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="dueDate">Vencimento</Label>
                  <Input id="dueDate" type="datetime-local" value={formData.dueDate} onChange={(e) => setFormData({...formData, dueDate: e.target.value})} />
                </div>
              </div>
              <div className="grid gap-2 sm:grid-cols-2">
                <div className="grid gap-2">
                  <Label htmlFor="hostingEnv">Ambiente Hospedagem</Label>
                  <Input id="hostingEnv" value={formData.hostingEnv} onChange={(e) => setFormData({...formData, hostingEnv: e.target.value})} />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="planId">Plano</Label>
                  <Select value={formData.planId} onValueChange={(v) => setFormData({...formData, planId: v})}>
                    <SelectTrigger><SelectContent>
                      <SelectItem value="">Selecione um plano</SelectItem>
                    </SelectContent></SelectTrigger>
                  </Select>
                </div>
              </div>
              <div className="grid gap-2">
                <Label htmlFor="internalNotes">Observações Internas</Label>
                <Textarea id="internalNotes" value={formData.internalNotes} onChange={(e) => setFormData({...formData, internalNotes: e.target.value})} rows={3} />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="technicalDocs">Documentação Técnica</Label>
                <Textarea id="technicalDocs" value={formData.technicalDocs} onChange={(e) => setFormData({...formData, technicalDocs: e.target.value})} rows={3} />
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setEditDialogOpen(false)}>Cancelar</Button>
              <Button type="submit">Salvar alterações</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Delete Dialog */}
      <Dialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Excluir Projeto</DialogTitle>
          </DialogHeader>
          <p className="py-4">Tem certeza que deseja excluir "{project.name}"? Esta ação não pode ser desfeita.</p>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteDialogOpen(false)}>Cancelar</Button>
            <Button variant="destructive" onClick={handleDelete}>Excluir</Button>
          </DialogFooter>
        </DialogContent      </Dialog>
    </div>
  );
}

// Need to import missing icons
import { Users, FileText, RotateCcw } from "lucide-react";