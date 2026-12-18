import type { ReactNode } from "react";

export function EmptyState({ title, children, action }: { title: string; children: ReactNode; action?: ReactNode }) {
  return (
    <section className="grid justify-items-start gap-3 rounded-surface border border-line bg-surface p-6" aria-labelledby="empty-state-title">
      <h2 id="empty-state-title" className="font-display text-lg font-bold text-ink">{title}</h2>
      <div className="max-w-prose text-sm leading-6 text-ink-secondary">{children}</div>
      {action}
    </section>
  );
}
