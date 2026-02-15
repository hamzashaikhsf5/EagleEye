import { useState } from "react";
import { Link, useLocation } from "wouter";
import { useAuth } from "@/lib/auth";
import { motion, AnimatePresence } from "motion/react";
import {
  LayoutDashboard,
  Map,
  Key,
  CreditCard,
  Calendar,
  ChevronRight,
  Search,
  Bell,
  LogOut,
  Menu,
  X,
  Settings,
} from "lucide-react";

function cn(...classes: (string | boolean | undefined)[]) {
  return classes.filter(Boolean).join(" ");
}

type NavItemConfig = {
  path: string;
  label: string;
  icon: any;
};

const navItems: NavItemConfig[] = [
  { path: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { path: "/courses", label: "Courses", icon: Map },
  { path: "/credentials", label: "Credentials", icon: Key },
  { path: "/payment-cards", label: "Cards & Billing", icon: CreditCard },
  { path: "/bookings", label: "My Bookings", icon: Calendar },
];

export function AppLayout({ children }: { children: React.ReactNode }) {
  const { user, signOut } = useAuth();
  const [location] = useLocation();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  const isAdminMode =
    typeof window !== "undefined" &&
    (new URLSearchParams(window.location.search).get("admin") === "1");

  const allNavItems = isAdminMode
    ? [...navItems, { path: "/admin", label: "Admin", icon: Settings }]
    : navItems;

  const handleSignOut = async () => {
    await signOut();
    window.location.href = "/auth";
  };

  const initials = user?.email
    ? user.email.substring(0, 2).toUpperCase()
    : "??";

  const NavItem = ({ item }: { item: NavItemConfig }) => {
    const Icon = item.icon;
    const isActive = location === item.path;

    return (
      <Link href={item.path}>
        <button
          onClick={() => setIsMobileMenuOpen(false)}
          className={cn(
            "flex items-center gap-3 px-4 py-3 rounded-2xl transition-all duration-300 font-bold text-sm w-full text-left",
            isActive
              ? "bg-[var(--eagle-green)] text-white shadow-lg"
              : "text-[var(--eagle-text)]/50 hover:bg-[var(--eagle-green-light)] hover:text-[var(--eagle-text)]"
          )}
        >
          <Icon size={18} />
          {item.label}
        </button>
      </Link>
    );
  };

  return (
    <div className="min-h-screen bg-[var(--eagle-green-light)] flex text-[var(--eagle-text)] font-sans">
      <aside className="hidden lg:flex flex-col w-[280px] bg-card border-r border-[var(--eagle-border)] h-screen sticky top-0 p-6">
        <Link href="/dashboard">
          <div className="flex items-center gap-3 mb-12 px-2 cursor-pointer">
            <div className="w-12 h-12 bg-[var(--eagle-green)] rounded-2xl flex items-center justify-center">
              <svg viewBox="0 0 24 24" fill="none" className="w-7 h-7 text-white" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z" />
                <circle cx="12" cy="12" r="3" />
              </svg>
            </div>
            <div>
              <h2 className="font-black text-xl tracking-tighter leading-none">Eagle Eye</h2>
              <p className="text-[10px] font-bold text-[var(--eagle-text-muted)] uppercase tracking-[0.2em] mt-1">
                Agent AI
              </p>
            </div>
          </div>
        </Link>

        <nav className="flex-1 space-y-1">
          {allNavItems.map((item) => (
            <NavItem key={item.path} item={item} />
          ))}
        </nav>

        <div className="mt-auto space-y-4 pt-6 border-t border-[var(--eagle-green-light)]">
          <div className="bg-[var(--eagle-green-light)] p-4 rounded-2xl">
            <div className="flex items-center gap-3 mb-3">
              <div className="w-8 h-8 rounded-lg bg-[var(--eagle-green)] flex items-center justify-center text-white text-xs font-bold">
                {initials}
              </div>
              <div className="leading-tight min-w-0 flex-1">
                <p className="text-sm font-bold truncate">{user?.email || "User"}</p>
                <p className="text-[10px] text-[var(--eagle-text-muted)] font-bold uppercase">
                  Pro Tier
                </p>
              </div>
            </div>
          </div>
          <button
            onClick={handleSignOut}
            className="w-full flex items-center gap-3 px-4 py-3 rounded-2xl text-red-500 font-bold text-sm hover:bg-red-50 dark:hover:bg-red-900/20 transition-all"
          >
            <LogOut size={18} />
            Sign Out
          </button>
        </div>
      </aside>

      <div className="lg:hidden fixed top-0 left-0 right-0 h-16 bg-card border-b border-[var(--eagle-border)] px-4 flex items-center justify-between z-40">
        <Link href="/dashboard">
          <div className="flex items-center gap-2 cursor-pointer">
            <div className="w-9 h-9 bg-[var(--eagle-green)] rounded-xl flex items-center justify-center">
              <svg viewBox="0 0 24 24" fill="none" className="w-5 h-5 text-white" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z" />
                <circle cx="12" cy="12" r="3" />
              </svg>
            </div>
            <span className="font-black tracking-tighter text-lg">Eagle Eye</span>
          </div>
        </Link>
        <button
          onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
          className="p-2 hover:bg-[var(--eagle-green-light)] rounded-xl transition-colors"
        >
          {isMobileMenuOpen ? <X size={24} /> : <Menu size={24} />}
        </button>
      </div>

      <AnimatePresence>
        {isMobileMenuOpen && (
          <motion.div
            initial={{ opacity: 0, x: -100 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -100 }}
            className="fixed inset-0 bg-card z-[41] p-6 lg:hidden flex flex-col"
          >
            <div className="flex justify-between items-center mb-12">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 bg-[var(--eagle-green)] rounded-2xl flex items-center justify-center">
                  <svg viewBox="0 0 24 24" fill="none" className="w-7 h-7 text-white" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z" />
                    <circle cx="12" cy="12" r="3" />
                  </svg>
                </div>
                <span className="font-black text-2xl">Eagle Eye</span>
              </div>
              <button onClick={() => setIsMobileMenuOpen(false)} className="p-2">
                <X size={24} />
              </button>
            </div>
            <nav className="space-y-4 flex-1">
              {allNavItems.map((item) => (
                <NavItem key={item.path} item={item} />
              ))}
            </nav>
            <div className="pt-6 border-t border-[var(--eagle-green-light)]">
              <button
                onClick={handleSignOut}
                className="w-full flex items-center gap-3 p-4 rounded-2xl bg-[var(--eagle-green-light)] font-bold text-red-500"
              >
                <LogOut size={18} /> Sign Out
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <main className="flex-1 min-w-0 pt-16 lg:pt-0">
        <header className="h-16 bg-card border-b border-[var(--eagle-border)] px-8 hidden lg:flex items-center justify-between sticky top-0 z-30">
          <div className="flex items-center gap-4 flex-1 max-w-xl">
            <div className="relative flex-1 group">
              <Search
                size={18}
                className="absolute left-4 top-1/2 -translate-y-1/2 text-[var(--eagle-text-muted)] group-focus-within:text-[var(--eagle-green)] transition-colors"
              />
              <input
                type="text"
                placeholder="Search courses, bookings, or help..."
                className="w-full bg-[var(--eagle-green-light)] border-none rounded-2xl py-2.5 pl-11 pr-4 text-sm focus:ring-2 focus:ring-[var(--eagle-green)]/10 outline-none transition-all"
              />
            </div>
          </div>

          <div className="flex items-center gap-4">
            <button className="p-2.5 text-[var(--eagle-text-muted)] hover:text-[var(--eagle-green)] transition-colors relative bg-[var(--eagle-green-light)] rounded-xl">
              <Bell size={20} />
            </button>
            <div className="h-8 w-px bg-[var(--eagle-border)] mx-2" />
            <div className="flex items-center gap-3 bg-[var(--eagle-green-light)] p-1.5 pr-4 rounded-2xl hover:bg-[var(--eagle-border)]/50 transition-colors cursor-pointer border border-[var(--eagle-border)]/50">
              <div className="w-9 h-9 rounded-xl bg-[var(--eagle-green)] flex items-center justify-center text-white font-bold text-sm shadow-sm">
                {initials}
              </div>
              <div className="leading-tight">
                <p className="text-xs font-black truncate max-w-[120px]">{user?.email || "User"}</p>
                <p className="text-[9px] font-bold text-emerald-600 uppercase">Premium</p>
              </div>
            </div>
          </div>
        </header>

        <div className="p-6 md:p-8 lg:p-10 max-w-[1440px] mx-auto">
          {children}
        </div>
      </main>
    </div>
  );
}
