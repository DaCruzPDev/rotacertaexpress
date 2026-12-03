import type { Metadata } from "next";
import { JetBrains_Mono } from "next/font/google";
import "./globals.css";
import { AuthProvider } from "@/components/providers/auth-provider";
import { ClientLayout } from "./layout.client";

const jMon = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-jMono",
  display: "swap",
});

export const metadata: Metadata = {
  title: "CN AI Developers",
  description: "Tecnologia, Inteligência e Desenvolvimento",
  icons: {
    icon: "/favicon.ico",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="pt-BR" suppressHydrationWarning>
      <body className={`${jMon.variable} font-sans antialiased min-h-screen`}>
        <AuthProvider>
          <ClientLayout>{children}</ClientLayout>
        </AuthProvider>
      </body>
    </html>
  );
}