import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  env: {
    NEXT_PUBLIC_APP_URL: process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000",
    NEXTAUTH_SECRET: process.env.NEXTAUTH_SECRET || "your-secret-key-here-change-in-production",
    NEXTAUTH_URL: process.env.NEXTAUTH_URL || "http://localhost:3000",
    DATABASE_URL: process.env.DATABASE_URL || "",
    PAGBANK_API_KEY: process.env.PAGBANK_API_KEY || "",
    PAGBANK_WEBHOOK_SECRET: process.env.PAGBANK_WEBHOOK_SECRET || "",
  },
};

export default nextConfig;