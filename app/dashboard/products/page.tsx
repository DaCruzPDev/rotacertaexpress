"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { cn, getStatusColor } from "@/lib/utils";
import {
  Plus,
  Search,
  MoreHorizontal,
  Edit,
  Trash2,
  Eye,
  Loader2,
  Globe,
  Package,
} from "lucide-react";
import { DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator } from "@/components/ui/dropdown-menu";
import { Select, SelectTrigger, SelectContent, SelectItem } from "@/components/ui/select";

interface Product {
  id: string;
  name: string;
  slug: string;
  category: string;
  shortDescription?: string;
  pricingModel: string;
  published: boolean;
  sortOrder: number;
  createdAt: string;
  _count: { plans: number; orders: number };
  plans?: any[];
}

export default function ProductsPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("");
  const [publishedFilter, setPublishedFilter] = useState("");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const router = useRouter();

  const fetchProducts = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        page: page.toString(),
        limit: "20",
        search,
        category: categoryFilter,
        published: publishedFilter,
      });
      const res = await fetch(`/api/products?${params}`);
      const data = await res.json();
      setProducts(data.products);
      setTotalPages(data.pagination.totalPages);
      setTotal(data.pagination.total);
    } catch (error) {
      console.error("Error fetching products:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProducts();
  }, [page, search, categoryFilter, publishedFilter]);

  const handleDelete = async (id: string) => {
    if (!confirm("Tem certeza que deseja excluir este produto?")) return;
    try {
      await fetch(`/api/products/${id}`, { method: "DELETE" });
      fetchProducts();
    } catch (error) {
      alert("Erro ao excluir produto");
    }
  };

  const togglePublish = async (id: string, currentPublished: boolean) => {
    try {
      await fetch(`/api/products/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ published: !currentPublished }),
      });
      fetchProducts();
    } catch (error) {
      alert("Erro ao alterar status");
    }
  };

  const categoryLabels: Record<string, string> = {
    SAAS: "SaaS",
    MOBILE_APP: "App Mobile",
    WEBSITE: "Site",
    WEB_SYSTEM: "Sistema Web",
    CUSTOM_PLATFORM: "Plataforma Custom",
    MANAGEMENT_SYSTEM: "Sistema Gestão",
    OTHER: "Outro",
  };

  const pricingLabels: Record<string, string> = {
    FREE: "Gratuito",
    ONE_TIME: "Pagamento Único",
    RECURRING: "Recorrente",
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Produtos</h1>
          <p className="text-muted-foreground mt-1">Gerencie produtos da loja</p>
        </div>
        <Button onClick={() => router.push("/dashboard/products/new")}>
          <Plus className="mr-2 h-4 w-4" />
          Novo Produto
        </Button>
      </div>

      {/* Filters */}
      <Card>
        <CardContent className="p-4">
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="relative flex-1 max-w-md">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Buscar por nome, slug..."
                value={search}
                onChange={(e) => { setSearch(e.target.value); setPage(1); }}
                onKeyDown={(e) => e.key === "Enter" && setPage(1)}
                className="pl-10"
              />
            </div>
            <Select value={categoryFilter} onValueChange={(v) => { setCategoryFilter(v); setPage(1); }}>
              <SelectTrigger className="w-[180px]">
                <SelectContent>
                  <SelectItem value="">Todas categorias</SelectItem>
                  <SelectItem value="SAAS">SaaS</SelectItem>
                  <SelectItem value="MOBILE_APP">App Mobile</SelectItem>
                  <SelectItem value="WEBSITE">Site</SelectItem>
                  <SelectItem value="WEB_SYSTEM">Sistema Web</SelectItem>
                  <SelectItem value="CUSTOM_PLATFORM">Plataforma Custom</SelectItem>
                  <SelectItem value="MANAGEMENT_SYSTEM">Sistema Gestão</SelectItem>
                  <SelectItem value="OTHER">Outro</SelectItem>
                </SelectContent>
              </SelectTrigger>
            </Select>
            <Select value={publishedFilter} onValueChange={(v) => { setPublishedFilter(v); setPage(1); }}>
              <SelectTrigger className="w-[160px]">
                <SelectContent>
                  <SelectItem value="">Todos</SelectItem>
                  <SelectItem value="true">Publicados</SelectItem>
                  <SelectItem value="false">Rascunhos</SelectItem>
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
                      <TableHead>Produto</TableHead>
                      <TableHead>Categoria</TableHead>
                      <TableHead>Modelo</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead className="hidden md:table-cell">Planos</TableHead>
                      <TableHead className="hidden md:table-cell">Pedidos</TableHead>
                      <TableHead className="hidden lg:table-cell">Criado em</TableHead>
                      <TableHead className="w-48">Ações</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {products.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={8} className="text-center py-12 text-muted-foreground">
                          Nenhum produto cadastrado
                        </TableCell>
                      </TableRow>
                    ) : (
                      products.map((product) => (
                        <TableRow key={product.id}>
                          <TableCell>
                            <p className="font-medium">{product.name}</p>
                            <p className="text-sm text-muted-foreground">{product.slug}</p>
                            {product.shortDescription && (
                              <p className="text-xs text-muted-foreground truncate max-w-xs">{product.shortDescription}</p>
                            )}
                          </TableCell>
                          <TableCell>
                            <Badge variant="outline">{categoryLabels[product.category] || product.category}</Badge>
                          </TableCell>
                          <TableCell>
                            <Badge variant="secondary">{pricingLabels[product.pricingModel] || product.pricingModel}</Badge>
                          </TableCell>
                          <TableCell>
                            <Badge variant={product.published ? "success" : "secondary"}>
                              {product.published ? "Publicado" : "Rascunho"}
                            </Badge>
                          </TableCell>
                          <TableCell className="hidden md:table-cell">
                            <span className="font-medium">{product._count.plans}</span>
                          </TableCell>
                          <TableCell className="hidden md:table-cell">
                            <span className="font-medium">{product._count.orders}</span>
                          </TableCell>
                          <TableCell className="hidden lg:table-cell">
                            {new Date(product.createdAt).toLocaleDateString("pt-BR")}
                          </TableCell>
                          <TableCell>
                            <DropdownMenu>
                              <DropdownMenuTrigger asChild>
                                <Button variant="ghost" size="icon" className="h-8 w-8">
                                  <MoreHorizontal className="h-4 w-4" />
                                </Button>
                              </DropdownMenuTrigger>
                              <DropdownMenuContent align="end">
                                <DropdownMenuItem onClick={() => router.push(`/dashboard/products/${product.id}`)}>
                                  <Eye className="mr-2 h-4 w-4" />
                                  Ver detalhes
                                </DropdownMenuItem>
                                <DropdownMenuItem onClick={() => router.push(`/dashboard/products/${product.id}/edit`)}>
                                  <Edit className="mr-2 h-4 w-4" />
                                  Editar
                                </DropdownMenuItem>
                                <DropdownMenuSeparator />
                                <DropdownMenuItem onClick={() => togglePublish(product.id, product.published)}>
                                  {product.published ? (
                                    <>
                                      <Globe className="mr-2 h-4 w-4" />
                                      Despublicar
                                    </>
                                  ) : (
                                    <>
                                      <Globe className="mr-2 h-4 w-4" />
                                      Publicar
                                    </>
                                  )}
                                </DropdownMenuItem>
                                <DropdownMenuItem onClick={() => router.push(`/dashboard/plans?productId=${product.id}`)}>
                                  <Package className="mr-2 h-4 w-4" />
                                  Gerenciar planos
                                </DropdownMenuItem>
                                <DropdownMenuSeparator />
                                <DropdownMenuItem onClick={() => handleDelete(product.id)} className="text-destructive">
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
                    Mostrando {((page - 1) * 20) + 1} a {Math.min(page * 20, total)} de {total} produtos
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