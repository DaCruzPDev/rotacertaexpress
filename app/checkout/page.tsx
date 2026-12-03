"use client";

import { useState, useEffect } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import Link from "next/link";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Separator } from "@/components/ui/separator";
import { cn, formatCurrency } from "@/lib/utils";
import {
  Loader2,
  Check,
  CreditCard,
  Smartphone,
  Lock,
  User,
  Mail,
  Phone,
  AlertCircle,
  ArrowLeft,
  Shield,
  QrCode,
  Copy,
  CheckCheck,
  X,
} from "lucide-react";
import Image from "next/image";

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
  product: {
    id: string;
    name: string;
    slug: string;
    category: string;
    pricingModel: string;
  };
}

interface CheckoutData {
  orderId: string;
  paymentId: string;
  pixQrCode?: string;
  pixQrCodeBase64?: string;
  pixExpiresAt?: string;
  checkoutUrl?: string;
  amount: number;
}

export default function CheckoutPage() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const planId = searchParams.get("planId");

  const [plan, setPlan] = useState<Plan | null>(null);
  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState(false);
  const [step, setStep] = useState<"data" | "payment" | "success">("data");
  const [checkoutData, setCheckoutData] = useState<CheckoutData | null>(null);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState<"PIX" | "CREDIT_CARD">("PIX");
  const [installments, setInstallments] = useState(1);

  const [formData, setFormData] = useState({
    customerName: "",
    customerEmail: "",
    customerPhone: "",
    customerDocument: "",
    password: "",
    confirmPassword: "",
  });

  useEffect(() => {
    if (planId) {
      fetchPlan();
    } else {
      router.push("/store");
    }
  }, [planId]);

  const fetchPlan = async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/plans/${planId}`);
      if (res.ok) {
        const data = await res.json();
        setPlan(data);
      } else {
        router.push("/store");
      }
    } catch (error) {
      console.error("Error fetching plan:", error);
      router.push("/store");
    } finally {
      setLoading(false);
    }
  };

  const totalAmount = plan ? Number(plan.price) + Number(plan.setupFee) : 0;

  const handleSubmitData = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    // Validation
    if (!formData.customerName || !formData.customerEmail || !formData.customerDocument) {
      setError("Preencha todos os campos obrigatórios");
      return;
    }
    if (formData.password && formData.password !== formData.confirmPassword) {
      setError("Senhas não conferem");
      return;
    }
    if (formData.password && formData.password.length < 8) {
      setError("Senha deve ter pelo menos 8 caracteres");
      return;
    }

    setProcessing(true);
    try {
      const res = await fetch("/api/checkout/session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          planId,
          paymentMethod,
          installments,
          customerName: formData.customerName,
          customerEmail: formData.customerEmail,
          customerPhone: formData.customerPhone,
          customerDocument: formData.customerDocument.replace(/\D/g, ""),
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        setError(data.error || "Erro ao processar checkout");
        return;
      }

      setCheckoutData(data);
      setStep("payment");
    } catch {
      setError("Erro de conexão. Tente novamente.");
    } finally {
      setProcessing(false);
    }
  };

  const handleCopyPix = async () => {
    if (checkoutData?.pixQrCode) {
      await navigator.clipboard.writeText(checkoutData.pixQrCode);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handlePaymentSuccess = () => {
    setStep("success");
  };

  if (loading) {
    return <div className="min-h-screen flex items-center justify-center"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>;
  }

  if (!plan) {
    return <div className="min-h-screen flex items-center justify-center"><p>Plano não encontrado</p></div>;
  }

  const periodLabels: Record<string, string> = { MONTHLY: "mês", QUARTERLY: "trimestre", SEMI_ANNUAL: "semestre", ANNUAL: "ano" };

  return (
    <div className="min-h-screen bg-background">
      {/* Progress Header */}
      <div className="border-b bg-card/50 sticky top-0 z-10" style={{ backgroundColor: 'hsl(var(--background))' }}>
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between max-w-3xl mx-auto">
            <div className="flex items-center gap-4">
              {["data", "payment", "success"].map((s, i) => (
                <React.Fragment key={s}>
                  <div className={cn(
                    "flex h-8 w-8 items-center justify-center rounded-full text-sm font-medium transition-colors",
                    step === s ? "bg-primary text-primary-foreground" :
                    ["data", "payment"].indexOf(step) > ["data", "payment"].indexOf(s) ? "bg-green-400 text-white" :
                    "bg-muted text-muted-foreground"
                  )}>
                    {["data", "payment"].indexOf(step) > ["data", "payment"].indexOf(s) ? (
                      <Check className="h-4 w-4" />
                    ) : (
                      i + 1
                    )}
                  </div>
                  {i < 2 && <div className={cn("w-16 h-0.5", step !== "data" && i === 0 ? "bg-green-400" : step === "success" && i === 1 ? "bg-green-400" : "bg-muted")} />}
                </React.Fragment>
              ))}
            </div>
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <Shield className="h-4 w-4" />
              <span>Pagamento seguro via PagBank</span>
            </div>
          </div>
          <div className="mt-4 text-center text-sm text-muted-foreground">
            {step === "data" && "Preencha seus dados para continuar"}
            {step === "payment" && "Escolha a forma de pagamento e finalize"}
            {step === "success" && "Pagamento processado com sucesso!"}
          </div>
        </div>
      </div>

      <div className="container mx-auto px-4 py-8">
        <div className="max-w-3xl mx-auto">
          {/* Order Summary */}
          <Card className="mb-6">
            <CardHeader className="pb-2">
              <div className="flex items-start justify-between">
                <div>
                  <Badge variant="secondary" className="mb-2">{plan.product.name}</Badge>
                  <CardTitle className="text-xl">{plan.name}</CardTitle>
                </div>
                <div className="text-right">
                  <p className="text-2xl font-bold">{formatCurrency(totalAmount)}</p>
                  <p className="text-sm text-muted-foreground">Total</p>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Mensalidade ({plan.name})</span>
                  <span>{formatCurrency(Number(plan.price))}</span>
                </div>
                {plan.setupFee > 0 && (
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Taxa de implantação</span>
                    <span>{formatCurrency(Number(plan.setupFee))}</span>
                  </div>
                )}
                <Separator />
                <div className="flex justify-between font-semibold">
                  <span>Total</span>
                  <span>{formatCurrency(totalAmount)}</span>
                </div>
                {plan.trialDays > 0 && (
                  <Badge variant="secondary" className="w-fit">
                    {plan.trialDays} dias de teste grátis
                  </Badge>
                )}
              </div>
            </CardContent>
          </Card>

          {/* Step Content */}
          {error && (
            <div className="mb-6 p-4 rounded-lg bg-destructive/10 text-destructive flex items-center gap-2">
              <AlertCircle className="h-4 w-4" />
              {error}
            </div>
          )}

          {step === "data" && (
            <Card>
              <CardHeader>
                <CardTitle>Seus Dados</CardTitle>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleSubmitData} className="space-y-6">
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div className="grid gap-2 sm:col-span-2">
                      <Label htmlFor="customerName">Nome Completo *</Label>
                      <Input
                        id="customerName"
                        value={formData.customerName}
                        onChange={(e) => setFormData({...formData, customerName: e.target.value})}
                        placeholder="João da Silva"
                        required
                      />
                    </div>
                    <div className="grid gap-2 sm:col-span-2">
                      <Label htmlFor="customerEmail">E-mail *</Label>
                      <Input
                        id="customerEmail"
                        type="email"
                        value={formData.customerEmail}
                        onChange={(e) => setFormData({...formData, customerEmail: e.target.value})}
                        placeholder="joao@email.com"
                        required
                      />
                    </div>
                    <div className="grid gap-2">
                      <Label htmlFor="customerPhone">WhatsApp/Telefone</Label>
                      <Input
                        id="customerPhone"
                        value={formData.customerPhone}
                        onChange={(e) => setFormData({...formData, customerPhone: e.target.value})}
                        placeholder="(11) 99999-9999"
                      />
                    </div>
                    <div className="grid gap-2">
                      <Label htmlFor="customerDocument">CPF/CNPJ *</Label>
                      <Input
                        id="customerDocument"
                        value={formData.customerDocument}
                        onChange={(e) => setFormData({...formData, customerDocument: e.target.value})}
                        placeholder="Apenas números"
                        required
                      />
                    </div>
                  </div>

                  <Separator />

                  <div className="grid gap-4 sm:grid-cols-2">
                    <div className="grid gap-2 sm:col-span-2">
                      <Label htmlFor="password">Criar Senha *</Label>
                      <Input
                        id="password"
                        type="password"
                        value={formData.password}
                        onChange={(e) => setFormData({...formData, password: e.target.value})}
                        placeholder="Mínimo 8 caracteres"
                        required
                        minLength={8}
                      />
                    </div>
                    <div className="grid gap-2 sm:col-span-2">
                      <Label htmlFor="confirmPassword">Confirmar Senha *</Label>
                      <Input
                        id="confirmPassword"
                        type="password"
                        value={formData.confirmPassword}
                        onChange={(e) => setFormData({...formData, confirmPassword: e.target.value})}
                        placeholder="Repita a senha"
                        required
                      />
                    </div>
                  </div>

                  <Button type="submit" className="w-full" size="lg" disabled={processing}>
                    {processing ? (
                      <>
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        Processando...
                      </>
                    ) : (
                      <>
                        Continuar para Pagamento
                        <ArrowRight className="ml-2 h-4 w-4" />
                      </>
                    )}
                  </Button>
                </form>
              </CardContent>
            </Card>
          )}

          {step === "payment" && checkoutData && (
            <Card>
              <CardHeader>
                <CardTitle>Pagamento</CardTitle>
              </CardHeader>
              <CardContent className="space-y-6">
                <p className="text-muted-foreground">
                  Valor total: <strong>{formatCurrency(checkoutData.amount)}</strong>
                </p>

                <Tabs defaultValue="pix" onValueChange={setPaymentMethod} className="space-y-4">
                  <TabsList className="grid w-full grid-cols-2">
                    <TabsTrigger value="PIX">
                      <Smartphone className="mr-2 h-4 w-4" />
                      PIX
                    </TabsTrigger>
                    <TabsTrigger value="CREDIT_CARD">
                      <CreditCard className="mr-2 h-4 w-4" />
                      Cartão de Crédito
                    </TabsTrigger>
                  </TabsList>

                  <TabsContent value="PIX" className="space-y-4">
                    {checkoutData.pixQrCodeBase64 && (
                      <div className="text-center space-y-4 p-4 rounded-lg border">
                        <p className="text-sm text-muted-foreground">Escaneie o QR Code ou copie o código PIX</p>
                        <div className="inline-block p-4 bg-white rounded-lg">
                          <Image
                            src={`data:image/png;base64,${checkoutData.pixQrCodeBase64}`}
                            alt="QR Code PIX"
                            width={256}
                            height={256}
                            className="mx-auto"
                          />
                        </div>
                        <div className="flex gap-2 justify-center">
                          <Button variant="outline" onClick={handleCopyPix} className="w-full sm:w-auto">
                            {copied ? (
                              <>
                                <CheckCheck className="mr-2 h-4 w-4" />
                                Copiado!
                              </>
                            ) : (
                              <>
                                <Copy className="mr-2 h-4 w-4" />
                                Copiar Código PIX
                              </>
                            )}
                          </Button>
                          <Button variant="outline" asChild>
                            <a href={checkoutData.checkoutUrl || "#"} target="_blank" rel="noopener noreferrer">
                              <ArrowRight className="mr-2 h-4 w-4" />
                              Abrir no PagBank
                            </a>
                          </Button>
                        </div>
                        <p className="text-xs text-muted-foreground">
                          Expira em: {checkoutData.pixExpiresAt ? new Date(checkoutData.pixExpiresAt).toLocaleString("pt-BR") : "—"}
                        </p>
                      </div>
                    )}
                    <div className="p-4 rounded-lg bg-green-50 border border-green-200">
                      <p className="text-sm text-green-800">
                        <Check className="mr-2 h-4 w-4 inline" />
                        Após o pagamento, o acesso será liberado automaticamente em poucos minutos.
                      </p>
                    </div>
                  </TabsContent>

                  <TabsContent value="CREDIT_CARD" className="space-y-4">
                    <div className="space-y-4">
                      <div className="grid gap-2">
                        <Label>Parcelas</Label>
                        <select
                          value={installments}
                          onChange={(e) => setInstallments(parseInt(e.target.value))}
                          className="px-3 py-2 bg-background border rounded-lg"
                        >
                          {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map((n) => (
                            <option key={n} value={n}>
                              {n}x {n === 1 ? "sem juros" : `com juros`}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div className="p-4 rounded-lg border bg-muted/50">
                        <p className="text-sm">
                          <strong>Parcelamento:</strong> {installments}x de {formatCurrency(checkoutData.amount / installments)}
                          {installments > 1 && <span className="text-muted-foreground ml-2">(com juros da operadora)</span>}
                        </p>
                      </div>
                      <Button
                        onClick={() => {
                          // Redirect to PagBank checkout
                          if (checkoutData.checkoutUrl) {
                            window.location.href = checkoutData.checkoutUrl;
                          }
                        }}
                        className="w-full"
                        size="lg"
                      >
                        <CreditCard className="mr-2 h-4 w-4" />
                        Pagar com Cartão
                        <ArrowRight className="ml-2 h-4 w-4" />
                      </Button>
                    </div>
                  </TabsContent>
                </Tabs>

                <Button variant="outline" onClick={() => setStep("data")} className="w-full">
                  <ArrowLeft className="mr-2 h-4 w-4" />
                  Voltar
                </Button>
              </CardContent>
            </Card>
          )}

          {step === "success" && (
            <Card className="text-center py-12">
              <CardContent>
                <div className="mx-auto mb-6 flex h-16 w-16 items-center justify-center rounded-full bg-green-100">
                  <CheckCheck className="h-8 w-8 text-green-600" />
                </div>
                <h2 className="text-2xl font-bold mb-2">Pagamento Confirmado!</h2>
                <p className="text-muted-foreground mb-6 max-w-md mx-auto">
                  Seu pagamento foi processado com sucesso. O acesso ao sistema será liberado automaticamente.
                  Você receberá um e-mail com as credenciais de acesso.
                </p>
                <div className="flex flex-col sm:flex-row gap-4 justify-center">
                  <Button asChild size="lg">
                    <Link href="/auth/login">Acessar Painel</Link>
                  </Button>
                  <Button variant="outline" asChild size="lg">
                    <Link href="/store">Continuar Comprando</Link>
                  </Button>
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}