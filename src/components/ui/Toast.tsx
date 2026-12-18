import type { ReactNode } from "react";
import { Check, CircleAlert, Info } from "lucide-react";

export function Toast({ tone = "info", children }: { tone?: "info" | "success" | "error"; children: ReactNode }) {
  const styles = {
    info: "border-confirmed bg-toast-info-surface text-confirmed",
    success: "border-success bg-toast-success-surface text-success",
    error: "border-priority-critical bg-toast-error-surface text-priority-critical",
  }[tone];
  const Icon = tone === "success" ? Check : tone === "error" ? CircleAlert : Info;
  return (
    <div role="status" className={`flex items-center gap-3 rounded-control border px-4 py-3 text-sm font-semibold shadow-popover ${styles}`}>
      <Icon aria-hidden="true" className="size-5 shrink-0" />
      <div className="flex min-w-0 flex-1 items-center gap-2">{children}</div>
    </div>
  );
}
