"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { cn, formatCurrency } from "@/lib/utils";
import {
  Shield,
  ArrowRight,
  Check,
  Search,
  Filter,
  ChevronDown,
  Globe,
  Smartphone,
  Monitor,
  Server,
  Sparkles,
  Star,
  Loader2,
} from "lucide-react";

interface Product {
  id: string;
  name: string;
  slug: string;
  category: string;
  shortDescription?: string;
  description?: string;
  features?: string[];
  gallery?: string[];
  demoUrl?: string;
  pricingModel: string;
  sortOrder: number;
  plans: Plan[];
}

interface Plan {
  id: string;
  name: string;
  description?: string;
  price: number;
  period: string;
  setupFee: number;
  userLimit?: number;
  trialDays: number;
  features?: string[];
  isActive: boolean;
}

const categoryLabels: Record<string, { label: string; icon: React.ComponentType<{ className?: string }> }> = {
  SAAS: { label: "SaaS", icon: Server },
  MOBILE_APP: { label: "App Mobile", icon: Smartphone },
  WEBSITE: { label: "Site", icon: Globe },
  WEB_SYSTEM: { label: "Sistema Web", icon: Monitor },
  CUSTOM_PLATFORM: { label: "Plataforma Custom", icon: Server },
  MANAGEMENT_SYSTEM: { label: "Sistema Gestão", icon: Server },
  OTHER: { label: "Outro", icon: Sparkles },
};

const pricingLabels: Record<string, string> = {
  FREE: "Gratuito",
  ONE_TIME: "Pagamento Único",
  RECURRING: "Mensal",
};

export default function StorePage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("");
  const [sortBy, setSortBy] = useState("sortOrder");

  useEffect(() => {
    fetchProducts();
  }, []);

  const fetchProducts = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        published: "true",
        limit: "50",
      });
      const res = await fetch(`/api/products?${params}`);
      const data = await res.json();
      setProducts(data.products);
    } catch (error) {
      console.error("Error fetching products:", error);
    } finally {
      setLoading(false);
    }
  };

  const filteredProducts = products
    .filter((p) => {
      if (search && !p.name.toLowerCase().includes(search.toLowerCase()) &&
          !p.shortDescription?.toLowerCase().includes(search.toLowerCase())) {
        return false;
      }
      if (categoryFilter && p.category !== categoryFilter) {
        return false;
      }
      return true;
    })
    .sort((a, b) => {
      if (sortBy === "price") {
        const aPrice = a.plans[0]?.price || 0;
        const bPrice = b.plans[0]?.price || 0;
        return aPrice - bPrice;
      }
      if (sortBy === "name") {
        return a.name.localeCompare(b.name);
      }
      return a.sortOrder - b.sortOrder;
    });

  return (
    <div className="min-h-screen">
      {/* Hero Section */}
      <section className="relative overflow-hidden bg-gradient-to-b from-primary/5 via-background to-background py-20 lg:py-32">
        <div className="container mx-auto px-4">
          <div className="max-w-3xl mx-auto text-center">
            <Badge variant="secondary" className="mb-4">
              <Sparkles className="mr-2 h-3 w-3" />
              Novo: App Delivery Próprio sem taxas!
            </Badge>
            <h1 className="text-4xl lg:text-6xl font-bold tracking-tight mb-6">
              Soluções Digitais
              <br />
              <span className="text-primary">Para Seu Negócio</span>
            </h1>
            <p className="text-xl text-muted-foreground mb-8 max-w-2xl mx-auto">
              Sistemas SaaS, aplicativos mobile, sites institucionais e plataformas personalizadas.
              Tecnologia de ponta com suporte especializado.
            </p>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
              <Button size="lg" asChild className="w-full sm:w-auto">
                <Link href="/store#products">
                  <ArrowRight className="mr-2 h-4 w-4" />
                  Ver Produtos
                </Link>
              </Button>
              <Button size="lg" variant="outline" asChild className="w-full sm:w-auto">
                <Link href="/auth/login">
                  Acessar Painel
                </Link>
              </Button>
            </div>
          </div>
        </div>

        {/* Floating cards */}
        <div className="absolute bottom-0 left-0 right-0 -translate-y-1/2 pointer-events-none">
          <div className="container mx-auto px-4">
            <div className="grid gap-4 md:grid-cols-3 max-w-5xl mx-auto">
              {[
                { icon: Shield, title: "Seguro", desc: "Criptografia de ponta" },
                { icon: Globe, title: "Online 24/7", desc: "Disponibilidade garantida" },
                { icon: Sparkles, title: "Atualizações", desc: "Sempre na última versão" },
              ].map((item, i) => (
                <div key={i} className="pointer-events-auto">
                  <Card className="shadow-xl border-primary/20">
                    <CardContent className="p-6 text-center">
                      <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-lg bg-primary/10 text-primary">
                        <item.icon className="h-6 w-6" />
                      </div>
                      <h3 className="font-semibold">{item.title}</h3>
                      <p className="text-sm text-muted-foreground">{item.desc}</p>
                    </CardContent>
                  </Card>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Products Section */}
      <section id="products" className="py-16 lg:py-24">
        <div className="container mx-auto px-4">
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 mb-8">
            <div>
              <h2 className="text-3xl lg:text-4xl font-bold tracking-tight">Nossos Produtos</h2>
              <p className="text-muted-foreground mt-2">Escolha a solução ideal para seu negócio</p>
            </div>
            <div className="flex flex-col sm:flex-row gap-4">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Buscar produtos..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="pl-10 w-64"
                />
              </div>
              <div className="flex items-center gap-2">
                <Filter className="h-4 w-4 text-muted-foreground" />
                <select
                  value={categoryFilter}
                  onChange={(e) => setCategoryFilter(e.target.value)}
                  className="px-3 py-2 bg-background border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-ring"
                >
                  <option value="">Todas as categorias</option>
                  <option value="SAAS">SaaS</option>
                  <option value="MOBILE_APP">App Mobile</option>
                  <option value="WEBSITE">Site Institucional</option>
                  <option value="WEB_SYSTEM">Sistema Web</option>
                  <option value="CUSTOM_PLATFORM">Plataforma Custom</option>
                  <option value="MANAGEMENT_SYSTEM">Sistema Gestão</option>
                </select>
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value)}
                  className="px-3 py-2 bg-background border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-ring"
                >
                  <option value="sortOrder">Destaque</option>
                  <option value="name">Nome A-Z</option>
                  <option value="price">Preço: Menor para Maior</option>
                </select>
              </div>
            </div>
          </div>

          {loading ? (
            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {[1, 2, 3, 4, 5, 6].map((i) => (
                <Card key={i} className="animate-pulse">
                  <CardContent className="p-6">
                    <div className="h-40 bg-muted rounded-lg mb-4" />
                    <div className="h-4 bg-muted rounded w-3/4 mb-2" />
                    <div className="h-4 bg-muted rounded w-1/2 mb-2" />
                    <div className="h-4 bg-muted rounded w-1/4" />
                  </CardContent>
                </Card>
              ))}
            </div>
          ) : filteredProducts.length === 0 ? (
            <div className="text-center py-16">
              <Search className="mx-auto h-12 w-12 text-muted-foreground/50 mb-4" />
              <h3 className="text-xl font-semibold mb-2">Nenhum produto encontrado</h3>
              <p className="text-muted-foreground">Tente ajustar sua busca ou filtros</p>
            </div>
          ) : (
            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {filteredProducts.map((product) => {
                const cat = categoryLabels[product.category] || { label: product.category, icon: Sparkles };
                const CategoryIcon = cat.icon;
                const minPrice = product.plans.filter(p => p.isActive).sort((a, b) => a.price - b.price)[0]?.price || 0;

                return (
                  <Card key={product.id} className="group hover:shadow-lg transition-shadow h-full flex flex-col">
                    {product.gallery && product.gallery.length > 0 ? (
                      <div className="relative aspect-video overflow-hidden rounded-t-lg">
                        <img
                          src={product.gallery[0]}
                          alt={product.name}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                        />
                        <div className="absolute top-3 left-3">
                          <Badge variant="secondary" className="gap-1">
                            <CategoryIcon className="h-3 w-3" />
                            {cat.label}
                          </Badge>
                        </div>
                        {product.pricingModel === "FREE" && (
                          <div className="absolute top-3 right-3">
                            <Badge variant="success"><Star className="mr-1 h-3 w-3" /> Gratuito</Badge>
                          </div>
                        )}
                      </div>
                    ) : (
                      <div className="relative aspect-video bg-gradient-to-br from-primary/10 to-primary/5 rounded-t-lg flex items-center justify-center">
                        <CategoryIcon className="h-12 w-12 text-primary/30" />
                        <div className="absolute top-3 left-3">
                          <Badge variant="secondary" className="gap-1">
                            <CategoryIcon className="h-3 w-3" />
                            {cat.label}
                          </Badge>
                        </div>
                      </div>
                    )}
                    <CardContent className="flex-1 flex flex-col p-6">
                      <h3 className="font-semibold text-lg mb-2">{product.name}</h3>
                      <p className="text-sm text-muted-foreground mb-4 flex-1">
                        {product.shortDescription || product.description?.slice(0, 120) + "..."}
                      </p>

                      {product.features && product.features.length > 0 && (
                        <ul className="mb-4 space-y-1">
                          {product.features.slice(0, 4).map((feature, i) => (
                            <li key={i} className="flex items-center gap-2 text-sm text-muted-foreground">
                              <Check className="h-4 w-4 text-green-400" />
                              {feature}
                            </li>
                          ))}
                          {product.features.length > 4 && (
                            <li className="text-sm text-muted-foreground">
                              +{product.features.length - 4} mais recursos
                            </li>
                          )}
                        </ul>
                      )}

                      <div className="mt-auto pt-4 border-t">
                        <div className="flex items-baseline gap-2 mb-3">
                          {product.pricingModel === "FREE" ? (
                            <span className="text-2xl font-bold text-green-400">Gratuito</span>
                          ) : product.pricingModel === "ONE_TIME" ? (
                            <>
                              <span className="text-2xl font-bold">{formatCurrency(minPrice)}</span>
                              <span className="text-muted-foreground">pagamento único</span>
                            </>
                          ) : (
                            <>
                              <span className="text-2xl font-bold">{formatCurrency(minPrice)}</span>
                              <span className="text-muted-foreground">/mês</span>
                            </>
                          )}
                          {product.plans[0]?.setupFee && product.plans[0].setupFee > 0 && (
                            <span className="text-xs text-muted-foreground">+ setup {formatCurrency(Number(product.plans[0].setupFee))}</span>
                          )}
                        </div>
                        <Button
                          asChild
                          className="w-full"
                          variant={product.pricingModel === "FREE" ? "default" : "outline"}
                        >
                          <Link href={`/store/${product.slug}`}>
                            Ver Detalhes
                            <ArrowRight className="ml-2 h-4 w-4" />
                          </Link>
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-16 lg:py-24 bg-card/50">
        <div className="container mx-auto px-4 text-center">
          <h2 className="text-3xl lg:text-4xl font-bold tracking-tight mb-4">
            Não encontrou o que procura?
          </h2>
          <p className="text-xl text-muted-foreground mb-8 max-w-2xl mx-auto">
            Desenvolvemos soluções personalizadas para necessidades específicas.
            Entre em contato e vamos criar juntos.
          </p>
          <Button size="lg" asChild>
            <Link href="/auth/register">
              <ArrowRight className="mr-2 h-4 w-4" />
              Solicitar Orçamento
            </Link>
          </Button>
        </div>
      </section>
    </div>
  );
}