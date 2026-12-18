import type { ReactNode } from "react";

export type BadgeTone = "critical" | "high" | "due" | "confirmed" | "inferred" | "stale" | "conflict" | "success" | "neutral";

const toneClasses: Record<BadgeTone, string> = {
  critical: "bg-priority-critical-surface text-priority-critical",
  high: "bg-priority-high-surface text-priority-high",
  due: "bg-priority-due-surface text-priority-due",
  confirmed: "bg-confirmed-surface text-confirmed",
  inferred: "bg-inferred-surface text-inferred",
  stale: "bg-stale-surface text-stale",
  conflict: "bg-conflict-surface text-conflict",
  success: "bg-success-surface text-success",
  neutral: "bg-surface-raised text-ink-secondary",
};

export function Badge({ tone = "neutral", children, icon }: { tone?: BadgeTone; children: ReactNode; icon?: ReactNode }) {
  return (
    <span className={`inline-flex min-h-6 items-center gap-1.5 rounded-pill px-2.5 py-1 text-xs font-bold leading-none ${toneClasses[tone]}`}>
      {icon}
      {children}
    </span>
  );
}
