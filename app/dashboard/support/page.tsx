"use client";

import { useState, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { cn, formatDate, formatDateTime, getStatusColor } from "@/lib/utils";
import {
  Plus,
  Search,
  MoreHorizontal,
  Eye,
  Edit,
  Loader2,
  Filter,
  TicketCheck,
  Bug,
  DollarSign,
  MessageSquare,
  Clock,
  AlertTriangle,
  CheckCircle,
  XCircle,
} from "lucide-react";
import { DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuLabel } from "@/components/ui/dropdown-menu";
import { Select, SelectTrigger, SelectContent, SelectItem } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogTrigger } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";

interface Ticket {
  id: string;
  title: string;
  description: string;
  category: string;
  priority: string;
  status: string;
  estimatedHours?: number;
  quotedPrice?: number;
  client: { id: string; name: string; email: string; company?: string };
  project?: { id: string; name: string };
  assignedTo?: { id: string; name: string; email: string };
  createdBy: { id: string; name: string; email: string };
  createdAt: string;
  updatedAt: string;
  resolvedAt?: string;
  _count: { messages: number; attachments: number };
}

const categoryLabels: Record<string, string> = {
  BUG: "Bug", IMPROVEMENT: "Melhoria", CHANGE_REQUEST: "Alteração", INFO_UPDATE: "Atualização Info",
  IMAGE_UPDATE: "Atualização Imagem", TEXT_UPDATE: "Alteração Texto", NEW_FEATURE: "Nova Funcionalidade",
  TECH_SUPPORT: "Suporte Técnico", MAINTENANCE: "Manutenção", OTHER: "Outro",
};

const priorityColors: Record<string, string> = {
  LOW: "default", MEDIUM: "secondary", HIGH: "warning", CRITICAL: "destructive",
};

const statusLabels: Record<string, string> = {
  NEW_REQUEST: "Nova Solicitação", AWAITING_ANALYSIS: "Aguardando Análise", IN_ANALYSIS: "Em Análise",
  APPROVED: "Aprovada", AWAITING_QUOTE: "Aguardando Orçamento", AWAITING_CLIENT_APPROVAL: "Aguardando Aprovação Cliente",
  IN_DEVELOPMENT: "Em Desenvolvimento", IN_TESTING: "Em Testes", COMPLETED: "Concluída",
  REJECTED: "Rejeitada", CANCELLED: "Cancelada",
};

export default function SupportPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const clientId = searchParams.get("clientId");
  const projectId = searchParams.get("projectId");

  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState("all");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("");
  const [priorityFilter, setPriorityFilter] = useState("");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [quoteDialogOpen, setQuoteDialogOpen] = useState(false);
  const [quotingTicket, setQuotingTicket] = useState<Ticket | null>(null);
  const [quoteForm, setQuoteForm] = useState({ estimatedHours: "", quotedPrice: "", description: "" });

  useEffect(() => {
    fetchTickets();
  }, [page, search, statusFilter, categoryFilter, priorityFilter, clientId, projectId]);

  const fetchTickets = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        page: page.toString(),
        limit: "20",
        search,
        status: statusFilter,
        category: categoryFilter,
        priority: priorityFilter,
        ...(clientId && { clientId }),
        ...(projectId && { projectId }),
      });
      const res = await fetch(`/api/support/tickets?${params}`);
      const data = await res.json();
      setTickets(data.tickets);
      setTotalPages(data.pagination.totalPages);
      setTotal(data.pagination.total);
    } catch (error) {
      console.error("Error fetching tickets:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleStatusChange = async (id: string, newStatus: string) => {
    try {
      await fetch(`/api/support/tickets/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: newStatus }),
      });
      fetchTickets();
    } catch { alert("Erro ao alterar status"); }
  };

  const openQuoteDialog = (ticket: Ticket) => {
    setQuotingTicket(ticket);
    setQuoteForm({ estimatedHours: "", quotedPrice: "", description: "" });
    setQuoteDialogOpen(true);
  };

  const handleQuoteSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!quotingTicket) return;
    try {
      await fetch(`/api/support/tickets/${quotingTicket.id}/quote`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(quoteForm),
      });
      setQuoteDialogOpen(false);
      setQuotingTicket(null);
      fetchTickets();
    } catch { alert("Erro ao enviar orçamento"); }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Central de Suporte</h1>
          <p className="text-muted-foreground mt-1">Gerencie chamados, bugs e solicitações</p>
        </div>
        <Button onClick={() => router.push("/dashboard/support/new")}>
          <Plus className="mr-2 h-4 w-4" />
          Novo Chamado
        </Button>
      </div>

      {/* Filters */}
      <Card>
        <CardContent className="p-4">
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="relative flex-1 max-w-md">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Buscar por título, descrição, cliente..."
                value={search}
                onChange={(e) => { setSearch(e.target.value); setPage(1); }}
                onKeyDown={(e) => e.key === "Enter" && setPage(1)}
                className="pl-10"
              />
            </div>
            <Select value={statusFilter} onValueChange={(v) => { setStatusFilter(v); setPage(1); }}>
              <SelectTrigger className="w-[200px]">
                <SelectContent>
                  <SelectItem value="">Todos status</SelectItem>
                  <SelectItem value="NEW_REQUEST">Nova Solicitação</SelectItem>
                  <SelectItem value="AWAITING_ANALYSIS">Aguardando Análise</SelectItem>
                  <SelectItem value="IN_ANALYSIS">Em Análise</SelectItem>
                  <SelectItem value="APPROVED">Aprovada</SelectItem>
                  <SelectItem value="AWAITING_QUOTE">Aguardando Orçamento</SelectItem>
                  <SelectItem value="AWAITING_CLIENT_APPROVAL">Aguardando Aprovação</SelectItem>
                  <SelectItem value="IN_DEVELOPMENT">Em Desenvolvimento</SelectItem>
                  <SelectItem value="IN_TESTING">Em Testes</SelectItem>
                  <SelectItem value="COMPLETED">Concluída</SelectItem>
                  <SelectItem value="REJECTED">Rejeitada</SelectItem>
                  <SelectItem value="CANCELLED">Cancelada</SelectItem>
                </SelectContent>
              </SelectTrigger>
            </Select>
            <Select value={categoryFilter} onValueChange={(v) => { setCategoryFilter(v); setPage(1); }}>
              <SelectTrigger className="w-[180px]">
                <SelectContent>
                  <SelectItem value="">Todas categorias</SelectItem>
                  <SelectItem value="BUG">Bug</SelectItem>
                  <SelectItem value="IMPROVEMENT">Melhoria</SelectItem>
                  <SelectItem value="CHANGE_REQUEST">Alteração</SelectItem>
                  <SelectItem value="INFO_UPDATE">Atualização Info</SelectItem>
                  <SelectItem value="IMAGE_UPDATE">Atualização Imagem</SelectItem>
                  <SelectItem value="TEXT_UPDATE">Alteração Texto</SelectItem>
                  <SelectItem value="NEW_FEATURE">Nova Funcionalidade</SelectItem>
                  <SelectItem value="TECH_SUPPORT">Suporte Técnico</SelectItem>
                  <SelectItem value="MAINTENANCE">Manutenção</SelectItem>
                  <SelectItem value="OTHER">Outro</SelectItem>
                </SelectContent>
              </SelectTrigger>
            </Select>
            <Select value={priorityFilter} onValueChange={(v) => { setPriorityFilter(v); setPage(1); }}>
              <SelectTrigger className="w-[160px]">
                <SelectContent>
                  <SelectItem value="">Todas prioridades</SelectItem>
                  <SelectItem value="LOW">Baixa</SelectItem>
                  <SelectItem value="MEDIUM">Média</SelectItem>
                  <SelectItem value="HIGH">Alta</SelectItem>
                  <SelectItem value="CRITICAL">Crítica</SelectItem>
                </SelectContent>
              </SelectTrigger>
            </Select>
          </div>
        </CardContent>
      </Card>

      {/* Stats Row */}
      <div className="grid gap-4 md:grid-cols-5">
        <Card><CardContent className="p-4"><p className="text-sm text-muted-foreground">Total</p><p className="text-2xl font-bold">{total}</p></CardContent></Card>
        <Card><CardContent className="p-4"><p className="text-sm text-muted-foreground">Novos</p><p className="text-2xl font-bold text-blue-400">{tickets.filter(t => t.status === "NEW_REQUEST").length}</p></CardContent></Card>
        <Card><CardContent className="p-4"><p className="text-sm text-muted-foreground">Em Andamento</p><p className="text-2xl font-bold text-yellow-400">{tickets.filter(t => ["IN_ANALYSIS", "IN_DEVELOPMENT", "IN_TESTING"].includes(t.status)).length}</p></CardContent></Card>
        <Card><CardContent className="p-4"><p className="text-sm text-muted-foreground">Aguardando</p><p className="text-2xl font-bold text-orange-400">{tickets.filter(t => ["AWAITING_QUOTE", "AWAITING_CLIENT_APPROVAL"].includes(t.status)).length}</p></CardContent></Card>
        <Card><CardContent className="p-4"><p className="text-sm text-muted-foreground">Críticos</p><p className="text-2xl font-bold text-red-400">{tickets.filter(t => t.priority === "CRITICAL").length}</p></CardContent></Card>
      </div>

      {/* Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-4">
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="all">Todos ({total})</TabsTrigger>
          <TabsTrigger value="tickets">Chamados</TabsTrigger>
          <TabsTrigger value="bugs">Bugs</TabsTrigger>
          <TabsTrigger value="changes">Alterações</TabsTrigger>
        </TabsList>

        <TabsContent value="all" className="space-y-0">
          {renderTicketTable(tickets)}
        </TabsContent>

        <TabsContent value="tickets">
          {renderTicketTable(tickets.filter(t => t.category !== "BUG"))}
        </TabsContent>

        <TabsContent value="bugs">
          {renderTicketTable(tickets.filter(t => t.category === "BUG"))}
        </TabsContent>

        <TabsContent value="changes">
          {renderTicketTable(tickets.filter(t => ["CHANGE_REQUEST", "IMPROVEMENT", "NEW_FEATURE"].includes(t.category)))}
        </TabsContent>
      </Tabs>
    </div>
  );

  function renderTicketTable(data: Ticket[]) {
    return (
      <Card>
        <CardContent className="p-0">
          {loading ? (
            <div className="flex items-center justify-center h-64"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>
          ) : (
            <>
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Chamado</TableHead>
                      <TableHead>Cliente</TableHead>
                      <TableHead>Projeto</TableHead>
                      <TableHead>Categoria</TableHead>
                      <TableHead>Prioridade</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead className="hidden md:table-cell">Criado em</TableHead>
                      <TableHead className="w-56">Ações</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {data.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={8} className="text-center py-12 text-muted-foreground">
                          Nenhum chamado encontrado
                        </TableCell>
                      </TableRow>
                    ) : (
                      data.map((ticket) => (
                        <TableRow key={ticket.id}>
                          <TableCell>
                            <p className="font-medium">{ticket.title}</p>
                            <p className="text-sm text-muted-foreground truncate max-w-xs">{ticket.description}</p>
                          </TableCell>
                          <TableCell>
                            <p className="font-medium">{ticket.client.name}</p>
                            <p className="text-sm text-muted-foreground">{ticket.client.email}</p>
                          </TableCell>
                          <TableCell>
                            {ticket.project ? (
                              <Button variant="ghost" size="sm" className="h-8 w-auto p-0" onClick={() => router.push(`/dashboard/projects/${ticket.project!.id}`)}>
                                {ticket.project.name}
                              </Button>
                            ) : (
                              <span className="text-muted-foreground">—</span>
                            )}
                          </TableCell>
                          <TableCell>
                            <Badge variant="outline">{categoryLabels[ticket.category] || ticket.category}</Badge>
                          </TableCell>
                          <TableCell>
                            <Badge variant={priorityColors[ticket.priority] as any || "default"}>
                              {ticket.priority}
                            </Badge>
                          </TableCell>
                          <TableCell>
                            <Badge variant={getStatusColor(ticket.status) as any || "default"}>
                              {statusLabels[ticket.status] || ticket.status}
                            </Badge>
                          </TableCell>
                          <TableCell className="hidden md:table-cell">
                            {formatDateTime(ticket.createdAt)}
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
                                  <div className="font-medium">{ticket.title}</div>
                                  <div className="text-xs text-muted-foreground">{ticket.client.name}</div>
                                </DropdownMenuLabel>
                                <DropdownMenuSeparator />
                                <DropdownMenuItem onClick={() => router.push(`/dashboard/support/${ticket.id}`)}>
                                  <Eye className="mr-2 h-4 w-4" />
                                  Ver detalhes
                                </DropdownMenuItem>
                                <DropdownMenuItem onClick={() => router.push(`/dashboard/support/${ticket.id}/edit`)}>
                                  <Edit className="mr-2 h-4 w-4" />
                                  Editar
                                </DropdownMenuItem>
                                <DropdownMenuSeparator />
                                {["NEW_REQUEST", "AWAITING_ANALYSIS"].includes(ticket.status) && (
                                  <DropdownMenuItem onClick={() => handleStatusChange(ticket.id, "IN_ANALYSIS")}>
                                    <CheckCircle className="mr-2 h-4 w-4" />
                                    Iniciar Análise
                                  </DropdownMenuItem>
                                )}
                                {ticket.status === "IN_ANALYSIS" && (
                                  <>
                                    <DropdownMenuItem onClick={() => handleStatusChange(ticket.id, "APPROVED")}>
                                      <CheckCircle className="mr-2 h-4 w-4" />
                                      Aprovar
                                    </DropdownMenuItem>
                                    <DropdownMenuItem onClick={() => openQuoteDialog(ticket)}>
                                      <DollarSign className="mr-2 h-4 w-4" />
                                      Enviar Orçamento
                                    </DropdownMenuItem>
                                    <DropdownMenuItem onClick={() => handleStatusChange(ticket.id, "REJECTED")} className="text-destructive">
                                      <XCircle className="mr-2 h-4 w-4" />
                                      Rejeitar
                                    </DropdownMenuItem>
                                  </>
                                )}
                                {ticket.status === "AWAITING_QUOTE" && (
                                  <DropdownMenuItem onClick={() => handleStatusChange(ticket.id, "AWAITING_CLIENT_APPROVAL")}>
                                    <MessageSquare className="mr-2 h-4 w-4" />
                                    Enviar para Aprovação
                                  </DropdownMenuItem>
                                )}
                                {ticket.status === "AWAITING_CLIENT_APPROVAL" && (
                                  <>
                                    <DropdownMenuItem onClick={() => handleStatusChange(ticket.id, "IN_DEVELOPMENT")}>
                                      <CheckCircle className="mr-2 h-4 w-4" />
                                      Iniciar Desenvolvimento
                                    </DropdownMenuItem>
                                    <DropdownMenuItem onClick={() => handleStatusChange(ticket.id, "REJECTED")} className="text-destructive">
                                      <XCircle className="mr-2 h-4 w-4" />
                                      Cliente Rejeitou
                                    </DropdownMenuItem>
                                  </>
                                )}
                                {["IN_DEVELOPMENT", "IN_TESTING"].includes(ticket.status) && (
                                  <DropdownMenuItem onClick={() => handleStatusChange(ticket.id, ticket.status === "IN_DEVELOPMENT" ? "IN_TESTING" : "COMPLETED")}>
                                    <CheckCircle className="mr-2 h-4 w-4" />
                                    {ticket.status === "IN_DEVELOPMENT" ? "Mover para Testes" : "Concluir"}
                                  </DropdownMenuItem>
                                )}
                                <DropdownMenuSeparator />
                                <DropdownMenuItem onClick={() => router.push(`/dashboard/clients/${ticket.client.id}`)}>
                                  <Users className="mr-2 h-4 w-4" />
                                  Ver cliente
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
    );
  }
}

import { Users } from "lucide-react";