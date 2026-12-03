"use client";

import Link from "next/link";
import { cn } from "@/lib/utils";
import { Shield, Github, Twitter, Linkedin, Mail, Phone, MapPin } from "lucide-react";

export function Footer() {
  return (
    <footer className="border-t bg-card/50">
      <div className="container mx-auto px-4 py-12 lg:py-16">
        <div className="grid gap-8 md:grid-cols-2 lg:grid-cols-4">
          {/* Brand */}
          <div className="lg:col-span-1">
            <Link href="/store" className="flex items-center gap-2 mb-4">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary text-primary-foreground">
                <Shield className="h-6 w-6" />
              </div>
              <span className="font-bold text-xl">CN AI Developers</span>
            </Link>
            <p className="text-sm text-muted-foreground mb-4">
              Tecnologia, Inteligência e Desenvolvimento.
              Soluções digitais completas para seu negócio.
            </p>
            <div className="flex gap-4">
              <a href="#" className="text-muted-foreground hover:text-foreground transition-colors" aria-label="GitHub">
                <Github className="h-5 w-5" />
              </a>
              <a href="#" className="text-muted-foreground hover:text-foreground transition-colors" aria-label="Twitter">
                <Twitter className="h-5 w-5" />
              </a>
              <a href="#" className="text-muted-foreground hover:text-foreground transition-colors" aria-label="LinkedIn">
                <Linkedin className="h-5 w-5" />
              </a>
            </div>
          </div>

          {/* Products */}
          <div>
            <h3 className="font-semibold mb-4">Produtos</h3>
            <ul className="space-y-2 text-sm text-muted-foreground">
              <li><Link href="/store?category=SAAS" className="hover:text-foreground transition-colors">Sistemas SaaS</Link></li>
              <li><Link href="/store?category=MOBILE_APP" className="hover:text-foreground transition-colors">Aplicativos Mobile</Link></li>
              <li><Link href="/store?category=WEBSITE" className="hover:text-foreground transition-colors">Sites Institucionais</Link></li>
              <li><Link href="/store?category=WEB_SYSTEM" className="hover:text-foreground transition-colors">Sistemas Web</Link></li>
              <li><Link href="/store?category=CUSTOM_PLATFORM" className="hover:text-foreground transition-colors">Plataformas Customizadas</Link></li>
            </ul>
          </div>

          {/* Company */}
          <div>
            <h3 className="font-semibold mb-4">Empresa</h3>
            <ul className="space-y-2 text-sm text-muted-foreground">
              <li><Link href="/store/about" className="hover:text-foreground transition-colors">Sobre Nós</Link></li>
              <li><Link href="/store/careers" className="hover:text-foreground transition-colors">Carreiras</Link></li>
              <li><Link href="/store/blog" className="hover:text-foreground transition-colors">Blog</Link></li>
              <li><Link href="/store/privacy" className="hover:text-foreground transition-colors">Política de Privacidade</Link></li>
              <li><Link href="/store/terms" className="hover:text-foreground transition-colors">Termos de Uso</Link></li>
            </ul>
          </div>

          {/* Contact */}
          <div>
            <h3 className="font-semibold mb-4">Contato</h3>
            <ul className="space-y-3 text-sm text-muted-foreground">
              <li className="flex items-center gap-2">
                <Mail className="h-4 w-4" />
                <a href="mailto:contato@cnai.com.br" className="hover:text-foreground transition-colors">contato@cnai.com.br</a>
              </li>
              <li className="flex items-center gap-2">
                <Phone className="h-4 w-4" />
                <a href="tel:+5511999999999" className="hover:text-foreground transition-colors">(11) 99999-9999</a>
              </li>
              <li className="flex items-center gap-2">
                <MapPin className="h-4 w-4" />
                <span>São Paulo - SP, Brasil</span>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-12 pt-8 border-t">
          <p className="text-center text-sm text-muted-foreground">
            © {new Date().getFullYear()} CN AI Developers. Todos os direitos reservados.
          </p>
        </div>
      </div>
    </footer>
  );
}