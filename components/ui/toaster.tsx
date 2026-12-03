"use client";

import * as React from "react";
import { cn } from "@/lib/utils";
import { X } from "lucide-react";

interface Toast {
  id: number;
  title?: string;
  description?: string;
  variant?: "default" | "destructive" | "success";
}

const Toast = React.forwardRef<HTMLDivElement, Toast & { onClose: () => void }>(
  ({ className, title, description, variant = "default", onClose, ...props }, ref) => {
    React.useEffect(() => {
      const timer = setTimeout(() => onClose(), 5000);
      return () => clearTimeout(timer);
    }, [onClose]);

    return (
      <div
        ref={ref}
        className={cn(
          "flex items-start gap-3 rounded-lg border p-4 shadow-lg animate-in slide-in-from-right duration-300",
          "bg-card text-card-foreground",
          {
            "border-destructive/50 bg-destructive/10": variant === "destructive",
            "border-green-500/50 bg-green-500/10": variant === "success",
          },
          className
        )}
        {...props}
      >
        <div className="flex-1">
          {title && <div className="font-semibold">{title}</div>}
          {description && <div className="text-sm text-muted-foreground mt-1">{description}</div>}
        </div>
        <button
          onClick={onClose}
          className="text-muted-foreground hover:text-foreground p-1"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
    );
  }
);
Toast.displayName = "Toast";

const ToastContext = React.createContext<{
  toast: ({ title, description, variant }: Omit<Toast, "id">) => number;
  dismiss: (id: number) => void;
} | null>(null);

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = React.useState<Toast[]>([]);

  const toast = React.useCallback(({ title, description, variant }: Omit<Toast, "id">) => {
    const id = Date.now();
    setToasts((prev) => [...prev, { id, title, description, variant }]);
    return id;
  }, []);

  const dismiss = React.useCallback((id: number) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  return (
    <ToastContext.Provider value={{ toast, dismiss }}>
      {children}
      <div className="fixed bottom-4 right-4 z-50 flex flex-col gap-2 w-80">
        {toasts.map((t) => (
          <Toast key={t.id} {...t} onClose={() => dismiss(t.id)} />
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const context = React.useContext(ToastContext);
  if (!context) {
    return {
      toast: ({ title, description, variant }: Omit<Toast, "id">) => {
        console.warn("useToast used outside ToastProvider", { title, description, variant });
      },
      dismiss: () => {},
    };
  }
  return context;
}