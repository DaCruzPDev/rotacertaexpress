"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import {
  LayoutDashboard,
  CreditCard,
  TicketCheck,
  Bug,
  Package,
  Settings,
  ChevronLeft,
  ChevronRight,
  Bell,
  LogOut,
  User,
  Shield,
  Briefcase,
  DollarSign,
} from "lucide-react";
import { useSession, signOut } from "next-auth/react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator } from "@/components/ui/dropdown-menu";

const navigation = [
  { name: "Dashboard", href: "/client", icon: LayoutDashboard },
  { name: "Meus Sistemas", href: "/client/projects", icon: Briefcase },
  { name: "Assinaturas", href: "/client/subscriptions", icon: CreditCard },
  { name: "Financeiro", href: "/client/finance", icon: DollarSign },
  { name: "Chamados", href: "/client/support", icon: TicketCheck },
  { name: "Configurações", href: "/client/settings", icon: Settings },
];

export function ClientSidebar() {
  const [collapsed, setCollapsed] = useState(false);
  const pathname = usePathname();
  const { data: session } = useSession();

  return (
    <aside
      className={cn(
        "fixed left-0 top-0 z-40 h-screen border-r bg-card transition-all duration-300 flex flex-col",
        collapsed ? "w-16" : "w-64"
      )}
    >
      {/* Header / Logo */}
      <div className={cn("flex items-center justify-between h-16 px-4 border-b", collapsed && "justify-center")}>
        <Link href="/client" className="flex items-center gap-2">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary text-primary-foreground">
            <Shield className="h-5 w-5" />
          </div>
          {!collapsed && (
            <span className="font-bold text-lg">CN AI</span>
          )}
        </Link>
        <Button
          variant="ghost"
          size="icon"
          onClick={() => setCollapsed(!collapsed)}
          className={cn("h-8 w-8", collapsed && "rotate-180")}
          aria-label={collapsed ? "Expandir menu" : "Recolher menu"}
        >
          {collapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
        </Button>
      </div>

      {/* Navigation */}
      <nav className="flex-1 overflow-y-auto px-2 py-4 space-y-1" role="navigation" aria-label="Navegação do cliente">
        <div className={cn("px-3 py-2 text-xs font-semibold text-muted-foreground uppercase tracking-wider", collapsed && "hidden")}>
          MEUS SISTEMAS
        </div>
        {navigation.map((item) => {
          const isActive = pathname === item.href || pathname.startsWith(item.href + "/");
          const Icon = item.icon;
          return (
            <Link
              key={item.name}
              href={item.href}
              className={cn(
                "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors",
                "hover:bg-accent hover:text-accent-foreground",
                isActive && "bg-primary/10 text-primary",
                collapsed && "justify-center"
              )}
              title={collapsed ? item.name : undefined}
            >
              <Icon className={cn("h-5 w-5 flex-shrink-0", isActive && "text-primary")} aria-hidden="true" />
              {!collapsed && <span>{item.name}</span>}
            </Link>
          );
        })}

        {/* Quick Stats in Sidebar */}
        {!collapsed && (
          <div className="mt-6 border-t pt-4">
            <div className="px-3 py-2 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
              RESUMO RÁPIDO
            </div>
            <div className="px-3 space-y-3">
              <QuickStat label="Sistemas Ativos" value="3" icon={Briefcase} color="text-blue-400" bgColor="bg-blue-400/10" />
              <QuickStat label="Próximo Vencimento" value="5 dias" icon={Calendar} color="text-yellow-400" bgColor="bg-yellow-400/10" />
              <QuickStat label="Chamados Abertos" value="1" icon={TicketCheck} color="text-orange-400" bgColor="bg-orange-400/10" />
            </div>
          </div>
        )}
      </nav>

      {/* Footer - User Menu */}
      <div className="border-t p-3">
        {collapsed ? (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon" className="w-full justify-center">
                <User className="h-5 w-5" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" sideOffset={5}>
              <DropdownMenuLabel className="text-center">
                <div className="font-medium">{session?.user?.name}</div>
                <div className="text-xs text-muted-foreground">{session?.user?.email}</div>
              </DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={() => signOut({ callbackUrl: "/auth/login" })}>
                <LogOut className="mr-2 h-4 w-4" />
                Sair
              </DropdownMenuItem>
            </DropdownMenuContent          </DropdownMenu>
        ) : (
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary text-primary-foreground">
              <User className="h-5 w-5" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium truncate">{session?.user?.name}</p>
              <p className="text-xs text-muted-foreground truncate">{session?.user?.email}</p>
            </div>
            <Button variant="ghost" size="icon" onClick={() => signOut({ callbackUrl: "/auth/login" })} className="h-8 w-8">
              <LogOut className="h-4 w-4" />
            </Button>
          </div>
        )}
      </div>
    </aside>
  );
}

function QuickStat({ label, value, icon: Icon, color, bgColor }: { label: string; value: string; icon: React.ComponentType<{ className?: string }>; color: string; bgColor: string }) {
  return (
    <div className="flex items-center gap-3 p-2 rounded-lg border">
      <div className={cn("p-2 rounded-lg", bgColor)}>
        <Icon className={cn("h-4 w-4", color)} />
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-xs text-muted-foreground">{label}</p>
        <p className="text-sm font-medium truncate">{value}</p>
      </div>
    </div>
  );
}

import { Calendar } from "lucide-react";