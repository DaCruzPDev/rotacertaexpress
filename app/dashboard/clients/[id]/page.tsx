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
} from "lucide-react";
import { DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuLabel } from "@/components/ui/dropdown-menu";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectTrigger, SelectContent, SelectItem } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";

interface Client {
  id: string;
  name: string;
  email: string;
  cpfCnpj: string;
  phone?: string;
  whatsapp?: string;
  company?: string;
  address?: string;
  city?: string;
  state?: string;
  zipCode?: string;
  origin?: string;
  notes?: string;
  status: string;
  createdAt: string;
  updatedAt: string;
  user?: {
    id: string;
    name: string;
    email: string;
    avatarUrl?: string;
    role: string;
    status: string;
    lastLoginAt?: string;
  };
  _count: {
    projects: number;
    subscriptions: number;
    orders: number;
    tickets: number;
  };
  projects?: any[];
  subscriptions?: any[];
  orders?: any[];
  tickets?: any[];
}

export default function ClientDetailPage() {
  const params = useParams();
  const router = useRouter();
  const clientId = params.id as string;

  const [client, setClient] = useState<Client | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState("overview");
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    cpfCnpj: "",
    phone: "",
    whatsapp: "",
    company: "",
    address: "",
    city: "",
    state: "",
    zipCode: "",
    origin: "",
    notes: "",
    status: "ACTIVE",
  });

  useEffect(() => {
    fetchClient();
  }, [clientId]);

  const fetchClient = async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/clients/${clientId}`);
      if (res.ok) {
        const data = await res.json();
        setClient(data);
        setFormData({
          name: data.name,
          email: data.email,
          cpfCnpj: data.cpfCnpj,
          phone: data.phone || "",
          whatsapp: data.whatsapp || "",
          company: data.company || "",
          address: data.address || "",
          city: data.city || "",
          state: data.state || "",
          zipCode: data.zipCode || "",
          origin: data.origin || "",
          notes: data.notes || "",
          status: data.status,
        });
      }
    } catch (error) {
      console.error("Error fetching client:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await fetch(`/api/clients/${clientId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData),
      });
      if (res.ok) {
        setEditDialogOpen(false);
        fetchClient();
      }
    } catch (error) {
      alert("Erro ao atualizar cliente");
    }
  };

  const handleDelete = async () => {
    try {
      const res = await fetch(`/api/clients/${clientId}`, { method: "DELETE" });
      if (res.ok) {
        router.push("/dashboard/clients");
      }
    } catch (error) {
      alert("Erro ao excluir cliente");
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!client) {
    return (
      <div className="text-center py-12">
        <h2 className="text-xl font-semibold">Cliente não encontrado</h2>
        <Button onClick={() => router.push("/dashboard/clients")} variant="outline" className="mt-4">
          Voltar
        </Button>
      </div>
    );
  }

  const statusColors: Record<string, string> = {
    ACTIVE: "success",
    INACTIVE: "secondary",
    BLOCKED: "destructive",
    PROSPECT: "info",
  };

  const statusLabels: Record<string, string> = {
    ACTIVE: "Ativo",
    INACTIVE: "Inativo",
    BLOCKED: "Bloqueado",
    PROSPECT: "Prospect",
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
            <h1 className="text-3xl font-bold tracking-tight">{client.name}</h1>
            <p className="text-muted-foreground">{client.cpfCnpj}</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Badge variant={statusColors[client.status] as any || "default"}>
            {statusLabels[client.status] || client.status}
          </Badge>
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
              <DropdownMenuItem onClick={() => router.push(`/dashboard/projects?clientId=${client.id}`)}>
                <Briefcase className="mr-2 h-4 w-4" />
                Ver projetos
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => router.push(`/dashboard/finance?clientId=${client.id}`)}>
                <CreditCard className="mr-2 h-4 w-4" />
                Financeiro
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => router.push(`/dashboard/support?clientId=${client.id}`)}>
                <TicketCheck className="mr-2 h-4 w-4" />
                Chamados
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={() => setDeleteDialogOpen(true)} className="text-destructive">
                <Trash2 className="mr-2 h-4 w-4" />
                Excluir
              </DropdownMenuItem>
            </DropdownMenuContent          </DropdownMenu>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-5">
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Projetos</p>
                <p className="text-2xl font-bold">{client._count.projects}</p>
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
                <p className="text-sm font-medium text-muted-foreground">Assinaturas</p>
                <p className="text-2xl font-bold">{client._count.subscriptions}</p>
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
                <p className="text-sm font-medium text-muted-foreground">Pedidos</p>
                <p className="text-2xl font-bold">{client._count.orders}</p>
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
                <p className="text-sm font-medium text-muted-foreground">Chamados</p>
                <p className="text-2xl font-bold">{client._count.tickets}</p>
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
                <p className="text-sm font-medium text-muted-foreground">Cadastro</p>
                <p className="text-sm font-bold">{formatDate(client.createdAt)}</p>
              </div>
              <div className="p-3 rounded-xl bg-gray-400/10">
                <Clock className="h-6 w-6 text-gray-400" />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-4">
        <TabsList className="grid w-full grid-cols-5">
          <TabsTrigger value="overview">Visão Geral</TabsTrigger>
          <TabsTrigger value="projects">Projetos</TabsTrigger>
          <TabsTrigger value="subscriptions">Assinaturas</TabsTrigger>
          <TabsTrigger value="orders">Pedidos</TabsTrigger>
          <TabsTrigger value="tickets">Chamados</TabsTrigger>
        </TabsList>

        {/* Overview Tab */}
        <TabsContent value="overview" className="space-y-6">
          <div className="grid gap-6 lg:grid-cols-2">
            {/* Info Pessoal */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <User className="h-5 w-5" />
                  Informações Pessoais
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid gap-2 sm:grid-cols-2">
                  <div>
                    <Label className="text-xs text-muted-foreground">Nome</Label>
                    <p className="font-medium">{client.name}</p>
                  </div>
                  <div>
                    <Label className="text-xs text-muted-foreground">E-mail</Label>
                    <p className="font-medium">{client.email}</p>
                  </div>
                  <div>
                    <Label className="text-xs text-muted-foreground">CPF/CNPJ</Label>
                    <p className="font-medium">{client.cpfCnpj}</p>
                  </div>
                  <div>
                    <Label className="text-xs text-muted-foreground">Telefone</Label>
                    <p className="font-medium">{client.phone || "—"}</p>
                  </div>
                  <div>
                    <Label className="text-xs text-muted-foreground">WhatsApp</Label>
                    <p className="font-medium">{client.whatsapp || "—"}</p>
                  </div>
                  <div>
                    <Label className="text-xs text-muted-foreground">Origem</Label>
                    <p className="font-medium">{client.origin || "—"}</p>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Endereço */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <MapPin className="h-5 w-5" />
                  Endereço
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                <p>{client.address || "Não informado"}</p>
                <p className="text-sm text-muted-foreground">
                  {client.city || ""} {client.state && `- ${client.state}`} {client.zipCode && `, CEP ${client.zipCode}`}
                </p>
              </CardContent>
            </Card>

            {/* Empresa */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Building className="h-5 w-5" />
                  Empresa
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                <p className="font-medium">{client.company || "Não informado"}</p>
                {client.notes && (
                  <div className="mt-4 p-3 rounded-lg bg-muted/50 text-sm">
                    <Label className="text-xs text-muted-foreground">Observações</Label>
                    <p className="mt-1">{client.notes}</p>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Usuário do Sistema */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Shield className="h-5 w-5" />
                  Acesso ao Sistema
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {client.user ? (
                  <div className="space-y-3">
                    <div className="flex items-center gap-3">
                      <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/10 text-primary font-medium">
                        {client.user.name.charAt(0).toUpperCase()}
                      </div>
                      <div>
                        <p className="font-medium">{client.user.name}</p>
                        <p className="text-sm text-muted-foreground">{client.user.email}</p>
                      </div>
                    </div>
                    <div className="grid gap-2 sm:grid-cols-2 text-sm">
                      <div>
                        <span className="text-muted-foreground">Perfil: </span>
                        <Badge variant="outline">{client.user.role}</Badge>
                      </div>
                      <div>
                        <span className="text-muted-foreground">Status: </span>
                        <Badge variant={client.user.status === "ACTIVE" ? "success" : "destructive"}>
                          {client.user.status}
                        </Badge>
                      </div>
                      <div>
                        <span className="text-muted-foreground">Último login: </span>
                        {client.user.lastLoginAt ? formatDateTime(client.user.lastLoginAt) : "Nunca"}
                      </div>
                    </div>
                  </div>
                ) : (
                  <p className="text-muted-foreground">Usuário não vinculado</p>
                )}
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* Projects Tab */}
        <TabsContent value="projects">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle>Projetos ({client._count.projects})</CardTitle>
              <Button asChild>
                <a href={`/dashboard/projects/new?clientId=${client.id}`}>
                  <Plus className="mr-2 h-4 w-4" />
                  Novo Projeto
                </a>
              </Button>
            </CardHeader>
            <CardContent>
              {client.projects && client.projects.length > 0 ? (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Projeto</TableHead>
                      <TableHead>Tipo</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Plano</TableHead>
                      <TableHead>Mensalidade</TableHead>
                      <TableHead>Vencimento</TableHead>
                      <TableHead className="w-40">Ações</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {client.projects.map((project: any) => (
                      <TableRow key={project.id}>
                        <TableCell>
                          <p className="font-medium">{project.name}</p>
                          <p className="text-sm text-muted-foreground">{project.commercialName}</p>
                        </TableCell>
                        <TableCell>
                          <Badge variant="outline">{project.type}</Badge>
                        </TableCell>
                        <TableCell>
                          <Badge variant={getStatusColor(project.status) as any}>{project.status}</Badge>
                        </TableCell>
                        <TableCell>{project.plan?.name || "—"}</TableCell>
                        <TableCell>{formatCurrency(Number(project.monthlyFee))}</TableCell>
                        <TableCell>{project.dueDate ? formatDate(project.dueDate) : "—"}</TableCell>
                        <TableCell>
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button variant="ghost" size="icon">
                                <MoreHorizontal className="h-4 w-4" />
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end">
                              <DropdownMenuItem onClick={() => router.push(`/dashboard/projects/${project.id}`)}>
                                <Eye className="mr-2 h-4 w-4" />
                                Ver detalhes
                              </DropdownMenuItem>
                              <DropdownMenuItem onClick={() => router.push(`/dashboard/support/new?projectId=${project.id}`)}>
                                <TicketCheck className="mr-2 h-4 w-4" />
                                Novo chamado
                              </DropdownMenuItem>
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              ) : (
                <div className="text-center py-12 text-muted-foreground">
                  <Briefcase className="mx-auto h-12 w-12 text-muted-foreground/50 mb-4" />
                  <p>Nenhum projeto cadastrado</p>
                  <Button asChild className="mt-4">
                    <a href={`/dashboard/projects/new?clientId=${client.id}`}>
                      <Plus className="mr-2 h-4 w-4" />
                      Criar primeiro projeto
                    </a>
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Subscriptions Tab */}
        <TabsContent value="subscriptions">
          <Card>
            <CardHeader>
              <CardTitle>Assinaturas ({client._count.subscriptions})</CardTitle>
            </CardHeader>
            <CardContent>
              {client.subscriptions && client.subscriptions.length > 0 ? (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Plano</TableHead>
                      <TableHead>Produto</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Valor</TableHead>
                      <TableHead>Período</TableHead>
                      <TableHead>Próximo Vencimento</TableHead>
                      <TableHead>Ações</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {client.subscriptions.map((sub: any) => (
                      <TableRow key={sub.id}>
                        <TableCell>{sub.plan?.name}</TableCell>
                        <TableCell>{sub.plan?.product?.name}</TableCell>
                        <TableCell>
                          <Badge variant={getStatusColor(sub.status) as any}>{sub.status}</Badge>
                        </TableCell>
                        <TableCell>{formatCurrency(Number(sub.plan?.price))}</TableCell>
                        <TableCell>{formatDate(sub.currentPeriodStart)} - {formatDate(sub.currentPeriodEnd)}</TableCell>
                        <TableCell>{formatDate(sub.currentPeriodEnd)}</TableCell>
                        <TableCell>
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button variant="ghost" size="icon">
                                <MoreHorizontal className="h-4 w-4" />
                              </Button>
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
                <div className="text-center py-12 text-muted-foreground">
                  <CreditCard className="mx-auto h-12 w-12 text-muted-foreground/50 mb-4" />
                  <p>Nenhuma assinatura ativa</p>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Orders Tab */}
        <TabsContent value="orders">
          <Card>
            <CardHeader>
              <CardTitle>Pedidos ({client._count.orders})</CardTitle>
            </CardHeader>
            <CardContent>
              {client.orders && client.orders.length > 0 ? (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Pedido</TableHead>
                      <TableHead>Data</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Total</TableHead>
                      <TableHead>Pagamento</TableHead>
                      <TableHead>Ações</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {client.orders.map((order: any) => (
                      <TableRow key={order.id}>
                        <TableCell>#{order.id.toString().slice(-6)}</TableCell>
                        <TableCell>{formatDate(order.createdAt)}</TableCell>
                        <TableCell>
                          <Badge variant={getStatusColor(order.status) as any}>{order.status}</Badge>
                        </TableCell>
                        <TableCell>{formatCurrency(Number(order.totalAmount))}</TableCell>
                        <TableCell>{order.payments?.[0]?.method || "—"}</TableCell>
                        <TableCell>
                          <Button variant="ghost" size="icon" onClick={() => router.push(`/dashboard/orders/${order.id}`)}>
                            <Eye className="h-4 w-4" />
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              ) : (
                <div className="text-center py-12 text-muted-foreground">
                  <DollarSign className="mx-auto h-12 w-12 text-muted-foreground/50 mb-4" />
                  <p>Nenhum pedido realizado</p>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Tickets Tab */}
        <TabsContent value="tickets">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle>Chamados ({client._count.tickets})</CardTitle>
              <Button asChild>
                <a href={`/dashboard/support/new?clientId=${client.id}`}>
                  <Plus className="mr-2 h-4 w-4" />
                  Novo Chamado
                </a>
              </Button>
            </CardHeader>
            <CardContent>
              {client.tickets && client.tickets.length > 0 ? (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Chamado</TableHead>
                      <TableHead>Categoria</TableHead>
                      <TableHead>Prioridade</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Projeto</TableHead>
                      <TableHead>Criado em</TableHead>
                      <TableHead>Ações</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {client.tickets.map((ticket: any) => (
                      <TableRow key={ticket.id}>
                        <TableCell>
                          <p className="font-medium">{ticket.title}</p>
                          <p className="text-sm text-muted-foreground truncate max-w-xs">{ticket.description}</p>
                        </TableCell>
                        <TableCell><Badge variant="outline">{ticket.category}</Badge></TableCell>
                        <TableCell><Badge variant={ticket.priority === "CRITICAL" ? "destructive" : ticket.priority === "HIGH" ? "warning" : "default"}>{ticket.priority}</Badge></TableCell>
                        <TableCell><Badge variant={getStatusColor(ticket.status) as any}>{ticket.status}</Badge></TableCell>
                        <TableCell>{ticket.project?.name || "—"}</TableCell>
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
                  <p>Nenhum chamado aberto</p>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Edit Dialog */}
      <Dialog open={editDialogOpen} onOpenChange={setEditDialogOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Editar Cliente</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleEdit}>
            <div className="grid gap-4 py-4">
              <div className="grid gap-2 sm:grid-cols-2">
                <div className="grid gap-2">
                  <Label htmlFor="name">Nome *</Label>
                  <Input id="name" value={formData.name} onChange={(e) => setFormData({...formData, name: e.target.value})} required />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="email">E-mail *</Label>
                  <Input id="email" type="email" value={formData.email} onChange={(e) => setFormData({...formData, email: e.target.value})} required />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="cpfCnpj">CPF/CNPJ *</Label>
                  <Input id="cpfCnpj" value={formData.cpfCnpj} onChange={(e) => setFormData({...formData, cpfCnpj: e.target.value})} required />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="company">Empresa</Label>
                  <Input id="company" value={formData.company} onChange={(e) => setFormData({...formData, company: e.target.value})} />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="phone">Telefone</Label>
                  <Input id="phone" value={formData.phone} onChange={(e) => setFormData({...formData, phone: e.target.value})} />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="whatsapp">WhatsApp</Label>
                  <Input id="whatsapp" value={formData.whatsapp} onChange={(e) => setFormData({...formData, whatsapp: e.target.value})} />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="origin">Origem</Label>
                  <Input id="origin" value={formData.origin} onChange={(e) => setFormData({...formData, origin: e.target.value})} />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="status">Status</Label>
                  <Select value={formData.status} onValueChange={(v) => setFormData({...formData, status: v})}>
                    <SelectTrigger>
                      <SelectContent>
                        <SelectItem value="ACTIVE">Ativo</SelectItem>
                        <SelectItem value="INACTIVE">Inativo</SelectItem>
                        <SelectItem value="BLOCKED">Bloqueado</SelectItem>
                        <SelectItem value="PROSPECT">Prospect</SelectItem>
                      </SelectContent>
                    </SelectTrigger>
                  </Select>
                </div>
              </div>
              <div className="grid gap-2 sm:grid-cols-2">
                <div className="grid gap-2">
                  <Label htmlFor="address">Endereço</Label>
                  <Input id="address" value={formData.address} onChange={(e) => setFormData({...formData, address: e.target.value})} />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="city">Cidade</Label>
                  <Input id="city" value={formData.city} onChange={(e) => setFormData({...formData, city: e.target.value})} />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="state">Estado</Label>
                  <Input id="state" value={formData.state} onChange={(e) => setFormData({...formData, state: e.target.value})} maxLength={2} />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="zipCode">CEP</Label>
                  <Input id="zipCode" value={formData.zipCode} onChange={(e) => setFormData({...formData, zipCode: e.target.value})} />
                </div>
              </div>
              <div className="grid gap-2">
                <Label htmlFor="notes">Observações</Label>
                <Textarea id="notes" value={formData.notes} onChange={(e) => setFormData({...formData, notes: e.target.value})} rows={3} />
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
            <DialogTitle>Excluir Cliente</DialogTitle>
          </DialogHeader>
          <p className="py-4">Tem certeza que deseja excluir "{client.name}"? Esta ação não pode ser desfeita.</p>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteDialogOpen(false)}>Cancelar</Button>
            <Button variant="destructive" onClick={handleDelete}>Excluir</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}