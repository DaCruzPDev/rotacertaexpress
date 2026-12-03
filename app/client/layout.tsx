import { cn } from "@/lib/utils";
import { ClientHeader } from "@/components/layout/client-header";
import { ClientSidebar } from "@/components/layout/client-sidebar";

export default function ClientLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen bg-background">
      <ClientSidebar />
      <div className={cn("transition-all duration-300", "lg:pl-64")}>
        <ClientHeader />
        <main className="p-4 lg:p-6">
          {children}
        </main>
      </div>
    </div>
  );
}