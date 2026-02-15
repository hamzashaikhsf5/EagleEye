import { ReactNode } from "react";
import { useRequireAuth } from "@/lib/auth";
import { AppLayout } from "./app-layout";

interface PageShellProps {
  children: ReactNode;
  title?: string;
  subtitle?: string;
}

export function PageShell({ children, title, subtitle }: PageShellProps) {
  const { user, isLoading } = useRequireAuth();

  if (isLoading) {
    return (
      <div className="min-h-screen bg-[var(--eagle-green-light)]">
        <div className="flex items-center justify-center h-screen">
          <div className="flex flex-col items-center gap-4">
            <div className="w-12 h-12 bg-[var(--eagle-green)] rounded-2xl flex items-center justify-center animate-pulse">
              <svg viewBox="0 0 24 24" fill="none" className="w-7 h-7 text-white" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z" />
                <circle cx="12" cy="12" r="3" />
              </svg>
            </div>
            <p className="text-sm font-bold text-[var(--eagle-text-muted)]">Loading...</p>
          </div>
        </div>
      </div>
    );
  }

  if (!user) {
    return null;
  }

  return (
    <AppLayout>
      <div className="space-y-8 animate-in fade-in duration-500">
        {title && (
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div>
              <h1 className="text-3xl font-black text-[var(--eagle-text)] tracking-tight">
                {title}
              </h1>
              {subtitle && (
                <p className="text-[var(--eagle-text-muted)] font-medium mt-1">{subtitle}</p>
              )}
            </div>
          </div>
        )}
        {children}
      </div>
    </AppLayout>
  );
}
