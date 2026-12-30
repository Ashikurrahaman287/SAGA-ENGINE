import type { LucideIcon } from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";

 type ModulePlaceholderProps = {
  title: string;
  description: string;
  icon: LucideIcon;
};

export function ModulePlaceholder({ title, description, icon: Icon }: ModulePlaceholderProps) {
  return (
    <>
      <PageHeader title={title} description={description} />
      <section className="rounded-xl border border-white/8 bg-[var(--navy-800)]">
        <div className="flex min-h-[420px] flex-col items-center justify-center px-6 py-16 text-center">
          <span className="grid size-12 place-items-center rounded-xl border border-blue-400/15 bg-blue-500/10 text-blue-300">
            <Icon aria-hidden="true" size={22} strokeWidth={1.8} />
          </span>
          <h2 className="mt-5 text-base font-semibold text-white">Module not implemented</h2>
          <p className="mt-2 max-w-md text-sm leading-6 text-slate-500">
            This interface is a foundation placeholder. It will be connected after the corresponding implementation task.
          </p>
          <p className="mt-5 rounded-full border border-white/8 bg-white/[0.03] px-3 py-1.5 text-xs font-medium text-slate-400">
            Awaiting implementation
          </p>
        </div>
      </section>
    </>
  );
}
