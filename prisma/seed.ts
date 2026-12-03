import { PrismaClient, UserRole, UserStatus, ClientStatus, ProjectStatus, ProjectType, ProjectCategory, ProductType, PricingModel, PlanPeriod, SubscriptionStatus, OrderStatus, PaymentStatus, PaymentMethod, TicketCategory, TicketPriority, TicketStatus, BugSeverity, BugStatus, NotificationType } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  console.log("🌱 Starting database seed...");

  // Create MASTER user
  const passwordHash = await bcrypt.hash("admin123", 12);

  const masterUser = await prisma.user.upsert({
    where: { email: "admin@cnai.com.br" },
    update: {},
    create: {
      email: "admin@cnai.com.br",
      name: "Administrador Master",
      passwordHash,
      role: UserRole.MASTER,
      status: UserStatus.ACTIVE,
      emailVerifiedAt: new Date(),
    },
  });

  console.log("✅ Master user created:", masterUser.email);

  // Create test client
  const clientPasswordHash = await bcrypt.hash("cliente123", 12);

  const clientUser = await prisma.user.upsert({
    where: { email: "cliente@teste.com.br" },
    update: {},
    create: {
      email: "cliente@teste.com.br",
      name: "João Silva",
      passwordHash: clientPasswordHash,
      role: UserRole.CLIENT,
      status: UserStatus.ACTIVE,
      emailVerifiedAt: new Date(),
    },
  });

  const client = await prisma.client.upsert({
    where: { cpfCnpj: "12345678901" },
    update: {},
    create: {
      userId: clientUser.id,
      cpfCnpj: "12345678901",
      name: "João Silva",
      email: "cliente@teste.com.br",
      phone: "11999999999",
      whatsapp: "11999999999",
      company: "Empresa Teste LTDA",
      address: "Rua das Flores, 123",
      city: "São Paulo",
      state: "SP",
      zipCode: "01234567",
      status: ClientStatus.ACTIVE,
    },
  });

  console.log("✅ Test client created:", client.name);

  // Create sample products
  const product1 = await prisma.product.upsert({
    where: { slug: "sistema-erp" },
    update: {},
    create: {
      category: ProductType.SAAS,
      name: "Sistema ERP Completo",
      slug: "sistema-erp",
      description: "Sistema de gestão empresarial completo com módulos de financeiro, estoque, vendas, compras e relatórios.",
      shortDescription: "ERP completo para gestão empresarial",
      features: [
        "Gestão financeira completa",
        "Controle de estoque",
        "Módulo de vendas e PDV",
        "Compras e fornecedores",
        "Relatórios gerenciais",
        "Emissão de NF-e/NFC-e",
        "Integração bancária",
        "Multi-empresas",
      ] as any,
      gallery: [] as any,
      demoUrl: "https://demo.cnai.com.br/erp",
      pricingModel: PricingModel.RECURRING,
      published: true,
      sortOrder: 1,
      metaTitle: "Sistema ERP - CN AI Developers",
      metaDescription: "Sistema ERP completo para gestão empresarial",
    },
  });

  const product2 = await prisma.product.upsert({
    where: { slug: "app-delivery" },
    update: {},
    create: {
      category: ProductType.MOBILE_APP,
      name: "App Delivery Próprio",
      slug: "app-delivery",
      description: "Aplicativo de delivery próprio para restaurantes e comércios. Sem taxas por pedido, controle total.",
      shortDescription: "App de delivery sem taxas",
      features: [
        "App iOS e Android",
        "Painel administrativo web",
        "Gestão de pedidos em tempo real",
        "Programa de fidelidade",
        "Cupons de desconto",
        "Integração com impressoras",
        "Relatórios de vendas",
        "Suporte técnico incluso",
      ] as any,
      gallery: [] as any,
      demoUrl: "https://demo.cnai.com.br/delivery",
      pricingModel: PricingModel.RECURRING,
      published: true,
      sortOrder: 2,
    },
  });

  const product3 = await prisma.product.upsert({
    where: { slug: "site-institucional" },
    update: {},
    create: {
      category: ProductType.WEBSITE,
      name: "Site Institucional Profissional",
      slug: "site-institucional",
      description: "Site institucional moderno, responsivo e otimizado para SEO. Inclui CMS para gestão de conteúdo.",
      shortDescription: "Site profissional com CMS",
      features: [
        "Design responsivo",
        "CMS para conteúdo",
        "Otimização SEO",
        "Blog integrado",
        "Formulários de contato",
        "Integração WhatsApp",
        "Analytics integrado",
        "Hospedagem inclusa 1 ano",
      ] as any,
      gallery: [] as any,
      demoUrl: "https://demo.cnai.com.br/site",
      pricingModel: PricingModel.ONE_TIME,
      published: true,
      sortOrder: 3,
    },
  });

  console.log("✅ Sample products created");

  // Create plans for ERP
  await prisma.plan.upsert({
    where: { id: BigInt(1) },
    update: {},
    create: {
      id: BigInt(1),
      productId: product1.id,
      name: "Básico",
      description: "Ideal para pequenas empresas",
      price: 99.90,
      period: PlanPeriod.MONTHLY,
      setupFee: 299.90,
      userLimit: 3,
      trialDays: 7,
      toleranceDays: 5,
      features: ["Financeiro", "Estoque", "Vendas", "Relatórios básicos", "NF-e (até 100/mês)"] as any,
      blockedFeatures: ["Multi-empresas", "API avançada", "Integração bancária automática"] as any,
      isActive: true,
      sortOrder: 1,
    },
  });

  await prisma.plan.upsert({
    where: { id: BigInt(2) },
    update: {},
    create: {
      id: BigInt(2),
      productId: product1.id,
      name: "Profissional",
      description: "Para empresas em crescimento",
      price: 199.90,
      period: PlanPeriod.MONTHLY,
      setupFee: 499.90,
      userLimit: 10,
      trialDays: 15,
      toleranceDays: 5,
      features: ["Tudo do Básico", "Compras", "CRM", "Relatórios avançados", "NF-e ilimitado", "Integração bancária"] as any,
      blockedFeatures: ["Multi-empresas", "API avançada"] as any,
      isActive: true,
      sortOrder: 2,
    },
  });

  await prisma.plan.upsert({
    where: { id: BigInt(3) },
    update: {},
    create: {
      id: BigInt(3),
      productId: product1.id,
      name: "Enterprise",
      description: "Para grandes empresas",
      price: 499.90,
      period: PlanPeriod.MONTHLY,
      setupFee: 999.90,
      userLimit: 50,
      trialDays: 30,
      toleranceDays: 10,
      features: ["Tudo do Profissional", "Multi-empresas", "API completa", "Suporte prioritário", "SLA 99.9%", "Treinamento incluso"] as any,
      isActive: true,
      sortOrder: 3,
    },
  });

  // Create plans for App Delivery
  await prisma.plan.upsert({
    where: { id: BigInt(4) },
    update: {},
    create: {
      id: BigInt(4),
      productId: product2.id,
      name: "Starter",
      description: "Para começar seu delivery",
      price: 149.90,
      period: PlanPeriod.MONTHLY,
      setupFee: 499.90,
      userLimit: 5,
      trialDays: 7,
      toleranceDays: 5,
      features: ["App próprio", "Painel admin", "Pedidos ilimitados", "Fidelidade básico"] as any,
      isActive: true,
      sortOrder: 1,
    },
  });

  await prisma.plan.upsert({
    where: { id: BigInt(5) },
    update: {},
    create: {
      id: BigInt(5),
      productId: product2.id,
      name: "Pro",
      description: "Para delivery estabelecido",
      price: 299.90,
      period: PlanPeriod.MONTHLY,
      setupFee: 799.90,
      userLimit: 20,
      trialDays: 15,
      toleranceDays: 5,
      features: ["Tudo do Starter", "Cupons avançados", "Relatórios completos", "Integração iFood", "Múltiplas filiais"] as any,
      isActive: true,
      sortOrder: 2,
    },
  });

  // Create plan for Site Institucional (one-time)
  await prisma.plan.upsert({
    where: { id: BigInt(6) },
    update: {},
    create: {
      id: BigInt(6),
      productId: product3.id,
      name: "Pagamento Único",
      description: "Site completo, sem mensalidade",
      price: 2990.00,
      period: PlanPeriod.MONTHLY,
      setupFee: 0,
      trialDays: 0,
      toleranceDays: 0,
      features: ["Site completo", "CMS", "SEO", "1 ano hospedagem", "Suporte 90 dias"] as any,
      isActive: true,
      sortOrder: 1,
    },
  });

  console.log("✅ Plans created");

  // Create system settings
  const settings = [
    { key: "company_name", value: "CN AI Developers", description: "Nome da empresa", category: "general", isPublic: true },
    { key: "company_slogan", value: "Tecnologia, Inteligência e Desenvolvimento", description: "Slogan da empresa", category: "general", isPublic: true },
    { key: "support_email", value: "suporte@cnai.com.br", description: "E-mail de suporte", category: "general", isPublic: true },
    { key: "support_whatsapp", value: "5511999999999", description: "WhatsApp de suporte", category: "general", isPublic: true },
    { key: "default_tolerance_days", value: 3, description: "Dias de tolerância padrão", category: "billing" },
    { key: "suspension_days", value: 5, description: "Dias para suspensão após vencimento", category: "billing" },
    { key: "auto_suspend_enabled", value: true, description: "Suspensão automática habilitada", category: "billing" },
    { key: "pagbank_environment", value: "sandbox", description: "Ambiente PagBank", category: "payment" },
    { key: "currency", value: "BRL", description: "Moeda padrão", category: "general", isPublic: true },
    { key: "timezone", value: "America/Sao_Paulo", description: "Fuso horário", category: "general" },
  ];

  for (const setting of settings) {
    await prisma.systemSetting.upsert({
      where: { key: setting.key },
      update: {},
      create: setting,
    });
  }

  console.log("✅ System settings created");

  // Create sample project for test client
  const plan = await prisma.plan.findFirst({ where: { productId: product1.id, sortOrder: 1 } });
  if (plan) {
    const project = await prisma.project.upsert({
      where: { id: BigInt(1) },
      update: {},
      create: {
        id: BigInt(1),
        clientId: client.id,
        name: "ERP Empresa Teste",
        commercialName: "Sistema de Gestão - Empresa Teste",
        description: "Implementação do ERP para controle financeiro e estoque",
        category: ProjectCategory.ERP,
        type: ProjectType.SAAS,
        status: ProjectStatus.ACTIVE,
        planId: plan.id,
        deploymentFee: plan.setupFee,
        monthlyFee: plan.price,
        dueDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
        urlAccess: "https://empresa-teste.cnai.com.br",
        urlAdmin: "https://empresa-teste.cnai.com.br/admin",
      },
    });

    // Create subscription
    await prisma.subscription.upsert({
      where: { id: BigInt(1) },
      update: {},
      create: {
        id: BigInt(1),
        clientId: client.id,
        projectId: project.id,
        planId: plan.id,
        status: SubscriptionStatus.ACTIVE,
        currentPeriodStart: new Date(),
        currentPeriodEnd: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
        autoRenew: true,
      },
    });

    console.log("✅ Sample project and subscription created");
  }

  console.log("🎉 Database seed completed successfully!");
}

main()
  .catch((e) => {
    console.error("❌ Seed error:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });