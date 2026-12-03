"use client";

import { useState, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Separator } from "@/components/ui/separator";
import { cn, formatCurrency } from "@/lib/utils";
import {
  ArrowRight,
  Check,
  ChevronLeft,
  ChevronRight,
  Shield,
  Globe,
  Smartphone,
  Monitor,
  Server,
  Sparkles,
  Star,
  Truck,
  Headphones,
  RefreshCw,
  Users,
  Loader2,
  X,
  Maximize,
} from "lucide-react";
import Image from "next/image";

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

const periodLabels: Record<string, string> = {
  MONTHLY: "mês",
  QUARTERLY: "trimestre",
  SEMI_ANNUAL: "semestre",
  ANNUAL: "ano",
};

export default function ProductDetailPage() {
  const params = useParams();
  const router = useRouter();
  const slug = params.slug as string;

  const [product, setProduct] = useState<Product | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedPlan, setSelectedPlan] = useState<string | null>(null);
  const [imageIndex, setImageIndex] = useState(0);
  const [imageModalOpen, setImageModalOpen] = useState(false);

  useEffect(() => {
    fetchProduct();
  }, [slug]);

  const fetchProduct = async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/products/${slug}`);
      if (res.ok) {
        const data = await res.json();
        setProduct(data);
        if (data.plans.length > 0) {
          setSelectedPlan(data.plans[0].id);
        }
      } else {
        router.push("/store");
      }
    } catch (error) {
      console.error("Error fetching product:", error);
      router.push("/store");
    } finally {
      setLoading(false);
    }
  };

  const handleCheckout = (planId: string) => {
    router.push(`/checkout?planId=${planId}`);
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!product) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <h2 className="text-xl font-semibold mb-2">Produto não encontrado</h2>
          <Button onClick={() => router.push("/store")} variant="outline">Voltar à Loja</Button>
        </div>
      </div>
    );
  }

  const cat = categoryLabels[product.category] || { label: product.category, icon: Sparkles };
  const CategoryIcon = cat.icon;
  const activePlans = product.plans.filter(p => p.isActive).sort((a, b) => a.price - b.price);

  return (
    <div className="min-h-screen">
      {/* Breadcrumb */}
      <nav className="border-b bg-card/50" aria-label="Breadcrumb">
        <div className="container mx-auto px-4 py-4">
          <ol className="flex items-center gap-2 text-sm text-muted-foreground">
            <li><Link href="/store" className="hover:text-foreground">Loja</Link></li>
            <li><ChevronRight className="h-4 w-4" /></li>
            <li><Link href={`/store?category=${product.category}`} className="hover:text-foreground">{cat.label}</Link></li>
            <li><ChevronRight className="h-4 w-4" /></li>
            <li className="text-foreground font-medium truncate max-w-xs">{product.name}</li>
          </ol>
        </div>
      </nav>

      <div className="container mx-auto px-4 py-8 lg:py-16">
        <div className="grid gap-8 lg:grid-cols-3">
          {/* Gallery */}
          <div className="lg:col-span-2 space-y-4">
            {/* Main Image */}
            <div className="relative aspect-video rounded-xl overflow-hidden bg-muted">
              {product.gallery && product.gallery.length > 0 ? (
                <>
                  <Image
                    src={product.gallery[imageIndex]}
                    alt={`${product.name} ${imageIndex + 1}`}
                    fill
                    className="object-cover"
                    priority
                    sizes="(max-width: 1024px) 100vw, 66vw"
                  />
                  {product.gallery.length > 1 && (
                    <>
                      <button
                        onClick={() => setImageIndex((i) => (i === 0 ? product.gallery!.length - 1 : i - 1))}
                        className="absolute left-4 top-1/2 -translate-y-1/2 p-2 rounded-full bg-background/80 hover:bg-background transition-colors"
                        aria-label="Imagem anterior"
                      >
                        <ChevronLeft className="h-6 w-6" />
                      </button>
                      <button
                        onClick={() => setImageIndex((i) => (i === product.gallery!.length - 1 ? 0 : i + 1))}
                        className="absolute right-4 top-1/2 -translate-y-1/2 p-2 rounded-full bg-background/80 hover:bg-background transition-colors"
                        aria-label="Próxima imagem"
                      >
                        <ChevronRight className="h-6 w-6" />
                      </button>
                    </>
                  )}
                  {product.gallery.length > 1 && (
                    <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex gap-2">
                      {product.gallery.map((_, i) => (
                        <button
                          key={i}
                          onClick={() => setImageIndex(i)}
                          className={cn(
                            "w-2 h-2 rounded-full transition-colors",
                            i === imageIndex ? "bg-primary" : "bg-background/50 hover:bg-background/80"
                          )}
                          aria-label={`Imagem ${i + 1}`}
                        />
                      ))}
                    </div>
                  )}
                </>
              ) : (
                <div className="flex items-center justify-center h-full w-full">
                  <CategoryIcon className="h-24 w-24 text-muted-foreground/30" />
                </div>
              )}
            </div>

            {/* Thumbnails */}
            {product.gallery && product.gallery.length > 1 && (
              <div className="flex gap-2 overflow-x-auto pb-2">
                {product.gallery.map((img, i) => (
                  <button
                    key={i}
                    onClick={() => setImageIndex(i)}
                    className={cn(
                      "relative flex-shrink-0 w-20 h-20 rounded-lg overflow-hidden border-2 transition-all",
                      i === imageIndex ? "border-primary" : "border-transparent hover:border-primary/50"
                    )}
                  >
                    <Image src={img} alt="" fill className="object-cover" sizes="80px" />
                  </button>
                ))}
              </div>
            )}

            {/* Demo Link */}
            {product.demoUrl && (
              <Button variant="outline" asChild className="w-full sm:w-auto">
                <Link href={product.demoUrl} target="_blank" rel="noopener noreferrer">
                  <Globe className="mr-2 h-4 w-4" />
                  Acessar Demonstração
                </Link>
              </Button>
            )}
          </div>

          {/* Purchase Sidebar */}
          <div className="lg:col-span-1">
            <Card className="sticky top-24">
              <CardHeader className="pb-4">
                <div className="flex items-start gap-2">
                  <Badge variant="secondary" className="gap-1 mt-0.5">
                    <CategoryIcon className="h-3 w-3" />
                    {cat.label}
                  </Badge>
                  {product.pricingModel === "FREE" && (
                    <Badge variant="success" className="ml-2">
                      <Star className="mr-1 h-3 w-3" />
                      Gratuito
                    </Badge>
                  )}
                </div>
                <h1 className="text-2xl font-bold mt-2">{product.name}</h1>
                {product.shortDescription && (
                  <p className="text-muted-foreground mt-2">{product.shortDescription}</p>
                )}
              </CardHeader>

              <CardContent className="space-y-6">
                {/* Plan Selector */}
                <div>
                  <label className="block text-sm font-medium mb-3">Escolha seu plano</label>
                  <div className="space-y-2" role="radiogroup">
                    {activePlans.map((plan) => (
                      <label
                        key={plan.id}
                        className={cn(
                          "relative flex cursor-pointer items-center p-4 rounded-lg border transition-all",
                          selectedPlan === plan.id
                            ? "border-primary bg-primary/5"
                            : "border-border hover:border-primary/50"
                        )}
                      >
                        <input
                          type="radio"
                          name="plan"
                          value={plan.id}
                          checked={selectedPlan === plan.id}
                          onChange={() => setSelectedPlan(plan.id)}
                          className="sr-only"
                        />
                        <div className="flex-1">
                          <div className="flex items-baseline gap-2">
                            <span className="font-semibold">{plan.name}</span>
                            {plan.setupFee > 0 && (
                              <Badge variant="outline" className="text-xs">+ Setup {formatCurrency(Number(plan.setupFee))}</Badge>
                            )}
                          </div>
                          <div className="flex items-baseline gap-1 mt-1">
                            <span className="text-2xl font-bold">{formatCurrency(Number(plan.price))}</span>
                            <span className="text-muted-foreground">/{periodLabels[plan.period] || plan.period}</span>
                          </div>
                          {plan.trialDays > 0 && (
                            <Badge variant="secondary" className="mt-1 text-xs">
                              {plan.trialDays} dias grátis
                            </Badge>
                          )}
                        </div>
                        <div className="text-right">
                          {selectedPlan === plan.id && (
                            <div className="absolute -top-2 -right-2 w-5 h-5 rounded-full bg-primary text-primary-foreground flex items-center justify-center">
                              <Check className="h-3 w-3" />
                            </div>
                          )}
                        </div>
                      </label>
                    ))}
                  </div>
                </div>

                <Separator />

                {/* Checkout Button */}
                {selectedPlan && activePlans.find(p => p.id === selectedPlan) && (
                  <>
                    <Button
                      onClick={() => handleCheckout(selectedPlan!)}
                      className="w-full text-lg py-4"
                      size="lg"
                    >
                      <ArrowRight className="mr-2 h-4 w-4" />
                      {product.pricingModel === "FREE" ? "Começar Grátis" : "Comprar Agora"}
                    </Button>

                    <p className="text-center text-xs text-muted-foreground">
                      {product.pricingModel === "ONE_TIME" ? "Pagamento único, acesso vitalício" : "Cobrança recorrente, cancele quando quiser"}
                    </p>
                  </>
                )}

                {/* Trust Badges */}
                <div className="space-y-3 pt-4 border-t">
                  <div className="flex items-center gap-3 text-sm text-muted-foreground">
                    <Shield className="h-5 w-5" />
                    <span>Pagamento seguro via PagBank</span>
                  </div>
                  <div className="flex items-center gap-3 text-sm text-muted-foreground">
                    <RefreshCw className="h-5 w-5" />
                    <span>Atualizações automáticas inclusas</span>
                  </div>
                  <div className="flex items-center gap-3 text-sm text-muted-foreground">
                    <Headphones className="h-5 w-5" />
                    <span>Suporte técnico especializado</span>
                  </div>
                  <div className="flex items-center gap-3 text-sm text-muted-foreground">
                    <Users className="h-5 w-5" />
                    <span>Acesso imediato após confirmação</span>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>

        {/* Features & Details Tabs */}
        <div className="mt-16">
          <Tabs defaultValue="features" className="space-y-6">
            <TabsList className="grid w-full grid-cols-4">
              <TabsTrigger value="features">Funcionalidades</TabsTrigger>
              <TabsTrigger value="details">Detalhes</TabsTrigger>
              <TabsTrigger value="plans">Comparar Planos</TabsTrigger>
              <TabsTrigger value="faq">Perguntas</TabsTrigger>
            </TabsList>

            <TabsContent value="features" className="space-y-6">
              {product.features && product.features.length > 0 && (
                <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                  {product.features.map((feature, i) => (
                    <Card key={i} className="hover:shadow-md transition-shadow">
                      <CardContent className="p-6">
                        <div className="flex items-start gap-3">
                          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-green-100 text-green-600">
                            <Check className="h-5 w-5" />
                          </div>
                          <p className="font-medium pt-1">{feature}</p>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              )}
            </TabsContent>

            <TabsContent value="details" className="space-y-6">
              {product.description && (
                <Card>
                  <CardHeader>
                    <CardTitle>Descrição Completa</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="prose prose-invert max-w-none">{product.description}</div>
                  </CardContent>
                </Card>
              )}

              <Card>
                <CardHeader>
                  <CardTitle>Especificações</CardTitle>
                </CardHeader>
                <CardContent>
                  <dl className="grid gap-4 md:grid-cols-2">
                    <div><dt className="text-sm text-muted-foreground">Categoria</dt><dd className="font-medium">{cat.label}</dd></div>
                    <div><dt className="text-sm text-muted-foreground">Modelo de Preço</dt><dd className="font-medium">{product.pricingModel === "FREE" ? "Gratuito" : product.pricingModel === "ONE_TIME" ? "Pagamento Único" : "Assinatura Mensal"}</dd></div>
                    <div><dt className="text-sm text-muted-foreground">Planos Disponíveis</dt><dd className="font-medium">{activePlans.length}</dd></div>
                    <div><dt className="text-sm text-muted-foreground">Preço Inicial</dt><dd className="font-medium">{formatCurrency(activePlans[0]?.price || 0)}/{periodLabels[activePlans[0]?.period || "MONTHLY"]}</dd></div>
                  </dl>
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="plans" className="space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle>Comparação de Planos</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="overflow-x-auto">
                    <table className="w-full">
                      <thead>
                        <tr className="border-b text-left">
                          <th className="p-4 font-medium">Recurso</th>
                          {activePlans.map((plan) => (
                            <th key={plan.id} className="p-4 font-medium text-center">
                              <div>
                                <p className="font-semibold">{plan.name}</p>
                                <p className="text-sm text-muted-foreground">{formatCurrency(Number(plan.price))}/{periodLabels[plan.period]}</p>
                              </div>
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {activePlans[0]?.features && activePlans[0].features.length > 0 ? (
                          activePlans[0].features.map((feature, i) => (
                            <tr key={i} className="border-b">
                              <td className="p-4">{feature}</td>
                              {activePlans.map((plan) => (
                                <td key={plan.id} className="p-4 text-center">
                                  {plan.features?.includes(feature) ? (
                                    <Check className="mx-auto h-5 w-5 text-green-400" />
                                  ) : (
                                    <X className="mx-auto h-5 w-5 text-muted-foreground/50" />
                                  )}
                                </td>
                              ))}
                            </tr>
                          ))
                        ) : (
                          <tr>
                            <td colSpan={activePlans.length + 1} className="p-8 text-center text-muted-foreground">
                              Nenhum recurso listado para comparação
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="faq" className="space-y-4">
              <Card>
                <CardContent className="pt-6">
                  <dl className="space-y-4">
                    {[
                      {
                        q: "Como funciona o pagamento?",
                        a: "Aceitamos PIX, cartão de crédito e boleto via PagBank. O acesso é liberado automaticamente após a confirmação do pagamento."
                      },
                      {
                        q: "Posso cancelar a assinatura a qualquer momento?",
                        a: "Sim, assinaturas mensais podem ser canceladas a qualquer momento. O acesso permanece ativo até o fim do período pago."
                      },
                      {
                        q: "Há suporte técnico incluso?",
                        a: "Sim, todos os planos incluem suporte técnico por e-mail e WhatsApp em horário comercial."
                      },
                      {
                        q: "O que acontece se eu ultrapassar o limite de usuários?",
                        a: "Você será notificado e poderá fazer upgrade do plano a qualquer momento para aumentar o limite."
                      },
                      {
                        q: "Posso testar antes de comprar?",
                        a: "Muitos planos oferecem período de teste gratuito. Verifique os detalhes de cada plano acima."
                      },
                    ].map((faq, i) => (
                      <div key={i} className="border-b last:border-0 pb-4">
                        <dt className="font-medium">{faq.q}</dt>
                        <dd className="text-muted-foreground mt-1">{faq.a}</dd>
                      </div>
                    ))}
                  </dl>
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        </div>
      </div>

      {/* Image Modal */}
      {imageModalOpen && product.gallery && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/90" onClick={() => setImageModalOpen(false)}>
          <button onClick={() => setImageModalOpen(false)} className="absolute top-4 right-4 p-2 text-white hover:text-primary">
            <X className="h-8 w-8" />
          </button>
          <button onClick={() => setImageIndex((i) => (i === 0 ? product.gallery!.length - 1 : i - 1))} className="absolute left-4 p-2 text-white hover:text-primary" aria-label="Anterior">
            <ChevronLeft className="h-8 w-8" />
          </button>
          <button onClick={() => setImageIndex((i) => (i === product.gallery!.length - 1 ? 0 : i + 1))} className="absolute right-4 p-2 text-white hover:text-primary" aria-label="Próxima">
            <ChevronRight className="h-8 w-8" />
          </button>
          <Image
            src={product.gallery[imageIndex]}
            alt={`${product.name} ${imageIndex + 1}`}
            width={1200}
            height={800}
            className="max-w-[90vw] max-h-[90vh] object-contain"
          />
        </div>
      )}
    </div>
  );
}