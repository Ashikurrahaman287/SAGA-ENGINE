import type { LucideIcon } from "lucide-react";

 type SummaryCardProps = {
  title: string;
  value: string;
  detail: string;
  icon: LucideIcon;
};

export function SummaryCard({ title, value, detail, icon: Icon }: SummaryCardProps) {
  return (
    <section className="rounded-xl border border-white/8 bg-[var(--navy-800)] p-5">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-sm font-medium text-slate-400">{title}</p>
          <p className="mt-3 text-lg font-semibold text-white">{value}</p>
        </div>
        <span className="grid size-10 place-items-center rounded-lg border border-blue-400/15 bg-blue-500/10 text-blue-300">
          <Icon aria-hidden="true" size={19} strokeWidth={1.8} />
        </span>
      </div>
      <p className="mt-4 border-t border-white/8 pt-3 text-xs text-slate-500">{detail}</p>
    </section>
  );
}
