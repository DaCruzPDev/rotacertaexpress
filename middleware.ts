import { withAuth } from "next-auth/middleware";
import { NextResponse } from "next/server";

export default withAuth(
  function middleware(req) {
    const token = req.nextauth.token;
    const path = req.nextUrl.pathname;

    // Admin routes - only MASTER and ADMIN
    if (path.startsWith("/dashboard/admin")) {
      if (token?.role !== "MASTER" && token?.role !== "ADMIN") {
        return NextResponse.redirect(new URL("/dashboard", req.url));
      }
    }

    // Finance routes - MASTER, ADMIN, FINANCE
    if (path.startsWith("/dashboard/finance")) {
      if (!["MASTER", "ADMIN", "FINANCE"].includes(token?.role || "")) {
        return NextResponse.redirect(new URL("/dashboard", req.url));
      }
    }

    // Support routes - MASTER, ADMIN, SUPPORT, DEVELOPER
    if (path.startsWith("/dashboard/support") || path.startsWith("/dashboard/bugs")) {
      if (!["MASTER", "ADMIN", "SUPPORT", "DEVELOPER"].includes(token?.role || "")) {
        return NextResponse.redirect(new URL("/dashboard", req.url));
      }
    }

    // Reports - MASTER, ADMIN, FINANCE
    if (path.startsWith("/dashboard/reports")) {
      if (!["MASTER", "ADMIN", "FINANCE"].includes(token?.role || "")) {
        return NextResponse.redirect(new URL("/dashboard", req.url));
      }
    }

    // Client area - only CLIENT and PROJECT_ADMIN
    if (path.startsWith("/client")) {
      if (!["CLIENT", "PROJECT_ADMIN", "MASTER", "ADMIN"].includes(token?.role || "")) {
        return NextResponse.redirect(new URL("/dashboard", req.url));
      }
    }

    // API route protection
    if (path.startsWith("/api/")) {
      // Public APIs (no auth required)
      const publicApis = [
        "/api/auth",
        "/api/webhooks",
        "/api/products", // GET only for store
        "/api/plans",    // GET only for store
      ];

      const isPublicApi = publicApis.some(api => path.startsWith(api));
      const isGetRequest = req.method === "GET";

      // Allow public GET on products/plans for store
      if ((path.startsWith("/api/products") || path.startsWith("/api/plans")) && isGetRequest) {
        return NextResponse.next();
      }

      if (!isPublicApi && !token) {
        return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
      }
    }

    return NextResponse.next();
  },
  {
    callbacks: {
      authorized: ({ token, req }) => {
        // Allow access to auth pages without token
        if (req.nextUrl.pathname.startsWith("/auth")) {
          return true;
        }
        // Allow public store access
        if (req.nextUrl.pathname.startsWith("/store") || req.nextUrl.pathname.startsWith("/checkout")) {
          return true;
        }
        // Require token for dashboard
        if (req.nextUrl.pathname.startsWith("/dashboard")) {
          return !!token;
        }
        // Require token for client area
        if (req.nextUrl.pathname.startsWith("/client")) {
          return !!token;
        }
        // Allow all other paths (including API webhooks)
        return true;
      },
    },
  }
);

export const config = {
  matcher: [
    "/dashboard/:path*",
    "/client/:path*",
    "/api/:path*",
    "/auth/:path*",
    "/store/:path*",
    "/checkout/:path*",
  ],
};