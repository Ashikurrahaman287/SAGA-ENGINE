import type { Metadata } from "next";
import Link from "next/link";
import {
  Activity,
  Boxes,
  Database,
  HardDrive,
  History,
  Send,
  Server,
  Users,
} from "lucide-react";
import { SummaryCard } from "@/components/dashboard/summary-card";
import { EmptyState } from "@/components/ui/empty-state";
import { PageHeader } from "@/components/ui/page-header";
import { StatusPill } from "@/components/ui/status-pill";
import { getSupabaseConnectionStatus } from "@/lib/supabase/status";

export const metadata: Metadata = {
  title: "Overview",
  description: "SAGA Engine operational dashboard overview.",
};

const summaryCards = [
  {
    title: "Telegram Accounts",
    value: "Not connected",
    detail: "Telegram integration is awaiting configuration",
    icon: Users,
  },
  {
    title: "Groups",
    value: "Awaiting integration",
    detail: "No synchronized group data is available",
    icon: Boxes,
  },
  {
    title: "Campaigns",
    value: "No data available",
    detail: "Campaign modules are not implemented yet",
    icon: Send,
  },
  {
    title: "Pending Executions",
    value: "Not configured",
    detail: "Execution queue is awaiting backend integration",
    icon: Activity,
  },
];

export default async function DashboardPage() {
  const supabaseStatus = await getSupabaseConnectionStatus();
  const supabaseTone = supabaseStatus.status === "connected"
    ? "success" as const
    : supabaseStatus.status === "connection-failed"
      ? "danger" as const
      : "neutral" as const;

  const components = [
    { name: "Dashboard", status: "Ready", icon: HardDrive, tone: "success" as const },
    { name: "Supabase", status: supabaseStatus.label, icon: Database, tone: supabaseTone },
    { name: "Local Worker", status: "Not configured", icon: Server, tone: "neutral" as const },
    { name: "Telegram Integration", status: "Not configured", icon: Activity, tone: "neutral" as const },
  ];

  return (
    <>
      <PageHeader
        title="Overview"
        description="This is the SAGA Engine operational dashboard. External systems are not connected yet."
      />

      <section aria-labelledby="summary-heading">
        <h2 id="summary-heading" className="mb-3 text-sm font-semibold text-slate-300">
          Operational summary
        </h2>
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {summaryCards.map((card) => (
            <SummaryCard key={card.title} {...card} />
          ))}
        </div>
      </section>

      <div className="mt-6 grid gap-6 xl:grid-cols-[minmax(0,1.35fr)_minmax(320px,.65fr)]">
        <section className="rounded-xl border border-white/8 bg-[var(--navy-800)]" aria-labelledby="system-status-heading">
          <div className="flex items-center justify-between border-b border-white/8 px-5 py-4">
            <div>
              <h2 id="system-status-heading" className="text-sm font-semibold text-white">
                System components
              </h2>
              <p className="mt-1 text-xs text-slate-500">Verified local application status</p>
            </div>
          </div>
          <div className="divide-y divide-white/8">
            {components.map((component) => {
              const Icon = component.icon;
              return (
                <div className="flex items-center gap-3 px-5 py-4" key={component.name}>
                  <span className="grid size-9 place-items-center rounded-lg border border-white/8 bg-white/[0.03] text-slate-400">
                    <Icon aria-hidden="true" size={17} />
                  </span>
                  <span className="flex-1 text-sm font-medium text-slate-200">{component.name}</span>
                  <StatusPill label={component.status} tone={component.tone} />
                </div>
              );
            })}
          </div>
        </section>

        <section className="rounded-xl border border-white/8 bg-[var(--navy-800)]" aria-labelledby="quick-actions-heading">
          <div className="border-b border-white/8 px-5 py-4">
            <h2 id="quick-actions-heading" className="text-sm font-semibold text-white">
              Quick actions
            </h2>
          </div>
          <div className="grid gap-2 p-3">
            <Link href="/accounts" className="rounded-lg border border-white/8 px-4 py-3 text-sm font-medium text-slate-200 transition-colors hover:border-blue-400/30 hover:bg-blue-500/8">
              Manage Accounts
            </Link>
            <Link href="/messages" className="rounded-lg border border-white/8 px-4 py-3 text-sm font-medium text-slate-200 transition-colors hover:border-blue-400/30 hover:bg-blue-500/8">
              Open Message Studio
            </Link>
            <Link href="/campaigns" className="rounded-lg border border-white/8 px-4 py-3 text-sm font-medium text-slate-200 transition-colors hover:border-blue-400/30 hover:bg-blue-500/8">
              Create Campaign
            </Link>
          </div>
        </section>
      </div>

      <section className="mt-6 rounded-xl border border-white/8 bg-[var(--navy-800)]" aria-labelledby="activity-heading">
        <div className="border-b border-white/8 px-5 py-4">
          <h2 id="activity-heading" className="text-sm font-semibold text-white">
            Recent activity
          </h2>
        </div>
        <EmptyState
          icon={History}
          title="No activity recorded yet"
          description="Activity will appear after the execution and audit modules are implemented."
        />
      </section>
    </>
  );
}
