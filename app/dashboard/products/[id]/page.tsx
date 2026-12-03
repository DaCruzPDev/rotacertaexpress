"use client";

import { useState, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { cn, formatCurrency, getStatusColor } from "@/lib/utils";
import {
  Edit,
  Trash2,
  Plus,
  ExternalLink,
  Globe,
  Package,
  Loader2,
  Image,
  FileText,
  Tag,
  DollarSign,
  Eye,
  MoreHorizontal,
} from "lucide-react";
import { DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator } from "@/components/ui/dropdown-menu";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectTrigger, SelectContent, SelectItem } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";

interface Product {
  id: string;
  name: string;
  slug: string;
  category: string;
  description?: string;
  shortDescription?: string;
  features?: string[];
  gallery?: string[];
  demoUrl?: string;
  pricingModel: string;
  published: boolean;
  sortOrder: number;
  metaTitle?: string;
  metaDescription?: string;
  createdAt: string;
  updatedAt: string;
  _count: { plans: number; orders: number };
  plans?: any[];
}

export default function ProductDetailPage() {
  const params = useParams();
  const router = useRouter();
  const productId = params.id as string;

  const [product, setProduct] = useState<Product | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState("overview");
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [formData, setFormData] = useState({
    name: "",
    slug: "",
    category: "SAAS",
    description: "",
    shortDescription: "",
    pricingModel: "RECURRING",
    published: false,
    sortOrder: 0,
    metaTitle: "",
    metaDescription: "",
  });

  useEffect(() => {
    fetchProduct();
  }, [productId]);

  const fetchProduct = async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/products/${productId}`);
      if (res.ok) {
        const data = await res.json();
        setProduct(data);
        setFormData({
          name: data.name,
          slug: data.slug,
          category: data.category,
          description: data.description || "",
          shortDescription: data.shortDescription || "",
          pricingModel: data.pricingModel,
          published: data.published,
          sortOrder: data.sortOrder,
          metaTitle: data.metaTitle || "",
          metaDescription: data.metaDescription || "",
        });
      }
    } catch (error) {
      console.error("Error fetching product:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await fetch(`/api/products/${productId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData),
      });
      if (res.ok) {
        setEditDialogOpen(false);
        fetchProduct();
      }
    } catch (error) {
      alert("Erro ao atualizar produto");
    }
  };

  const handleDelete = async () => {
    try {
      const res = await fetch(`/api/products/${productId}`, { method: "DELETE" });
      if (res.ok) {
        router.push("/dashboard/products");
      }
    } catch (error) {
      alert("Erro ao excluir produto");
    }
  };

  const handleTogglePublish = async () => {
    try {
      const res = await fetch(`/api/products/${productId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ published: !product?.published }),
      });
      if (res.ok) {
        fetchProduct();
      }
    } catch (error) {
      alert("Erro ao alterar status");
    }
  };

  if (loading) {
    return <div className="flex items-center justify-center h-64"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>;
  }

  if (!product) {
    return (
      <div className="text-center py-12">
        <h2 className="text-xl font-semibold">Produto não encontrado</h2>
        <Button onClick={() => router.push("/dashboard/products")} variant="outline" className="mt-4">Voltar</Button>
      </div>
    );
  }

  const categoryLabels: Record<string, string> = {
    SAAS: "SaaS", MOBILE_APP: "App Mobile", WEBSITE: "Site", WEB_SYSTEM: "Sistema Web",
    CUSTOM_PLATFORM: "Plataforma Custom", MANAGEMENT_SYSTEM: "Sistema Gestão", OTHER: "Outro",
  };

  const pricingLabels: Record<string, string> = {
    FREE: "Gratuito", ONE_TIME: "Pagamento Único", RECURRING: "Recorrente",
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-center gap-4">
          <Button variant="outline" onClick={() => router.back()}><ExternalLink className="mr-2 h-4 w-4" /> Voltar</Button>
          <div>
            <h1 className="text-3xl font-bold tracking-tight">{product.name}</h1>
            <p className="text-muted-foreground">{categoryLabels[product.category] || product.category} • {pricingLabels[product.pricingModel] || product.pricingModel}</p>
          </div>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <Badge variant={product.published ? "success" : "secondary"}>
            {product.published ? "Publicado" : "Rascunho"}
          </Badge>
          <Button variant="outline" size="sm" onClick={handleTogglePublish}>
            {product.published ? "Despublicar" : "Publicar"}
          </Button>
          <DropdownMenu>
            <DropdownMenuTrigger asChild><Button variant="outline"><MoreHorizontal className="mr-2 h-4 w-4" /> Ações</Button></DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuLabel>Gerenciar</DropdownMenuLabel>
              <DropdownMenuItem onClick={() => setEditDialogOpen(true)}><Edit className="mr-2 h-4 w-4" /> Editar</DropdownMenuItem>
              <DropdownMenuItem onClick={() => router.push(`/dashboard/plans?productId=${product.id}`)}><Package className="mr-2 h-4 w-4" /> Gerenciar planos</DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={() => setDeleteDialogOpen(true)} className="text-destructive"><Trash2 className="mr-2 h-4 w-4" /> Excluir</DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>

      {/* Quick Stats */}
      <div className="grid gap-4 md:grid-cols-4">
        <Card><CardContent className="p-6"><p className="text-sm text-muted-foreground">Planos</p><p className="text-2xl font-bold">{product._count.plans}</p></CardContent></Card>
        <Card><CardContent className="p-6"><p className="text-sm text-muted-foreground">Pedidos</p><p className="text-2xl font-bold">{product._count.orders}</p></CardContent></Card>
        <Card><CardContent className="p-6"><p className="text-sm text-muted-foreground">Ordem</p><p className="text-2xl font-bold">{product.sortOrder}</p></CardContent></Card>
        <Card><CardContent className="p-6"><p className="text-sm text-muted-foreground">Criado em</p><p className="text-sm font-bold">{new Date(product.createdAt).toLocaleDateString("pt-BR")}</p></CardContent></Card>
      </div>

      {/* Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-4">
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="overview">Visão Geral</TabsTrigger>
          <TabsTrigger value="plans">Planos</TabsTrigger>
          <TabsTrigger value="media">Mídia & SEO</TabsTrigger>
          <TabsTrigger value="store">Visualizar na Loja</TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="space-y-6">
          <div className="grid gap-6 lg:grid-cols-2">
            <Card>
              <CardHeader><CardTitle className="flex items-center gap-2"><Tag className="h-5 w-5" /> Informações</CardTitle></CardHeader>
              <CardContent className="space-y-4">
                <div className="grid gap-2 sm:grid-cols-2">
                  <div><Label className="text-xs text-muted-foreground">Nome</Label><p className="font-medium">{product.name}</p></div>
                  <div><Label className="text-xs text-muted-foreground">Slug</Label><p className="font-medium font-mono text-sm">{product.slug}</p></div>
                  <div><Label className="text-xs text-muted-foreground">Categoria</Label><Badge variant="outline">{categoryLabels[product.category]}</Badge></div>
                  <div><Label className="text-xs text-muted-foreground">Modelo de Preço</Label><Badge variant="secondary">{pricingLabels[product.pricingModel]}</Badge></div>
                  <div><Label className="text-xs text-muted-foreground">Status</Label><Badge variant={product.published ? "success" : "secondary"}>{product.published ? "Publicado" : "Rascunho"}</Badge></div>
                  <div><Label className="text-xs text-muted-foreground">Ordem</Label><p className="font-medium">{product.sortOrder}</p></div>
                </div>
                {product.shortDescription && <div><Label className="text-xs text-muted-foreground">Descrição Curta</Label><p className="mt-1">{product.shortDescription}</p></div>}
                {product.description && <div><Label className="text-xs text-muted-foreground">Descrição Completa</Label><p className="mt-1">{product.description}</p></div>}
              </CardContent>
            </Card>

            <Card>
              <CardHeader><CardTitle className="flex items-center gap-2"><DollarSign className="h-5 w-5" /> Planos ({product._count.plans})</CardTitle></CardHeader>
              <CardContent>
                {product.plans && product.plans.length > 0 ? (
                  <Table>
                    <TableHeader><TableRow><TableHead>Plano</TableHead><TableHead>Preço</TableHead><TableHead>Período</TableHead><TableHead>Limite</TableHead><TableHead>Status</TableHead></TableRow></TableHeader>
                    <TableBody>
                      {product.plans.map((plan: any) => (
                        <TableRow key={plan.id}>
                          <TableCell>{plan.name}</TableCell>
                          <TableCell>{formatCurrency(Number(plan.price))}</TableCell>
                          <TableCell>{plan.period}</TableCell>
                          <TableCell>{plan.userLimit ? `${plan.userLimit} usuários` : "Ilimitado"}</TableCell>
                          <TableCell><Badge variant={plan.isActive ? "success" : "secondary"}>{plan.isActive ? "Ativo" : "Inativo"}</Badge></TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                ) : (
                  <div className="text-center py-8 text-muted-foreground"><Package className="mx-auto h-10 w-10 mb-2" /><p>Nenhum plano cadastrado</p><Button className="mt-4" asChild><a href={`/dashboard/plans/new?productId=${product.id}`}><Plus className="mr-2 h-4 w-4" /> Criar primeiro plano</a></Button></div>
                )}
              </CardContent>
            </Card>
          </div>

          {product.features && product.features.length > 0 && (
            <Card>
              <CardHeader><CardTitle className="flex items-center gap-2"><CheckCheck className="h-5 w-5" /> Funcionalidades</CardTitle></CardHeader>
              <CardContent>
                <div className="flex flex-wrap gap-2">{product.features.map((f, i) => <Badge key={i} variant="outline">{f}</Badge>)}</div>
              </CardContent>
            </Card>
          )}
        </TabsContent>

        <TabsContent value="plans">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle>Planos do Produto</CardTitle>
              <Button asChild><a href={`/dashboard/plans/new?productId=${product.id}`}><Plus className="mr-2 h-4 w-4" /> Novo Plano</a></Button>
            </CardHeader>
            <CardContent>
              {product.plans && product.plans.length > 0 ? (
                <Table>
                  <TableHeader><TableRow><TableHead>Nome</TableHead><TableHead>Descrição</TableHead><TableHead>Preço</TableHead><TableHead>Período</TableHead><TableHead>Setup</TableHead><TableHead>Usuários</TableHead><TableHead>Trial</TableHead><TableHead>Status</TableHead><TableHead className="w-40">Ações</TableHead></TableRow></TableHeader>
                  <TableBody>
                    {product.plans.map((plan: any) => (
                      <TableRow key={plan.id}>
                        <TableCell className="font-medium">{plan.name}</TableCell>
                        <TableCell className="text-sm text-muted-foreground max-w-xs truncate">{plan.description || "—"}</TableCell>
                        <TableCell>{formatCurrency(Number(plan.price))}</TableCell>
                        <TableCell>{plan.period}</TableCell>
                        <TableCell>{formatCurrency(Number(plan.setupFee))}</TableCell>
                        <TableCell>{plan.userLimit ? `${plan.userLimit}` : "∞"}</TableCell>
                        <TableCell>{plan.trialDays > 0 ? `${plan.trialDays} dias` : "Sem trial"}</TableCell>
                        <TableCell><Badge variant={plan.isActive ? "success" : "secondary"}>{plan.isActive ? "Ativo" : "Inativo"}</Badge></TableCell>
                        <TableCell>
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild><Button variant="ghost" size="icon"><MoreHorizontal className="h-4 w-4" /></Button></DropdownMenuTrigger>
                            <DropdownMenuContent align="end">
                              <DropdownMenuItem onClick={() => router.push(`/dashboard/plans/${plan.id}`)}><Eye className="mr-2 h-4 w-4" /> Ver</DropdownMenuItem>
                              <DropdownMenuItem onClick={() => router.push(`/dashboard/plans/${plan.id}/edit`)}><Edit className="mr-2 h-4 w-4" /> Editar</DropdownMenuItem>
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              ) : (
                <div className="text-center py-8 text-muted-foreground"><Package className="mx-auto h-10 w-10 mb-2" /><p>Nenhum plano</p></div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="media" className="space-y-6">
          <div className="grid gap-6 lg:grid-cols-2">
            <Card>
              <CardHeader><CardTitle className="flex items-center gap-2"><Image className="h-5 w-5" /> Galeria</CardTitle></CardHeader>
              <CardContent>
                {product.gallery && product.gallery.length > 0 ? (
                  <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    {product.gallery.map((img: string, i: number) => (
                      <div key={i} className="relative aspect-video rounded-lg overflow-hidden border">
                        <img src={img} alt={`${product.name} ${i + 1}`} className="w-full h-full object-cover" />
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-muted-foreground text-center py-8">Nenhuma imagem na galeria</p>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader><CardTitle className="flex items-center gap-2"><FileText className="h-5 w-5" /> SEO</CardTitle></CardHeader>
              <CardContent className="space-y-4">
                <div className="grid gap-2"><Label>Meta Title</Label><Input value={product.metaTitle || ""} disabled placeholder="Título para buscadores" /></div>
                <div className="grid gap-2"><Label>Meta Description</Label><Textarea value={product.metaDescription || ""} disabled rows={3} placeholder="Descrição para buscadores" /></div>
                <div className="grid gap-2"><Label>Demo URL</Label><Input value={product.demoUrl || ""} disabled type="url" placeholder="https://demo.seuproduto.com" /></div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="store">
          <Card>
            <CardHeader><CardTitle className="flex items-center gap-2"><Globe className="h-5 w-5" /> Página na Loja</CardTitle></CardHeader>
            <CardContent className="text-center py-12">
              {product.published ? (
                <>
                  <p className="text-muted-foreground mb-4">Este produto está publicado e visível na loja pública.</p>
                  <Button asChild><a href={`/store/${product.slug}`} target="_blank"><ExternalLink className="mr-2 h-4 w-4" /> Ver na Loja</a></Button>
                </>
              ) : (
                <>
                  <Globe className="mx-auto h-12 w-12 text-muted-foreground/50 mb-4" />
                  <p className="text-muted-foreground mb-4">Este produto não está publicado na loja.</p>
                  <Button onClick={handleTogglePublish}>Publicar na Loja</Button>
                </>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Edit Dialog */}
      <Dialog open={editDialogOpen} onOpenChange={setEditDialogOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader><DialogTitle>Editar Produto</DialogTitle></DialogHeader>
          <form onSubmit={handleEdit}>
            <div className="grid gap-4 py-4">
              <div className="grid gap-2 sm:grid-cols-2">
                <div className="grid gap-2"><Label htmlFor="name">Nome *</Label><Input id="name" value={formData.name} onChange={(e) => setFormData({...formData, name: e.target.value})} required /></div>
                <div className="grid gap-2"><Label htmlFor="slug">Slug *</Label><Input id="slug" value={formData.slug} onChange={(e) => setFormData({...formData, slug: e.target.value})} required /></div>
                <div className="grid gap-2"><Label htmlFor="category">Categoria *</Label><Select value={formData.category} onValueChange={(v) => setFormData({...formData, category: v})}><SelectTrigger><SelectContent><SelectItem value="SAAS">SaaS</SelectItem><SelectItem value="MOBILE_APP">App Mobile</SelectItem><SelectItem value="WEBSITE">Site</SelectItem><SelectItem value="WEB_SYSTEM">Sistema Web</SelectItem><SelectItem value="CUSTOM_PLATFORM">Plataforma Custom</SelectItem><SelectItem value="MANAGEMENT_SYSTEM">Sistema Gestão</SelectItem><SelectItem value="OTHER">Outro</SelectItem></SelectContent></SelectTrigger></Select></div>
                <div className="grid gap-2"><Label htmlFor="pricingModel">Modelo de Preço *</Label><Select value={formData.pricingModel} onValueChange={(v) => setFormData({...formData, pricingModel: v})}><SelectTrigger><SelectContent><SelectItem value="FREE">Gratuito</SelectItem><SelectItem value="ONE_TIME">Pagamento Único</SelectItem><SelectItem value="RECURRING">Recorrente</SelectItem></SelectContent></SelectTrigger></Select></div>
                <div className="grid gap-2"><Label htmlFor="published">Publicado</Label><Select value={formData.published ? "true" : "false"} onValueChange={(v) => setFormData({...formData, published: v === "true"})}><SelectTrigger><SelectContent><SelectItem value="true">Sim</SelectItem><SelectItem value="false">Não</SelectItem></SelectContent></SelectTrigger></Select></div>
                <div className="grid gap-2"><Label htmlFor="sortOrder">Ordem</Label><Input id="sortOrder" type="number" value={formData.sortOrder} onChange={(e) => setFormData({...formData, sortOrder: parseInt(e.target.value) || 0})} /></div>
              </div>
              <div className="grid gap-2"><Label htmlFor="shortDescription">Descrição Curta</Label><Textarea id="shortDescription" value={formData.shortDescription} onChange={(e) => setFormData({...formData, shortDescription: e.target.value})} rows={2} maxLength={500} /></div>
              <div className="grid gap-2"><Label htmlFor="description">Descrição Completa</Label><Textarea id="description" value={formData.description} onChange={(e) => setFormData({...formData, description: e.target.value})} rows={4} /></div>
              <div className="grid gap-2"><Label htmlFor="metaTitle">Meta Title (SEO)</Label><Input id="metaTitle" value={formData.metaTitle} onChange={(e) => setFormData({...formData, metaTitle: e.target.value})} /></div>
              <div className="grid gap-2"><Label htmlFor="metaDescription">Meta Description (SEO)</Label><Textarea id="metaDescription" value={formData.metaDescription} onChange={(e) => setFormData({...formData, metaDescription: e.target.value})} rows={2} /></div>
              <div className="grid gap-2"><Label htmlFor="demoUrl">Demo URL</Label><Input id="demoUrl" type="url" value={formData.demoUrl} onChange={(e) => setFormData({...formData, demoUrl: e.target.value})} /></div>
            </div>
            <DialogFooter><Button variant="outline" onClick={() => setEditDialogOpen(false)}>Cancelar</Button><Button type="submit">Salvar</Button></DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <DialogContent><DialogHeader><DialogTitle>Excluir Produto</DialogTitle></DialogHeader><p className="py-4">Tem certeza que deseja excluir "{product.name}"?</p><DialogFooter><Button variant="outline" onClick={() => setDeleteDialogOpen(false)}>Cancelar</Button><Button variant="destructive" onClick={handleDelete}>Excluir</Button></DialogFooter></DialogContent>
      </Dialog>
    </div>
  );
}

import { CheckCheck, ExternalLink } from "lucide-react";