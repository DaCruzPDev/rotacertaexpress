"use client";

import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { cn, formatDate, formatDateTime } from "@/lib/utils";
import {
  Plus,
  TicketCheck,
  Bug,
  MessageSquare,
  Clock,
  AlertTriangle,
  CheckCircle,
  XCircle,
  Loader2,
  Eye,
  Paperclip,
  Send,
  ChevronDown,
  ChevronUp,
} from "lucide-react";
import Link from "next/link";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Select, SelectTrigger, SelectContent, SelectItem } from "@/components/ui/select";
import { Input } from "@/components/ui/input";

const mockTickets = [
  { id: "1", title: "Erro no módulo de relatórios", category: "BUG", priority: "HIGH", status: "IN_DEVELOPMENT", project: "ERP Empresa Teste", createdAt: "2026-11-20T10:00:00", messages: 3 },
  { id: "2", title: "Solicitação de nova funcionalidade: Export PDF", category: "NEW_FEATURE", priority: "MEDIUM", status: "AWAITING_QUOTE", project: "App Delivery", createdAt: "2026-11-18T14:30:00", messages: 2 },
  { id: "3", title: "Atualização de dados cadastrais", category: "INFO_UPDATE", priority: "LOW", status: "COMPLETED", project: "Site Institucional", createdAt: "2026-11-10T09:15:00", messages: 1 },
  { id: "4", title: "Dúvida sobre uso do sistema", category: "TECH_SUPPORT", priority: "MEDIUM", status: "IN_ANALYSIS", project: "ERP Empresa Teste", createdAt: "2026-11-25T16:45:00", messages: 0 },
];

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
  APPROVED: "Aprovada", AWAITING_QUOTE: "Aguardando Orçamento", AWAITING_CLIENT_APPROVAL: "Aguardando Aprovação",
  IN_DEVELOPMENT: "Em Desenvolvimento", IN_TESTING: "Em Testes", COMPLETED: "Concluída",
  REJECTED: "Rejeitada", CANCELLED: "Cancelada",
};

export default function ClientSupportPage() {
  const [activeTab, setActiveTab] = useState("tickets");
  const [newTicketDialog, setNewTicketDialog] = useState(false);
  const [ticketForm, setTicketForm] = useState({
    projectId: "1",
    category: "TECH_SUPPORT",
    title: "",
    description: "",
    priority: "MEDIUM",
  });
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!ticketForm.title || !ticketForm.description) return;
    setSubmitting(true);
    setTimeout(() => {
      setSubmitting(false);
      setNewTicketDialog(false);
      setTicketForm({ projectId: "1", category: "TECH_SUPPORT", title: "", description: "", priority: "MEDIUM" });
    }, 1000);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Central de Suporte</h1>
          <p className="text-muted-foreground mt-1">Acompanhe seus chamados e solicitações</p>
        </div>
        <Button onClick={() => setNewTicketDialog(true)}>
          <Plus className="mr-2 h-4 w-4" />
          Novo Chamado
        </Button>
      </div>

      {/* Stats */}
      <div className="grid gap-4 md:grid-cols-4">
        <Card><CardContent className="p-4"><p className="text-sm text-muted-foreground">Total</p><p className="text-2xl font-bold">{mockTickets.length}</p></CardContent></Card>
        <Card><CardContent className="p-4"><p className="text-sm text-muted-foreground">Em Andamento</p><p className="text-2xl font-bold text-yellow-400">{mockTickets.filter(t => ["IN_ANALYSIS", "IN_DEVELOPMENT", "IN_TESTING"].includes(t.status)).length}</p></CardContent></Card>
        <Card><CardContent className="p-4"><p className="text-sm text-muted-foreground">Aguardando</p><p className="text-2xl font-bold text-orange-400">{mockTickets.filter(t => ["AWAITING_QUOTE", "AWAITING_CLIENT_APPROVAL"].includes(t.status)).length}</p></CardContent></Card>
        <Card><CardContent className="p-4"><p className="text-sm text-muted-foreground">Concluídos</p><p className="text-2xl font-bold text-green-400">{mockTickets.filter(t => t.status === "COMPLETED").length}</p></CardContent></Card>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-4">
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="tickets">Chamados</TabsTrigger>
          <TabsTrigger value="bugs">Bugs</TabsTrigger>
          <TabsTrigger value="new">Novo Chamado</TabsTrigger>
        </TabsList>

        <TabsContent value="tickets" className="space-y-4">
          <Card>
            <CardContent className="p-0">
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Chamado</TableHead>
                      <TableHead>Categoria</TableHead>
                      <TableHead>Prioridade</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Sistema</TableHead>
                      <TableHead>Criado em</TableHead>
                      <TableHead>Msgs</TableHead>
                      <TableHead className="w-40">Ações</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {mockTickets.map((ticket) => (
                      <TableRow key={ticket.id}>
                        <TableCell>
                          <p className="font-medium">{ticket.title}</p>
                        </TableCell>
                        <TableCell><Badge variant="outline">{categoryLabels[ticket.category]}</Badge></TableCell>
                        <TableCell><Badge variant={priorityColors[ticket.priority] as any}>{ticket.priority}</Badge></TableCell>
                        <TableCell><Badge variant={getStatusColor(ticket.status) as any}>{statusLabels[ticket.status]}</Badge></TableCell>
                        <TableCell>{ticket.project}</TableCell>
                        <TableCell>{formatDateTime(ticket.createdAt)}</TableCell>
                        <TableCell>{ticket.messages}</TableCell>
                        <TableCell>
                          <Button variant="ghost" size="icon" asChild>
                            <Link href={`/client/support/${ticket.id}`}><Eye className="h-4 w-4" /></a>
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="bugs" className="space-y-4">
          <Card>
            <CardContent className="p-6 text-center">
              <Bug className="mx-auto h-12 w-12 text-muted-foreground/50 mb-4" />
              <h3 className="font-semibold mb-2">Nenhum bug reportado</h3>
              <p className="text-muted-foreground mb-4">Use a aba "Novo Chamado" para reportar um bug</p>
              <Button onClick={() => setActiveTab("new")}><Plus className="mr-2 h-4 w-4" /> Reportar Bug</Button>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="new" className="space-y-4">
          <Card>
            <CardHeader><CardTitle>Criar Novo Chamado</CardTitle></CardHeader>
            <CardContent>
              <form onSubmit={handleSubmit} className="space-y-6 max-w-2xl">
                <div className="grid gap-2 sm:grid-cols-2">
                  <div className="grid gap-2">
                    <Label htmlFor="projectId">Sistema *</Label>
                    <Select value={ticketForm.projectId} onValueChange={(v) => setTicketForm({...ticketForm, projectId: v})}>
                      <SelectTrigger><SelectContent>
                        <SelectItem value="1">ERP Empresa Teste</SelectItem>
                        <SelectItem value="2">App Delivery</SelectItem>
                        <SelectItem value="3">Site Institucional</SelectItem>
                      </SelectContent></SelectTrigger>
                    </Select>
                  </div>
                  <div className="grid gap-2">
                    <Label htmlFor="category">Categoria *</Label>
                    <Select value={ticketForm.category} onValueChange={(v) => setTicketForm({...ticketForm, category: v})}>
                      <SelectTrigger><SelectContent>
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
                      </SelectContent></SelectTrigger>
                    </Select>
                  </div>
                  <div className="grid gap-2 sm:col-span-2">
                    <Label htmlFor="title">Título *</Label>
                    <Input id="title" value={ticketForm.title} onChange={(e) => setTicketForm({...ticketForm, title: e.target.value})} required placeholder="Resumo do problema/solicitação" />
                  </div>
                  <div className="grid gap-2 sm:col-span-2">
                    <Label htmlFor="priority">Prioridade *</Label>
                    <Select value={ticketForm.priority} onValueChange={(v) => setTicketForm({...ticketForm, priority: v})}>
                      <SelectTrigger><SelectContent>
                        <SelectItem value="LOW">Baixa</SelectItem>
                        <SelectItem value="MEDIUM">Média</SelectItem>
                        <SelectItem value="HIGH">Alta</SelectItem>
                        <SelectItem value="CRITICAL">Crítica</SelectItem>
                      </SelectContent></SelectTrigger>
                    </Select>
                  </div>
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="description">Descrição Detalhada *</Label>
                  <Textarea id="description" value={ticketForm.description} onChange={(e) => setTicketForm({...ticketForm, description: e.target.value})} rows={6} required placeholder="Descreva o problema ou solicitação com o máximo de detalhes possível..." />
                </div>
                <div className="p-4 rounded-lg border bg-muted/50">
                  <Label className="flex items-center gap-2 text-sm">
                    <input type="checkbox" checked /> Anexo (opcional)
                  </Label>
                  <p className="text-xs text-muted-foreground mt-1">Você poderá anexar prints, vídeos e arquivos após criar o chamado.</p>
                </div>
                <div className="flex justify-end gap-2">
                  <Button type="button" variant="outline" onClick={() => setNewTicketDialog(false)}>Cancelar</Button>
                  <Button type="submit" disabled={submitting}>
                    {submitting ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <>Enviar Chamado <Send className="ml-2 h-4 w-4" /></>}
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* New Ticket Dialog */}
      {newTicketDialog && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50" onClick={() => setNewTicketDialog(false)}>
          <div className="bg-card w-full max-w-2xl max-h-[90vh] overflow-y-auto m-4 rounded-xl" onClick={(e) => e.stopPropagation()}>
            <CardHeader className="p-6 border-b">
              <CardTitle>Novo Chamado</CardTitle>
            </CardHeader>
            <form onSubmit={handleSubmit} className="p-6 space-y-6">
              <div className="grid gap-2 sm:grid-cols-2">
                <div className="grid gap-2">
                  <Label htmlFor="projectId">Sistema *</Label>
                  <Select value={ticketForm.projectId} onValueChange={(v) => setTicketForm({...ticketForm, projectId: v})}>
                    <SelectTrigger><SelectContent>
                      <SelectItem value="1">ERP Empresa Teste</SelectItem>
                      <SelectItem value="2">App Delivery</SelectItem>
                      <SelectItem value="3">Site Institucional</SelectItem>
                    </SelectContent></SelectTrigger>
                  </Select>
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="category">Categoria *</Label>
                  <Select value={ticketForm.category} onValueChange={(v) => setTicketForm({...ticketForm, category: v})}>
                    <SelectTrigger><SelectContent>
                      <SelectItem value="BUG">Bug</SelectItem>
                      <SelectItem value="TECH_SUPPORT">Suporte Técnico</SelectItem>
                      <SelectItem value="IMPROVEMENT">Melhoria</SelectItem>
                      <SelectItem value="NEW_FEATURE">Nova Funcionalidade</SelectItem>
                      <SelectItem value="CHANGE_REQUEST">Alteração</SelectItem>
                    </SelectContent></SelectTrigger>
                  </Select>
                </div>
                <div className="grid gap-2 sm:col-span-2"><Label htmlFor="title">Título *</Label><Input id="title" value={ticketForm.title} onChange={(e) => setTicketForm({...ticketForm, title: e.target.value})} required /></div>
                <div className="grid gap-2 sm:col-span-2"><Label htmlFor="priority">Prioridade *</Label><Select value={ticketForm.priority} onValueChange={(v) => setTicketForm({...ticketForm, priority: v})}><SelectTrigger><SelectContent><SelectItem value="LOW">Baixa</SelectItem><SelectItem value="MEDIUM">Média</SelectItem><SelectItem value="HIGH">Alta</SelectItem><SelectItem value="CRITICAL">Crítica</SelectItem></SelectContent></SelectTrigger></Select></div>
              </div>
              <div className="grid gap-2"><Label htmlFor="description">Descrição *</Label><Textarea id="description" value={ticketForm.description} onChange={(e) => setTicketForm({...ticketForm, description: e.target.value})} rows={6} required /></div>
              <div className="flex justify-end gap-2 pt-4 border-t">
                <Button type="button" variant="outline" onClick={() => setNewTicketDialog(false)}>Cancelar</Button>
                <Button type="submit" disabled={submitting}>{submitting ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : "Enviar"}</Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}