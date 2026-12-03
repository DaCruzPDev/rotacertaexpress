# CN AI Developers

> Plataforma central de gerenciamento, comercialização e administração de softwares, sites, aplicativos e SaaS.

## 🚀 Visão Geral

A CN AI Developers é uma plataforma completa para gestão de negócios digitais, composta por três ambientes independentes:

- **Painel MASTER** - Controle absoluto para o proprietário e administradores internos
- **Painel do CLIENTE** - Ambiente exclusivo para cada cliente gerenciar seus projetos
- **LOJA** - Vitrine pública para comercialização de produtos digitais

## 🛠 Stack Tecnológico

| Camada | Tecnologia |
|--------|------------|
| **Frontend** | Next.js 15 (App Router), React 19, TypeScript |
| **UI** | Tailwind CSS, shadcn/ui, Lucide React |
| **Estado** | Zustand, React Context |
| **Forms** | React Hook Form + Zod |
| **Gráficos** | Recharts |
| **Auth** | NextAuth.js (Credentials) |
| **Backend** | Next.js API Routes |
| **Database** | PostgreSQL 15 + Prisma ORM |
| **Cache/Queue** | Redis + BullMQ |
| **Pagamentos** | PagBank API |
| **Email** | Resend |
| **Deploy** | Docker, Vercel |

## 📋 Pré-requisitos

- Node.js 20+
- PostgreSQL 15+
- Redis 7+
- Conta PagBank (para pagamentos)
- Conta Resend (para emails)

## 🔧 Instalação

### 1. Clone e instale dependências

```bash
cd cn-ai-developers
npm install
```

### 2. Configure variáveis de ambiente

```bash
cp .env.example .env
```

Edite o arquivo `.env` com suas credenciais:

```env
# Database
DATABASE_URL="postgresql://cn_ai:cn_ai_password@localhost:5432/cn_ai_developers"

# NextAuth
NEXTAUTH_URL="http://localhost:3000"
NEXTAUTH_SECRET="your-super-secret-key-change-in-production-min-32-chars"

# PagBank
PAGBANK_API_KEY="sua_chave_api"
PAGBANK_API_SECRET="seu_secret"
PAGBANK_WEBHOOK_SECRET="seu_webhook_secret"
PAGBANK_ENVIRONMENT="sandbox"

# Email
RESEND_API_KEY="sua_chave_resend"

# App
NEXT_PUBLIC_APP_URL="http://localhost:3000"
```

### 3. Suba o banco de dados (Docker)

```bash
docker-compose up -d postgres redis
```

### 4. Configure o banco de dados

```bash
# Gerar cliente Prisma
npm run db:generate

# Criar tabelas
npm run db:push

# Popular com dados de exemplo
npm run db:seed
```

### 5. Inicie o servidor de desenvolvimento

```bash
npm run dev
```

Acesse: http://localhost:3000

## 👤 Credenciais de Teste

Após rodar o seed:

| Usuário | E-mail | Senha | Perfil |
|---------|--------|-------|--------|
| **Master** | admin@cnai.com.br | admin123 | MASTER |
| **Cliente** | cliente@teste.com.br | cliente123 | CLIENT |

## 📁 Estrutura do Projeto

```
cn-ai-developers/
├── app/
│   ├── (auth)/           # Páginas de autenticação
│   ├── api/              # API Routes
│   │   ├── auth/         # NextAuth
│   │   ├── clients/      # CRUD Clientes
│   │   ├── projects/     # CRUD Projetos
│   │   ├── products/     # CRUD Produtos
│   │   ├── plans/        # CRUD Planos
│   │   ├── checkout/     # Checkout PagBank
│   │   ├── webhooks/     # Webhooks PagBank
│   │   └── support/      # Suporte/Chamados
│   ├── dashboard/        # Painel MASTER
│   │   ├── clients/      # Gestão de clientes
│   │   ├── projects/     # Gestão de projetos
│   │   ├── products/     # Gestão de produtos
│   │   ├── finance/      # Financeiro
│   │   ├── support/      # Central de suporte
│   │   ├── bugs/         # Bugs
│   │   ├── reports/      # Relatórios
│   │   └── settings/     # Configurações
│   ├── store/            # Loja pública
│   └── layout.tsx        # Layout raiz
├── components/
│   ├── ui/               # Componentes base (shadcn/ui)
│   ├── layout/           # Sidebar, Header
│   └── providers/        # Context providers
├── lib/
│   ├── auth.ts           # Config NextAuth
│   ├── prisma.ts         # Cliente Prisma
│   ├── pagbank.ts        # Integração PagBank
│   └── utils.ts          # Utilitários
├── prisma/
│   ├── schema.prisma     # Schema do banco
│   └── seed.ts           # Dados iniciais
├── middleware.ts         # Proteção de rotas
├── docker-compose.yml    # Serviços locais
└── Dockerfile            # Build produção
```

## 🔑 Funcionalidades Principais

### Painel MASTER
- ✅ Dashboard com KPIs e gráficos
- ✅ CRM completo de clientes
- ✅ Gestão de projetos multi-tenant
- ✅ Loja de produtos digitais
- ✅ Sistema de planos e assinaturas
- ✅ Integração PagBank (PIX, Cartão, Boleto)
- ✅ Webhooks com idempotência
- ✅ Provisionamento automático
- ✅ Controle de inadimplência
- ✅ Central de suporte e chamados
- ✅ Gestão de bugs
- ✅ Orçamentos e aprovações
- ✅ Relatórios financeiros
- ✅ Auditoria e logs

### Painel do Cliente
- ✅ Visualização de projetos/assinaturas
- ✅ Próximos vencimentos
- ✅ Histórico de pagamentos
- ✅ Abertura de chamados
- ✅ Anexos (prints, vídeos)
- ✅ Acompanhamento de solicitações

### Loja Pública
- ✅ Vitrine de produtos
- ✅ Comparação de planos
- ✅ Checkout integrado
- ✅ Criação de conta no checkout

## 🔐 Segurança

- Row Level Security (RLS) no PostgreSQL
- Autenticação com NextAuth + bcrypt
- Rate limiting nas APIs
- Validação com Zod
- Webhooks com verificação de assinatura
- Auditoria de todas operações administrativas
- LGPD ready (consentimento, exclusão, portabilidade)

## 📦 Deploy

### Docker (Recomendado)

```bash
# Build
docker-compose build

# Produção
docker-compose -f docker-compose.yml -f docker-compose.prod.yml up -d
```

### Vercel (Frontend) + Railway/Render (Backend + DB)

1. Conecte o repositório no Vercel
2. Configure as variáveis de ambiente
3. Deploy automático a cada push

## 🧪 Testes

```bash
# Testes unitários
npm run test

# Testes E2E
npm run test:e2e

# Cobertura
npm run test:coverage
```

## 📜 Scripts Disponíveis

| Comando | Descrição |
|---------|-----------|
| `npm run dev` | Servidor desenvolvimento |
| `npm run build` | Build produção |
| `npm run start` | Servidor produção |
| `npm run lint` | ESLint |
| `npm run db:generate` | Gerar Prisma Client |
| `npm run db:push` | Push schema para DB |
| `npm run db:migrate` | Criar migration |
| `npm run db:studio` | Abrir Prisma Studio |
| `npm run db:seed` | Popular banco |

## 📄 Licença

Proprietário - CN AI Developers

---

**Desenvolvido com ❤️ pela equipe CN AI Developers**