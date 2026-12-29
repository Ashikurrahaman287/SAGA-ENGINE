import { Activity, Layers3 } from "lucide-react";
import { siteConfig } from "@/lib/site";

export function AppShell() {
  return (
    <div className="min-h-screen bg-[var(--canvas)] text-[var(--ink)]">
      <header className="border-b border-[var(--line)] bg-white">
        <div className="mx-auto flex min-h-18 max-w-6xl items-center justify-between gap-4 px-5 sm:px-8 lg:px-12">
          <div className="flex items-center gap-3">
            <span className="grid size-10 place-items-center rounded-lg bg-[var(--ink)] text-white">
              <Layers3 aria-hidden="true" size={19} strokeWidth={1.8} />
            </span>
            <span className="text-sm font-semibold uppercase tracking-[0.08em]">
              {siteConfig.name}
            </span>
          </div>
          <span className="rounded-full border border-[var(--line)] px-3 py-1.5 text-xs font-medium text-[var(--muted)]">
            {siteConfig.environment}
          </span>
        </div>
      </header>

      <main className="mx-auto flex min-h-[calc(100vh-73px)] w-full max-w-6xl flex-col justify-center px-5 py-16 sm:px-8 lg:px-12">
        <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[var(--accent)]">
          Repository foundation
        </p>
        <h1 className="mt-5 text-4xl font-semibold sm:text-5xl">
          {siteConfig.name}
        </h1>
        <p className="mt-4 max-w-2xl text-lg leading-8 text-[var(--muted)]">
          {siteConfig.description}
        </p>

        <div className="mt-10 flex flex-wrap items-center gap-x-3 gap-y-2 border-t border-[var(--line)] pt-6 text-sm">
          <Activity
            aria-hidden="true"
            className="text-[var(--accent)]"
            size={17}
            strokeWidth={1.8}
          />
          <span className="font-medium">Development environment initialized.</span>
          <span className="text-[var(--muted)]">Task 01 | Repository setup</span>
        </div>
      </main>
    </div>
  );
}