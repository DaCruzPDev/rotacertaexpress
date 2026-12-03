"use client";

import { useState, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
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
  TicketCheck,
  Bug,
  DollarSign,
  MessageSquare,
  Clock,
  AlertTriangle,
  CheckCircle,
  XCircle,
  ArrowLeft,
  Send,
  Paperclip,
  Download,
  ChevronDown,
  ChevronUp,
  User,
  Shield,
  History,
} from "lucide-react";
import { DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuLabel } from "@/components/ui/dropdown-menu";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogTrigger } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Select, SelectTrigger, SelectContent, SelectItem } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";

interface Ticket {
  id: string;
  title: string;
  description: string;
  category: string;
  priority: string;
  status: string;
  estimatedHours?: number;
  quotedPrice?: number;
  quoteApprovedAt?: string;
  client: { id: string; name: string; email: string; company?: string; phone?: string; whatsapp?: string };
  project?: { id: string; name: string; type: string };
  assignedTo?: { id: string; name: string; email: string; avatarUrl?: string };
  createdBy: { id: string; name: string; email: string; avatarUrl?: string };
  createdAt: string;
  updatedAt: string;
  resolvedAt?: string;
  resolution?: string;
  messages: Message[];
  attachments: Attachment[];
  changeRequests?: any[];
}

interface Message {
  id: string;
  userId: string;
  message: string;
  isInternal: boolean;
  createdAt: string;
  user: { id: string; name: string; email: string; avatarUrl?: string; role: string };
}

interface Attachment {
  id: string;
  fileName: string;
  fileUrl: string;
  fileSize: number;
  mimeType: string;
  uploadedBy: { id: string; name: string };
  createdAt: string;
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

const statusFlow = [
  "NEW_REQUEST", "AWAITING_ANALYSIS", "IN_ANALYSIS", "APPROVED",
  "AWAITING_QUOTE", "AWAITING_CLIENT_APPROVAL", "IN_DEVELOPMENT",
  "IN_TESTING", "COMPLETED"
];

export default function TicketDetailPage() {
  const params = useParams();
  const router = useRouter();
  const ticketId = params.id as string;

  const [ticket, setTicket] = useState<Ticket | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState("messages");
  const [newMessage, setNewMessage] = useState("");
  const [newMessageInternal, setNewMessageInternal] = useState(false);
  const [sending, setSending] = useState(false);
  const [quoteDialogOpen, setQuoteDialogOpen] = useState(false);
  const [quoteForm, setQuoteForm] = useState({ estimatedHours: "", quotedPrice: "", description: "" });
  const [statusDialogOpen, setStatusDialogOpen] = useState(false);
  const [newStatus, setNewStatus] = useState("");
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    fetchTicket();
  }, [ticketId]);

  const fetchTicket = async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/support/tickets/${ticketId}`);
      if (res.ok) {
        const data = await res.json();
        setTicket(data);
      } else {
        router.push("/dashboard/support");
      }
    } catch (error) {
      console.error("Error fetching ticket:", error);
      router.push("/dashboard/support");
    } finally {
      setLoading(false);
    }
  };

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMessage.trim()) return;

    setSending(true);
    try {
      const res = await fetch(`/api/support/tickets/${ticketId}/messages`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: newMessage, isInternal: newMessageInternal }),
      });
      if (res.ok) {
        setNewMessage("");
        setNewMessageInternal(false);
        fetchTicket();
      }
    } catch { alert("Erro ao enviar mensagem"); }
    finally { setSending(false); }
  };

  const handleStatusChange = async (status: string) => {
    try {
      await fetch(`/api/support/tickets/${ticketId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      setStatusDialogOpen(false);
      fetchTicket();
    } catch { alert("Erro ao alterar status"); }
  };

  const handleQuoteSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await fetch(`/api/support/tickets/${ticketId}/quote`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(quoteForm),
      });
      setQuoteDialogOpen(false);
      fetchTicket();
    } catch { alert("Erro ao enviar orçamento"); }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploading(true);
    try {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("ticketId", ticketId);

      const res = await fetch(`/api/support/tickets/${ticketId}/attachments`, {
        method: "POST",
        body: formData,
      });

      if (res.ok) {
        fetchTicket();
      } else {
        alert("Erro ao fazer upload");
      }
    } catch { alert("Erro de conexão"); }
    finally { setUploading(false); }
  };

  if (loading) return <div className="flex items-center justify-center h-64"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>;
  if (!ticket) return <div className="text-center py-12"><h2 className="text-xl font-semibold">Chamado não encontrado</h2><Button onClick={() => router.push("/dashboard/support")} variant="outline" className="mt-4">Voltar</Button></div>;

  const currentStatusIndex = statusFlow.indexOf(ticket.status);
  const canMoveForward = currentStatusIndex < statusFlow.length - 1;
  const canMoveBackward = currentStatusIndex > 0;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center gap-4">
        <Button variant="outline" onClick={() => router.back()}><ArrowLeft className="mr-2 h-4 w-4" /> Voltar</Button>
        <div className="flex-1">
          <div className="flex items-center gap-2">
            <Badge variant="outline">{categoryLabels[ticket.category] || ticket.category}</Badge>
            <Badge variant={priorityColors[ticket.priority] as any}>{ticket.priority}</Badge>
            <Badge variant={getStatusColor(ticket.status) as any}>{statusLabels[ticket.status] || ticket.status}</Badge>
          </div>
          <h1 className="text-2xl font-bold mt-1">{ticket.title}</h1>
        </div>
        <div className="flex items-center gap-2">
          <DropdownMenu>
            <DropdownMenuTrigger asChild><Button variant="outline"><MoreHorizontal className="mr-2 h-4 w-4" /> Ações</Button></DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuLabel>
                <div className="font-medium">{ticket.title}</div>
                <div className="text-xs text-muted-foreground">{ticket.client.name}</div>
              </DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={() => setStatusDialogOpen(true)}><CheckCircle className="mr-2 h-4 w-4" /> Alterar Status</DropdownMenuItem>
              {ticket.status === "IN_ANALYSIS" && (
                <DropdownMenuItem onClick={() => setQuoteDialogOpen(true)}><DollarSign className="mr-2 h-4 w-4" /> Enviar Orçamento</DropdownMenuItem>
              )}
              {ticket.status === "AWAITING_QUOTE" && (
                <DropdownMenuItem onClick={() => handleStatusChange("AWAITING_CLIENT_APPROVAL")}><MessageSquare className="mr-2 h-4 w-4" /> Enviar para Aprovação</DropdownMenuItem>
              )}
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={() => router.push(`/dashboard/clients/${ticket.client.id}`)}><User className="mr-2 h-4 w-4" /> Ver Cliente</DropdownMenuItem>
              {ticket.project && (
                <DropdownMenuItem onClick={() => router.push(`/dashboard/projects/${ticket.project.id}`)}><TicketCheck className="mr-2 h-4 w-4" /> Ver Projeto</DropdownMenuItem>
              )}
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>

      {/* Status Progress */}
      <Card>
        <CardContent className="p-4">
          <div className="flex items-center gap-2 overflow-x-auto pb-2">
            {statusFlow.map((status, index) => (
              <React.Fragment key={status}>
                <div className={cn(
                  "flex flex-col items-center relative",
                  index === currentStatusIndex && "text-primary"
                )}>
                  <div className={cn(
                    "w-10 h-10 rounded-full flex items-center justify-center text-sm font-medium transition-all",
                    index < currentStatusIndex ? "bg-green-400 text-white" :
                    index === currentStatusIndex ? "bg-primary text-primary-foreground" :
                    "bg-muted text-muted-foreground"
                  )}>
                    {index < currentStatusIndex ? <CheckCircle className="h-5 w-5" /> : index + 1}
                  </div>
                  <span className="text-xs text-center mt-1 max-w-[80px] whitespace-nowrap truncate">
                    {statusLabels[status] || status}
                  </span>
                </div>
                {index < statusFlow.length - 1 && (
                  <div className={cn(
                    "flex-1 h-1 mx-2 mt-5",
                    index < currentStatusIndex ? "bg-green-400" : "bg-muted"
                  )} />
                )}
              </React.Fragment>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Main Content */}
      <div className="grid gap-6 lg:grid-cols-3">
        {/* Messages & Details */}
        <div className="lg:col-span-2 space-y-6">
          <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-4">
            <TabsList className="grid w-full grid-cols-3">
              <TabsTrigger value="messages">Mensagens ({ticket.messages.length})</TabsTrigger>
              <TabsTrigger value="details">Detalhes</TabsTrigger>
              <TabsTrigger value="attachments">Anexos ({ticket.attachments.length})</TabsTrigger>
            </TabsList>

            {/* Messages Tab */}
            <TabsContent value="messages" className="space-y-4">
              <Card>
                <CardContent className="p-0">
                  <div className="space-y-0 max-h-[500px] overflow-y-auto">
                    {ticket.messages.map((msg) => (
                      <div
                        key={msg.id}
                        className={cn(
                          "p-4 border-b flex gap-3",
                          msg.isInternal ? "bg-amber-50 border-amber-100" : "bg-white"
                        )}
                      >
                        <Avatar className="h-10 w-10 flex-shrink-0">
                          <AvatarImage src={msg.user.avatarUrl} alt={msg.user.name} />
                          <AvatarFallback>{msg.user.name.charAt(0).toUpperCase()}</AvatarFallback>
                        </Avatar>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2">
                            <p className="font-medium">{msg.user.name}</p>
                            <span className="text-xs text-muted-foreground">{msg.user.role}</span>
                            {msg.isInternal && <Badge variant="secondary" className="text-xs">Interno</Badge>}
                            <span className="text-xs text-muted-foreground ml-auto">{formatDateTime(msg.createdAt)}</span>
                          </div>
                          <p className="mt-1 whitespace-pre-wrap">{msg.message}</p>
                        </div>
                      </div>
                    ))}
                    {ticket.messages.length === 0 && (
                      <div className="p-8 text-center text-muted-foreground">
                        <MessageSquare className="mx-auto h-10 w-10 mb-2" />
                        <p>Nenhuma mensagem ainda</p>
                      </div>
                    )}
                  </div>

                  {/* Reply Form */}
                  <div className="p-4 border-t">
                    <form onSubmit={handleSendMessage} className="space-y-3">
                      <div className="flex items-center gap-2">
                        <label className="flex items-center gap-2 text-sm">
                          <input type="checkbox" checked={newMessageInternal} onChange={(e) => setNewMessageInternal(e.target.checked)} />
                          <Shield className="h-4 w-4" />
                          Mensagem interna (não visível para o cliente)
                        </label>
                      </div>
                      <div className="flex gap-2">
                        <Textarea
                          value={newMessage}
                          onChange={(e) => setNewMessage(e.target.value)}
                          placeholder={newMessageInternal ? "Mensagem interna para a equipe..." : "Responder ao cliente..."}
                          rows={3}
                          className="flex-1"
                        />
                        <Button type="submit" disabled={sending || !newMessage.trim()} className="h-fit">
                          {sending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
                        </Button>
                      </div>
                    </form>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            {/* Details Tab */}
            <TabsContent value="details" className="space-y-6">
              <Card>
                <CardHeader><CardTitle>Informações do Chamado</CardTitle></CardHeader>
                <CardContent className="space-y-4">
                  <dl className="grid gap-4 sm:grid-cols-2">
                    <div><dt className="text-sm text-muted-foreground">ID</dt><dd className="font-mono font-medium">#{ticket.id.slice(-6)}</dd></div>
                    <div><dt className="text-sm text-muted-foreground">Categoria</dt><dd><Badge variant="outline">{categoryLabels[ticket.category]}</Badge></dd></div>
                    <div><dt className="text-sm text-muted-foreground">Prioridade</dt><dd><Badge variant={priorityColors[ticket.priority] as any}>{ticket.priority}</Badge></dd></div>
                    <div><dt className="text-sm text-muted-foreground">Status</dt><dd><Badge variant={getStatusColor(ticket.status) as any}>{statusLabels[ticket.status]}</Badge></dd></div>
                    <div><dt className="text-sm text-muted-foreground">Criado em</dt><dd>{formatDateTime(ticket.createdAt)}</dd></div>
                    <div><dt className="text-sm text-muted-foreground">Atualizado em</dt><dd>{formatDateTime(ticket.updatedAt)}</dd></div>
                    {ticket.resolvedAt && (
                      <div><dt className="text-sm text-muted-foreground">Resolvido em</dt><dd>{formatDateTime(ticket.resolvedAt)}</dd></div>
                    )}
                    {ticket.estimatedHours && (
                      <div><dt className="text-sm text-muted-foreground">Horas Estimadas</dt><dd>{ticket.estimatedHours}h</dd></div>
                    )}
                    {ticket.quotedPrice && (
                      <div><dt className="text-sm text-muted-foreground">Valor Orçado</dt><dd className="font-bold text-green-400">{formatCurrency(Number(ticket.quotedPrice))}</dd></div>
                    )}
                  </dl>

                  <Separator />

                  <div>
                    <dt className="text-sm text-muted-foreground mb-1">Descrição</dt>
                    <dd className="whitespace-pre-wrap">{ticket.description}</dd>
                  </div>

                  {ticket.resolution && (
                    <div className="p-4 rounded-lg bg-green-50 border border-green-100">
                      <dt className="text-sm text-muted-foreground mb-1">Resolução</dt>
                      <dd className="whitespace-pre-wrap">{ticket.resolution}</dd>
                    </div>
                  )}
                </CardContent>
              </Card>

              {/* Client Info */}
              <Card>
                <CardHeader><CardTitle className="flex items-center gap-2"><User className="h-5 w-5" /> Cliente</CardTitle></CardHeader>
                <CardContent>
                  <div className="flex items-center gap-4">
                    <Avatar className="h-12 w-12"><AvatarFallback>{ticket.client.name.charAt(0).toUpperCase()}</AvatarFallback></Avatar>
                    <div>
                      <p className="font-semibold">{ticket.client.name}</p>
                      <p className="text-sm text-muted-foreground">{ticket.client.email}</p>
                      {ticket.client.company && <p className="text-sm text-muted-foreground">{ticket.client.company}</p>}
                      {ticket.client.phone && <p className="text-sm text-muted-foreground">{ticket.client.phone}</p>}
                    </div>
                    <Button variant="outline" size="sm" className="ml-auto" onClick={() => router.push(`/dashboard/clients/${ticket.client.id}`)}>Ver Perfil</Button>
                  </div>
                </CardContent>
              </Card>

              {/* Project Info */}
              {ticket.project && (
                <Card>
                  <CardHeader><CardTitle className="flex items-center gap-2"><TicketCheck className="h-5 w-5" /> Projeto</CardTitle></CardHeader>
                  <CardContent>
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="font-semibold">{ticket.project.name}</p>
                        <p className="text-sm text-muted-foreground">{ticket.project.type}</p>
                      </div>
                      <Button variant="outline" size="sm" onClick={() => router.push(`/dashboard/projects/${ticket.project.id}`)}>Ver Projeto</Button>
                    </div>
                  </CardContent>
                </Card>
              )}

              {/* Assigned To */}
              {ticket.assignedTo && (
                <Card>
                  <CardHeader><CardTitle className="flex items-center gap-2"><Shield className="h-5 w-5" /> Responsável</CardTitle></CardHeader>
                  <CardContent>
                    <div className="flex items-center gap-4">
                      <Avatar className="h-10 w-10"><AvatarImage src={ticket.assignedTo.avatarUrl} alt={ticket.assignedTo.name} /><AvatarFallback>{ticket.assignedTo.name.charAt(0).toUpperCase()}</AvatarFallback></Avatar>
                      <div>
                        <p className="font-semibold">{ticket.assignedTo.name}</p>
                        <p className="text-sm text-muted-foreground">{ticket.assignedTo.email}</p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              )}
            </TabsContent>

            {/* Attachments Tab */}
            <TabsContent value="attachments" className="space-y-4">
              <Card>
                <CardHeader className="flex flex-row items-center justify-between">
                  <CardTitle>Anexos ({ticket.attachments.length})</CardTitle>
                  <label className="cursor-pointer">
                    <input type="file" multiple onChange={handleFileUpload} className="sr-only" disabled={uploading} />
                    <Button variant="outline" disabled={uploading}><Paperclip className="mr-2 h-4 w-4" /> {uploading ? "Enviando..." : "Adicionar Arquivo"}</Button>
                  </label>
                </CardHeader>
                <CardContent>
                  {ticket.attachments.length === 0 ? (
                    <p className="text-muted-foreground text-center py-8">Nenhum anexo</p>
                  ) : (
                    <div className="grid gap-4 sm:grid-cols-2">
                      {ticket.attachments.map((att) => (
                        <div key={att.id} className="flex items-center gap-3 p-4 rounded-lg border">
                          <div className="p-2 rounded-lg bg-muted">
                            <FileText className="h-5 w-5" />
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="font-medium truncate">{att.fileName}</p>
                            <p className="text-sm text-muted-foreground">{formatFileSize(att.fileSize)} • {att.mimeType}</p>
                          </div>
                          <div className="flex items-center gap-2">
                            <Button variant="outline" size="icon" asChild><a href={att.fileUrl} target="_blank" rel="noopener noreferrer"><Download className="h-4 w-4" /></a></Button>
                            <Button variant="outline" size="icon" asChild><a href={att.fileUrl} download={att.fileName}><Download className="h-4 w-4" /></a></Button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        </div>

        {/* Sidebar - Actions & Info */}
        <div className="space-y-4">
          {/* Quick Actions */}
          <Card>
            <CardHeader><CardTitle>Ações Rápidas</CardTitle></CardHeader>
            <CardContent className="space-y-2">
              <Button className="w-full justify-start" variant="outline" onClick={() => setStatusDialogOpen(true)}>
                <CheckCircle className="mr-2 h-4 w-4" />
                Alterar Status
              </Button>
              {ticket.status === "IN_ANALYSIS" && (
                <Button className="w-full justify-start" variant="outline" onClick={() => setQuoteDialogOpen(true)}>
                  <DollarSign className="mr-2 h-4 w-4" />
                  Enviar Orçamento
                </Button>
              )}
              {ticket.status === "AWAITING_QUOTE" && (
                <Button className="w-full justify-start" onClick={() => handleStatusChange("AWAITING_CLIENT_APPROVAL")}>
                  <MessageSquare className="mr-2 h-4 w-4" />
                  Enviar para Aprovação
                </Button>
              )}
              <Button className="w-full justify-start" variant="outline" onClick={() => router.push(`/dashboard/support/${ticketId}/edit`)}>
                <Edit className="mr-2 h-4 w-4" />
                Editar Chamado
              </Button>
            </CardContent>
          </Card>

          {/* Status Actions */}
          <Card>
            <CardHeader><CardTitle>Fluxo de Status</CardTitle></CardHeader>
            <CardContent className="space-y-2">
              {statusFlow.slice(Math.max(0, currentStatusIndex - 1), currentStatusIndex + 3).map((status, index) => {
                const actualIndex = statusFlow.indexOf(status);
                const isCurrent = actualIndex === currentStatusIndex;
                const isPast = actualIndex < currentStatusIndex;
                const isFuture = actualIndex > currentStatusIndex;

                return (
                  <button
                    key={status}
                    onClick={() => handleStatusChange(status)}
                    disabled={isCurrent || isFuture}
                    className={cn(
                      "w-full text-left p-3 rounded-lg border transition-colors flex items-center gap-3",
                      isCurrent ? "bg-primary/5 border-primary text-primary" :
                      isPast ? "bg-green-50 border-green-200 text-green-700" :
                      "hover:bg-muted/50"
                    )}
                  >
                    <div className={cn("w-8 h-8 rounded-full flex items-center justify-center text-sm font-medium", isCurrent ? "bg-primary text-primary-foreground" : isPast ? "bg-green-400 text-white" : "bg-muted text-muted-foreground")}>
                      {isPast ? <CheckCircle className="h-5 w-5" /> : actualIndex + 1}
                    </div>
                    <span className="text-sm">{statusLabels[status] || status}</span>
                    {isCurrent && <span className="ml-auto text-xs text-primary font-medium">Atual</span>}
                  </button>
                );
              })}
            </CardContent>
          </Card>

          {/* Related Items */}
          {ticket.changeRequests && ticket.changeRequests.length > 0 && (
            <Card>
              <CardHeader><CardTitle>Solicitações de Alteração ({ticket.changeRequests.length})</CardTitle></CardHeader>
              <CardContent className="space-y-2">
                {ticket.changeRequests.map((cr: any) => (
                  <div key={cr.id} className="p-3 rounded-lg border">
                    <p className="font-medium">{cr.title}</p>
                    <p className="text-sm text-muted-foreground">{cr.status}</p>
                    {cr.quotedPrice && <p className="text-sm font-bold text-green-400">Orçado: {formatCurrency(Number(cr.quotedPrice))}</p>}
                  </div>
                ))}
              </CardContent>
            </Card>
          )}
        </div>
      </div>

      {/* Status Change Dialog */}
      <Dialog open={statusDialogOpen} onOpenChange={setStatusDialogOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>Alterar Status</DialogTitle></DialogHeader>
          <p className="py-2">Status atual: <strong>{statusLabels[ticket.status]}</strong></p>
          <div className="space-y-2">
            {statusFlow.filter(s => s !== ticket.status).map((status) => (
              <Button
                key={status}
                variant="outline"
                className="w-full justify-start"
                onClick={() => handleStatusChange(status)}
              >
                {statusLabels[status]}
              </Button>
            ))}
          </div>
        </DialogContent>
      </Dialog>

      {/* Quote Dialog */}
      <Dialog open={quoteDialogOpen} onOpenChange={setQuoteDialogOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader><DialogTitle>Enviar Orçamento</DialogTitle></DialogHeader>
          <form onSubmit={handleQuoteSubmit}>
            <div className="grid gap-4 py-4">
              <div className="grid gap-2 sm:grid-cols-2">
                <div className="grid gap-2"><Label htmlFor="estimatedHours">Horas Estimadas</Label><Input id="estimatedHours" type="number" step="0.5" value={quoteForm.estimatedHours} onChange={(e) => setQuoteForm({...quoteForm, estimatedHours: e.target.value})} /></div>
                <div className="grid gap-2"><Label htmlFor="quotedPrice">Valor (R$)</Label><Input id="quotedPrice" type="number" step="0.01" value={quoteForm.quotedPrice} onChange={(e) => setQuoteForm({...quoteForm, quotedPrice: e.target.value})} required /></div>
              </div>
              <div className="grid gap-2"><Label htmlFor="description">Descrição do Orçamento</Label><Textarea id="description" value={quoteForm.description} onChange={(e) => setQuoteForm({...quoteForm, description: e.target.value})} rows={4} placeholder="Detalhe o que está incluído no orçamento..." /></div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setQuoteDialogOpen(false)}>Cancelar</Button>
              <Button type="submit">Enviar Orçamento</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return bytes + " B";
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + " KB";
  return (bytes / (1024 * 1024)).toFixed(1) + " MB";
}

import { FileText, Users } from "lucide-react";