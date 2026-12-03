"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { cn, formatCurrency, formatDate, getStatusColor } from "@/lib/utils";
import {
  Plus,
  Search,
  MoreHorizontal,
  Edit,
  Trash2,
  Eye,
  Briefcase,
  CreditCard,
  TicketCheck,
  Bug,
  Loader2,
  Filter,
} from "lucide-react";
import { DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator } from "@/components/ui/dropdown-menu";
import { Select, SelectTrigger, SelectContent, SelectItem } from "@/components/ui/select";

interface Project {
  id: string;
  name: string;
  commercialName?: string;
  type: string;
  category: string;
  status: string;
  client: { id: string; name: string; email: string };
  admin?: { id: string; name: string };
  plan?: { id: string; name: string; price: number };
  deploymentFee: number;
  monthlyFee: number;
  dueDate?: string;
  createdAt: string;
  _count: { subscriptions: number; tickets: number; bugReports: number };
}

export default function ProjectsPage() {
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [typeFilter, setTypeFilter] = useState("");
  const [clientFilter, setClientFilter] = useState("");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const router = useRouter();

  const fetchProjects = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        page: page.toString(),
        limit: "20",
        search,
        status: statusFilter,
        type: typeFilter,
        clientId: clientFilter,
      });
      const res = await fetch(`/api/projects?${params}`);
      const data = await res.json();
      setProjects(data.projects);
      setTotalPages(data.pagination.totalPages);
      setTotal(data.pagination.total);
    } catch (error) {
      console.error("Error fetching projects:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProjects();
  }, [page, search, statusFilter, typeFilter, clientFilter]);

  const handleDelete = async (id: string) => {
    if (!confirm("Tem certeza que deseja excluir este projeto?")) return;
    try {
      await fetch(`/api/projects/${id}`, { method: "DELETE" });
      fetchProjects();
    } catch (error) {
      alert("Erro ao excluir projeto");
    }
  };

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
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Projetos</h1>
          <p className="text-muted-foreground mt-1">Gerencie todos os projetos e sistemas</p>
        </div>
        <Button onClick={() => router.push("/dashboard/projects/new")}>
          <Plus className="mr-2 h-4 w-4" />
          Novo Projeto
        </Button>
      </div>

      {/* Filters */}
      <Card>
        <CardContent className="p-4">
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="relative flex-1 max-w-md">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Buscar por nome, cliente, tipo..."
                value={search}
                onChange={(e) => { setSearch(e.target.value); setPage(1); }}
                onKeyDown={(e) => e.key === "Enter" && setPage(1)}
                className="pl-10"
              />
            </div>
            <Select value={statusFilter} onValueChange={(v) => { setStatusFilter(v); setPage(1); }}>
              <SelectTrigger className="w-[200px]">
                <SelectContent>
                  <SelectItem value="">Todos os status</SelectItem>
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
            <Select value={typeFilter} onValueChange={(v) => { setTypeFilter(v); setPage(1); }}>
              <SelectTrigger className="w-[180px]">
                <SelectContent>
                  <SelectItem value="">Todos os tipos</SelectItem>
                  <SelectItem value="SAAS">SaaS</SelectItem>
                  <SelectItem value="WEBSITE">Site</SelectItem>
                  <SelectItem value="MOBILE_APP">App Mobile</SelectItem>
                  <SelectItem value="WEB_SYSTEM">Sistema Web</SelectItem>
                  <SelectItem value="CUSTOM_SYSTEM">Sistema Personalizado</SelectItem>
                </SelectContent>
              </SelectTrigger>
            </Select>
          </div>
        </CardContent>
      </Card>

      {/* Table */}
      <Card>
        <CardContent className="p-0">
          {loading ? (
            <div className="flex items-center justify-center h-64">
              <Loader2 className="h-8 w-8 animate-spin text-primary" />
            </div>
          ) : (
            <>
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Projeto</TableHead>
                      <TableHead>Cliente</TableHead>
                      <TableHead>Tipo</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Plano</TableHead>
                      <TableHead className="hidden md:table-cell">Mensalidade</TableHead>
                      <TableHead className="hidden md:table-cell">Vencimento</TableHead>
                      <TableHead className="hidden lg:table-cell">Criado em</TableHead>
                      <TableHead className="w-48">Ações</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {projects.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={9} className="text-center py-12 text-muted-foreground">
                          Nenhum projeto encontrado
                        </TableCell>
                      </TableRow>
                    ) : (
                      projects.map((project) => (
                        <TableRow key={project.id}>
                          <TableCell>
                            <p className="font-medium">{project.name}</p>
                            {project.commercialName && (
                              <p className="text-sm text-muted-foreground">{project.commercialName}</p>
                            )}
                          </TableCell>
                          <TableCell>
                            <p className="font-medium">{project.client.name}</p>
                            <p className="text-sm text-muted-foreground">{project.client.email}</p>
                          </TableCell>
                          <TableCell>
                            <Badge variant="outline">{project.type}</Badge>
                          </TableCell>
                          <TableCell>
                            <Badge variant={statusColors[project.status] as any || "default"}>
                              {statusLabels[project.status] || project.status}
                            </Badge>
                          </TableCell>
                          <TableCell>{project.plan?.name || "—"}</TableCell>
                          <TableCell className="hidden md:table-cell">
                            {formatCurrency(project.monthlyFee)}
                          </TableCell>
                          <TableCell className="hidden md:table-cell">
                            {project.dueDate ? formatDate(project.dueDate) : "—"}
                          </TableCell>
                          <TableCell className="hidden lg:table-cell">
                            {formatDate(project.createdAt)}
                          </TableCell>
                          <TableCell>
                            <DropdownMenu>
                              <DropdownMenuTrigger asChild>
                                <Button variant="ghost" size="icon" className="h-8 w-8">
                                  <MoreHorizontal className="h-4 w-4" />
                                </Button>
                              </DropdownMenuTrigger>
                              <DropdownMenuContent align="end">
                                <DropdownMenuItem onClick={() => router.push(`/dashboard/projects/${project.id}`)}>
                                  <Eye className="mr-2 h-4 w-4" />
                                  Ver detalhes
                                </DropdownMenuItem>
                                <DropdownMenuItem onClick={() => router.push(`/dashboard/projects/${project.id}/edit`)}>
                                  <Edit className="mr-2 h-4 w-4" />
                                  Editar
                                </DropdownMenuItem>
                                <DropdownMenuSeparator />
                                <DropdownMenuItem onClick={() => router.push(`/dashboard/projects?clientId=${project.client.id}`)}>
                                  <Briefcase className="mr-2 h-4 w-4" />
                                  Ver todos do cliente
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
                                <DropdownMenuItem onClick={() => handleDelete(project.id)} className="text-destructive">
                                  <Trash2 className="mr-2 h-4 w-4" />
                                  Excluir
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

              {/* Pagination */}
              {totalPages > 1 && (
                <div className="flex items-center justify-between px-4 py-3 border-t">
                  <p className="text-sm text-muted-foreground">
                    Mostrando {((page - 1) * 20) + 1} a {Math.min(page * 20, total)} de {total} projetos
                  </p>
                  <div className="flex items-center gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setPage((p) => Math.max(1, p - 1))}
                      disabled={page === 1}
                    >
                      Anterior
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                      disabled={page === totalPages}
                    >
                      Próximo
                    </Button>
                  </div>
                </div>
              )}
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
}