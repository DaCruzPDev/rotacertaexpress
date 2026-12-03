"use client";

import { useState, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { cn, formatCurrency, formatDate, getStatusColor } from "@/lib/utils";
import {
  Edit,
  Trash2,
  Plus,
  ExternalLink,
  Package,
  Loader2,
  DollarSign,
  Users,
  Clock,
  CheckCheck,
  XCircle,
  MoreHorizontal,
} from "lucide-react";
import { DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator } from "@/components/ui/dropdown-menu";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectTrigger, SelectContent, SelectItem } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";

interface Plan {
  id: string;
  name: string;
  description?: string;
  price: number;
  period: string;
  setupFee: number;
  userLimit?: number;
  trialDays: number;
  toleranceDays: number;
  features?: string[];
  blockedFeatures?: string[];
  isActive: boolean;
  sortOrder: number;
  product: { id: string; name: string; slug: string; category: string };
  _count: { subscriptions: number };
  subscriptions?: any[];
}

export default function PlanDetailPage() {
  const params = useParams();
  const router = useRouter();
  const planId = params.id as string;

  const [plan, setPlan] = useState<Plan | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState("overview");
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [formData, setFormData] = useState({
    name: "",
    description: "",
    price: 0,
    period: "MONTHLY",
    setupFee: 0,
    userLimit: "",
    trialDays: 0,
    toleranceDays: 3,
    features: "",
    blockedFeatures: "",
    isActive: true,
    sortOrder: 0,
  });

  useEffect(() => {
    fetchPlan();
  }, [planId]);

  const fetchPlan = async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/plans/${planId}`);
      if (res.ok) {
        const data = await res.json();
        setPlan(data);
        setFormData({
          name: data.name,
          description: data.description || "",
          price: Number(data.price),
          period: data.period,
          setupFee: Number(data.setupFee),
          userLimit: data.userLimit?.toString() || "",
          trialDays: data.trialDays,
          toleranceDays: data.toleranceDays,
          features: data.features?.join("\n") || "",
          blockedFeatures: data.blockedFeatures?.join("\n") || "",
          isActive: data.isActive,
          sortOrder: data.sortOrder,
        });
      }
    } catch (error) {
      console.error("Error fetching plan:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await fetch(`/api/plans/${planId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...formData,
          userLimit: formData.userLimit ? parseInt(formData.userLimit) : null,
          features: formData.features.split("\n").filter(f => f.trim()),
          blockedFeatures: formData.blockedFeatures.split("\n").filter(f => f.trim()),
        }),
      });
      if (res.ok) {
        setEditDialogOpen(false);
        fetchPlan();
      }
    } catch (error) {
      alert("Erro ao atualizar plano");
    }
  };

  const handleDelete = async () => {
    try {
      const res = await fetch(`/api/plans/${planId}`, { method: "DELETE" });
      if (res.ok) {
        router.push("/dashboard/plans");
      }
    } catch (error) {
      alert("Erro ao excluir plano");
    }
  };

  if (loading) return <div className="flex items-center justify-center h-64"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>;
  if (!plan) return <div className="text-center py-12"><h2 className="text-xl font-semibold">Plano não encontrado</h2><Button onClick={() => router.push("/dashboard/plans")} variant="outline" className="mt-4">Voltar</Button></div>;

  const periodLabels: Record<string, string> = { MONTHLY: "Mensal", QUARTERLY: "Trimestral", SEMI_ANNUAL: "Semestral", ANNUAL: "Anual" };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-center gap-4">
          <Button variant="outline" onClick={() => router.back()}><ExternalLink className="mr-2 h-4 w-4" /> Voltar</Button>
          <div>
            <h1 className="text-3xl font-bold tracking-tight">{plan.name}</h1>
            <p className="text-muted-foreground">{plan.product.name} • {periodLabels[plan.period]} • {plan.isActive ? "Ativo" : "Inativo"}</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Badge variant={plan.isActive ? "success" : "secondary"}>{plan.isActive ? "Ativo" : "Inativo"}</Badge>
          <DropdownMenu>
            <DropdownMenuTrigger asChild><Button variant="outline"><MoreHorizontal className="mr-2 h-4 w-4" /> Ações</Button></DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuLabel>Gerenciar</DropdownMenuLabel>
              <DropdownMenuItem onClick={() => setEditDialogOpen(true)}><Edit className="mr-2 h-4 w-4" /> Editar</DropdownMenuItem>
              <DropdownMenuItem onClick={() => router.push(`/dashboard/products/${plan.product.id}`)}><Package className="mr-2 h-4 w-4" /> Ver produto</DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={() => setDeleteDialogOpen(true)} className="text-destructive"><Trash2 className="mr-2 h-4 w-4" /> Excluir</DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-4">
        <Card><CardContent className="p-6"><p className="text-sm text-muted-foreground">Preço</p><p className="text-2xl font-bold">{formatCurrency(plan.price)}</p></CardContent></Card>
        <Card><CardContent className="p-6"><p className="text-sm text-muted-foreground">Setup</p><p className="text-2xl font-bold">{formatCurrency(plan.setupFee)}</p></CardContent></Card>
        <Card><CardContent className="p-6"><p className="text-sm text-muted-foreground">Usuários</p><p className="text-2xl font-bold">{plan.userLimit ? plan.userLimit : "∞"}</p></CardContent></Card>
        <Card><CardContent className="p-6"><p className="text-sm text-muted-foreground">Assinaturas</p><p className="text-2xl font-bold">{plan._count.subscriptions}</p></CardContent></Card>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-4">
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="overview">Visão Geral</TabsTrigger>
          <TabsTrigger value="features">Recursos</TabsTrigger>
          <TabsTrigger value="subscriptions">Assinaturas</TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="space-y-6">
          <div className="grid gap-6 lg:grid-cols-2">
            <Card>
              <CardHeader><CardTitle className="flex items-center gap-2"><Package className="h-5 w-5" /> Detalhes do Plano</CardTitle></CardHeader>
              <CardContent className="space-y-4">
                <div className="grid gap-2 sm:grid-cols-2">
                  <div><Label className="text-xs text-muted-foreground">Nome</Label><p className="font-medium">{plan.name}</p></div>
                  <div><Label className="text-xs text-muted-foreground">Produto</Label><Button variant="ghost" size="sm" className="h-8 w-auto p-0" onClick={() => router.push(`/dashboard/products/${plan.product.id}`)}>{plan.product.name}</Button></div>
                  <div><Label className="text-xs text-muted-foreground">Preço</Label><p className="font-bold text-lg">{formatCurrency(plan.price)}</p></div>
                  <div><Label className="text-xs text-muted-foreground">Taxa Setup</Label><p className="font-medium">{formatCurrency(plan.setupFee)}</p></div>
                  <div><Label className="text-xs text-muted-foreground">Período</Label><Badge variant="outline">{periodLabels[plan.period]}</Badge></div>
                  <div><Label className="text-xs text-muted-foreground">Limite Usuários</Label><p className="font-medium">{plan.userLimit ? `${plan.userLimit} usuários` : "Ilimitado"}</p></div>
                  <div><Label className="text-xs text-muted-foreground">Trial</Label><p className="font-medium">{plan.trialDays > 0 ? `${plan.trialDays} dias` : "Sem trial"}</p></div>
                  <div><Label className="text-xs text-muted-foreground">Tolerância</Label><p className="font-medium">{plan.toleranceDays} dias</p></div>
                  <div><Label className="text-xs text-muted-foreground">Status</Label><Badge variant={plan.isActive ? "success" : "secondary"}>{plan.isActive ? "Ativo" : "Inativo"}</Badge></div>
                  <div><Label className="text-xs text-muted-foreground">Ordem</Label><p className="font-medium">{plan.sortOrder}</p></div>
                </div>
                {plan.description && <div><Label className="text-xs text-muted-foreground">Descrição</Label><p className="mt-1">{plan.description}</p></div>}
              </CardContent>
            </Card>

            <Card>
              <CardHeader><CardTitle className="flex items-center gap-2"><DollarSign className="h-5 w-5" /> Resumo Financeiro</CardTitle></CardHeader>
              <CardContent className="space-y-4">
                <div className="p-4 rounded-lg border">
                  <p className="text-sm text-muted-foreground">Receita Mensal (MRR)</p>
                  <p className="text-2xl font-bold">{formatCurrency(plan.price * plan._count.subscriptions)}</p>
                </div>
                <div className="p-4 rounded-lg border">
                  <p className="text-sm text-muted-foreground">Receita Anual (ARR)</p>
                  <p className="text-2xl font-bold">{formatCurrency(plan.price * plan._count.subscriptions * 12)}</p>
                </div>
                <div className="p-4 rounded-lg border">
                  <p className="text-sm text-muted-foreground">Setup Fees Pendentes</p>
                  <p className="text-2xl font-bold">{formatCurrency(plan.setupFee * plan._count.subscriptions)}</p>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="features" className="space-y-6">
          <div className="grid gap-6 lg:grid-cols-2">
            <Card>
              <CardHeader><CardTitle className="flex items-center gap-2"><CheckCheck className="h-5 w-5" /> Recursos Incluídos</CardTitle></CardHeader>
              <CardContent>
                {plan.features && plan.features.length > 0 ? (
                  <ul className="space-y-2">
                    {plan.features.map((feature, i) => (
                      <li key={i} className="flex items-center gap-2 text-sm"><CheckCheck className="h-4 w-4 text-green-400" />{feature}</li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-muted-foreground text-center py-8">Nenhum recurso cadastrado</p>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader><CardTitle className="flex items-center gap-2"><XCircle className="h-5 w-5" /> Recursos Bloqueados</CardTitle></CardHeader>
              <CardContent>
                {plan.blockedFeatures && plan.blockedFeatures.length > 0 ? (
                  <ul className="space-y-2">
                    {plan.blockedFeatures.map((feature, i) => (
                      <li key={i} className="flex items-center gap-2 text-sm"><XCircle className="h-4 w-4 text-red-400" />{feature}</li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-muted-foreground text-center py-8">Nenhum recurso bloqueado</p>
                )}
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="subscriptions" className="space-y-6">
          <Card>
            <CardHeader><CardTitle>Assinaturas ({plan._count.subscriptions})</CardTitle></CardHeader>
            <CardContent>
              {plan.subscriptions && plan.subscriptions.length > 0 ? (
                <Table>
                  <TableHeader><TableRow><TableHead>Cliente</TableHead><TableHead>Status</TableHead><TableHead>Início</TableHead><TableHead>Fim</TableHead><TableHead>Ciclo</TableHead><TableHead>Ações</TableHead></TableRow></TableHeader>
                  <TableBody>
                    {plan.subscriptions.map((sub: any) => (
                      <TableRow key={sub.id}>
                        <TableCell>
                          <p className="font-medium">{sub.client?.name}</p>
                          <p className="text-sm text-muted-foreground">{sub.client?.email}</p>
                        </TableCell>
                        <TableCell><Badge variant={getStatusColor(sub.status) as any}>{sub.status}</Badge></TableCell>
                        <TableCell>{formatDate(sub.currentPeriodStart)}</TableCell>
                        <TableCell>{formatDate(sub.currentPeriodEnd)}</TableCell>
                        <TableCell>{sub.billingCycle}º</TableCell>
                        <TableCell>
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild><Button variant="ghost" size="icon"><MoreHorizontal className="h-4 w-4" /></Button></DropdownMenuTrigger>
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
                <p className="text-muted-foreground text-center py-8">Nenhuma assinatura ativa</p>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      <Dialog open={editDialogOpen} onOpenChange={setEditDialogOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader><DialogTitle>Editar Plano</DialogTitle></DialogHeader>
          <form onSubmit={handleEdit}>
            <div className="grid gap-4 py-4">
              <div className="grid gap-2 sm:grid-cols-2">
                <div className="grid gap-2"><Label htmlFor="name">Nome *</Label><Input id="name" value={formData.name} onChange={(e) => setFormData({...formData, name: e.target.value})} required /></div>
                <div className="grid gap-2"><Label htmlFor="price">Preço *</Label><Input id="price" type="number" step="0.01" value={formData.price} onChange={(e) => setFormData({...formData, price: parseFloat(e.target.value) || 0})} required /></div>
                <div className="grid gap-2"><Label htmlFor="setupFee">Taxa Setup</Label><Input id="setupFee" type="number" step="0.01" value={formData.setupFee} onChange={(e) => setFormData({...formData, setupFee: parseFloat(e.target.value) || 0})} /></div>
                <div className="grid gap-2"><Label htmlFor="period">Período *</Label><Select value={formData.period} onValueChange={(v) => setFormData({...formData, period: v})}><SelectTrigger><SelectContent><SelectItem value="MONTHLY">Mensal</SelectItem><SelectItem value="QUARTERLY">Trimestral</SelectItem><SelectItem value="SEMI_ANNUAL">Semestral</SelectItem><SelectItem value="ANNUAL">Anual</SelectItem></SelectContent></SelectTrigger></Select></div>
                <div className="grid gap-2"><Label htmlFor="userLimit">Limite Usuários</Label><Input id="userLimit" type="number" value={formData.userLimit} onChange={(e) => setFormData({...formData, userLimit: e.target.value})} placeholder="Vazio = ilimitado" /></div>
                <div className="grid gap-2"><Label htmlFor="trialDays">Dias Trial</Label><Input id="trialDays" type="number" value={formData.trialDays} onChange={(e) => setFormData({...formData, trialDays: parseInt(e.target.value) || 0})} /></div>
                <div className="grid gap-2"><Label htmlFor="toleranceDays">Dias Tolerância</Label><Input id="toleranceDays" type="number" value={formData.toleranceDays} onChange={(e) => setFormData({...formData, toleranceDays: parseInt(e.target.value) || 3})} /></div>
                <div className="grid gap-2"><Label htmlFor="sortOrder">Ordem</Label><Input id="sortOrder" type="number" value={formData.sortOrder} onChange={(e) => setFormData({...formData, sortOrder: parseInt(e.target.value) || 0})} /></div>
              </div>
              <div className="grid gap-2"><Label htmlFor="description">Descrição</Label><Textarea id="description" value={formData.description} onChange={(e) => setFormData({...formData, description: e.target.value})} rows={3} /></div>
              <div className="grid gap-2 sm:grid-cols-2">
                <div className="grid gap-2"><Label htmlFor="features">Recursos Incluídos (um por linha)</Label><Textarea id="features" value={formData.features} onChange={(e) => setFormData({...formData, features: e.target.value})} rows={5} /></div>
                <div className="grid gap-2"><Label htmlFor="blockedFeatures">Recursos Bloqueados (um por linha)</Label><Textarea id="blockedFeatures" value={formData.blockedFeatures} onChange={(e) => setFormData({...formData, blockedFeatures: e.target.value})} rows={5} /></div>
              </div>
              <div className="grid gap-2 sm:grid-cols-2">
                <div className="grid gap-2"><Label htmlFor="isActive">Ativo</Label><Select value={formData.isActive ? "true" : "false"} onValueChange={(v) => setFormData({...formData, isActive: v === "true"})}><SelectTrigger><SelectContent><SelectItem value="true">Sim</SelectItem><SelectItem value="false">Não</SelectItem></SelectContent></SelectTrigger></Select></div>
              </div>
            </div>
            <DialogFooter><Button variant="outline" onClick={() => setEditDialogOpen(false)}>Cancelar</Button><Button type="submit">Salvar</Button></DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <DialogContent><DialogHeader><DialogTitle>Excluir Plano</DialogTitle></DialogHeader><p className="py-4">Tem certeza que deseja excluir "{plan.name}"?</p><DialogFooter><Button variant="outline" onClick={() => setDeleteDialogOpen(false)}>Cancelar</Button><Button variant="destructive" onClick={handleDelete}>Excluir</Button></DialogFooter></DialogContent>
      </Dialog>
    </div>
  );
}

import { CheckCheck, XCircle, ExternalLink } from "lucide-react";