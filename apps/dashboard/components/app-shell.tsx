"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, type ReactNode } from "react";
import {
  Activity,
  Bell,
  Boxes,
  Send,
  FileText,
  LayoutDashboard,
  Menu,
  Search,
  Settings,
  Users,
  X,
} from "lucide-react";

type AppShellProps = {
  children: ReactNode;
};

const navGroups = [
  {
    label: "Main",
    items: [
      { label: "Overview", href: "/dashboard", icon: LayoutDashboard },
      { label: "Accounts", href: "/accounts", icon: Users },
      { label: "Groups", href: "/groups", icon: Boxes },
    ],
  },
  {
    label: "Communication",
    items: [
      { label: "Message Studio", href: "/messages", icon: FileText },
      { label: "Campaigns", href: "/campaigns", icon: Send },
    ],
  },
  {
    label: "Operations",
    items: [
      { label: "Executions", href: "/execution", icon: Activity },
      { label: "Activity Logs", href: "/activity", icon: Bell },
    ],
  },
  {
    label: "System",
    items: [{ label: "Settings", href: "/settings", icon: Settings }],
  },
];

export function AppShell({ children }: AppShellProps) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);

  const activeLabel = navGroups
    .flatMap((group) => group.items)
    .find((item) => pathname === item.href || pathname.startsWith(`${item.href}/`))
    ?.label ?? "Overview";

  const sidebar = (
    <div className="flex h-full flex-col">
      <div className="flex h-16 items-center justify-between border-b border-white/8 px-5">
        <Link href="/dashboard" className="flex items-center gap-3 rounded-md text-white" aria-label="SAGA Engine overview">
          <span className="grid size-9 place-items-center rounded-lg bg-[var(--primary)] shadow-[0_8px_24px_rgba(59,130,246,.24)]">
            <Boxes aria-hidden="true" size={18} strokeWidth={2} />
          </span>
          <span className="text-sm font-semibold tracking-wide">SAGA ENGINE</span>
        </Link>
        <button type="button" className="grid size-9 place-items-center rounded-md text-slate-300 lg:hidden" onClick={() => setMobileOpen(false)} aria-label="Close navigation">
          <X aria-hidden="true" size={20} />
        </button>
      </div>
      <nav className="flex-1 overflow-y-auto px-3 py-5" aria-label="Primary navigation">
        {navGroups.map((group) => (
          <div className="mb-5" key={group.label}>
            <p className="mb-2 px-3 text-[11px] font-semibold uppercase text-slate-500">{group.label}</p>
            <div className="space-y-1">
              {group.items.map((item) => {
                const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
                const Icon = item.icon;
                return (
                  <Link key={item.href} href={item.href} onClick={() => setMobileOpen(false)} aria-current={active ? "page" : undefined} className={`flex min-h-10 items-center gap-3 rounded-lg px-3 text-sm font-medium transition-colors ${active ? "bg-[var(--primary)] text-white shadow-[0_8px_20px_rgba(37,99,235,.18)]" : "text-slate-300 hover:bg-white/6 hover:text-white"}`}>
                    <Icon aria-hidden="true" size={18} strokeWidth={1.8} />
                    <span>{item.label}</span>
                  </Link>
                );
              })}
            </div>
          </div>
        ))}
      </nav>
      <div className="border-t border-white/8 p-4">
        <div className="rounded-lg border border-white/8 bg-white/[0.03] p-3">
          <p className="text-xs font-medium text-slate-400">Session status</p>
          <p className="mt-1 flex items-center gap-2 text-sm text-slate-200">
            <span className="size-2 rounded-full bg-slate-500" aria-hidden="true" />
            Not authenticated
          </p>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[var(--navy-950)] text-[var(--text-primary)]">
      {mobileOpen ? <button type="button" className="fixed inset-0 z-40 bg-black/60 lg:hidden" onClick={() => setMobileOpen(false)} aria-label="Close navigation overlay" /> : null}
      <aside className={`fixed inset-y-0 left-0 z-50 w-[248px] border-r border-white/8 bg-[var(--navy-900)] transition-transform duration-200 lg:translate-x-0 ${mobileOpen ? "translate-x-0" : "-translate-x-full"}`} aria-label="Sidebar">
        {sidebar}
      </aside>
      <div className="lg:pl-[248px]">
        <header className="sticky top-0 z-30 flex h-16 items-center border-b border-white/8 bg-[var(--navy-950)]/95 px-4 backdrop-blur-md sm:px-6 lg:px-8">
          <button type="button" className="mr-3 grid size-10 place-items-center rounded-lg border border-white/10 text-slate-200 lg:hidden" onClick={() => setMobileOpen(true)} aria-label="Open navigation" aria-expanded={mobileOpen}><Menu aria-hidden="true" size={20} /></button>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold text-white">{activeLabel}</p>
            <p className="hidden text-xs text-slate-500 sm:block">SAGA Engine</p>
          </div>
          <div className="hidden max-w-[280px] flex-1 px-4 md:block">
            <div className="flex h-9 items-center gap-2 rounded-lg border border-white/10 bg-white/[0.04] px-3 text-sm text-slate-500"><Search aria-hidden="true" size={16} /><span>Search unavailable</span></div>
          </div>
          <button type="button" className="grid size-10 place-items-center rounded-lg border border-white/10 text-slate-300" aria-label="Notifications unavailable"><Bell aria-hidden="true" size={18} /></button>
          <div className="ml-3 flex items-center gap-2 rounded-lg border border-white/10 px-2 py-1.5">
            <span className="grid size-7 place-items-center rounded-md bg-[var(--navy-700)] text-xs font-semibold text-slate-200">SA</span>
            <div className="hidden sm:block"><p className="text-xs font-medium text-slate-200">Administrator</p><p className="text-[10px] text-slate-500">Session not configured</p></div>
          </div>
        </header>
        <main className="min-h-[calc(100vh-64px)] px-4 py-6 sm:px-6 lg:px-8 lg:py-8">{children}</main>
      </div>
    </div>
  );
}
