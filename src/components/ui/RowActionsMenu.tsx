"use client";

import { useState } from "react";
import { MoreHorizontal } from "lucide-react";
import { useWorkRadar } from "@/components/shell/WorkRadarShell";
import { Dialog } from "@/components/ui/Dialog";
import { Button } from "@/components/ui/Button";

export function RowActionsMenu({ itemId }: { itemId: string }) {
  const { snapshot, applyAction } = useWorkRadar();
  const [open, setOpen] = useState(false);
  const [pending, setPending] = useState<"assign" | "mark-done" | "snooze" | null>(null);
  const [assigneeId, setAssigneeId] = useState(snapshot.workItems.find((item) => item.id === itemId)?.ownerId ?? "priya-nair");
  const [duration, setDuration] = useState("1");
  const item = snapshot.workItems.find((candidate) => candidate.id === itemId);
  const title = pending === "assign" ? "Assign work"
    : pending === "mark-done" ? "Mark work done"
      : "Snooze work";
  const description = pending === "assign"
    ? `Change the owner for ${item?.title ?? itemId} from ${item?.ownerName ?? "unassigned"}. This updates only the local demo.`
    : pending === "mark-done"
      ? `Mark ${item?.title ?? itemId} done in this browser. This updates only the local demo.`
      : `Hide ${item?.title ?? itemId} from active work for the selected period. This updates only the local demo.`;

  const confirm = () => {
    if (!pending) return;
    if (pending === "assign") applyAction({ type: "assign", itemId, assigneeId });
    if (pending === "mark-done") applyAction({ type: "mark-done", itemId });
    if (pending === "snooze") applyAction({ type: "snooze", itemId, until: new Date(Date.now() + Number(duration) * 24 * 60 * 60 * 1000).toISOString() });
    setPending(null);
  };

  return (
    <>
      <div className="relative">
        <button
          type="button"
          aria-label={`Actions for ${item?.title ?? itemId}`}
          aria-expanded={open}
          aria-haspopup="menu"
          onClick={() => setOpen((value) => !value)}
          onKeyDown={(event) => { if (event.key === "Escape") setOpen(false); }}
          className="grid size-9 place-items-center rounded-control text-ink-muted hover:bg-row-hover hover:text-ink"
        >
          <MoreHorizontal aria-hidden="true" className="size-5" />
        </button>
        {open ? (
          <div role="menu" aria-label={`Actions for ${item?.title ?? itemId}`} className="absolute right-0 top-10 z-20 min-w-48 rounded-control border border-control-border bg-surface-raised p-1 shadow-popover">
            <button type="button" role="menuitem" onClick={() => { setAssigneeId(item?.ownerId ?? "priya-nair"); setPending("assign"); setOpen(false); }} className="w-full rounded-md px-3 py-2 text-left text-sm text-ink-secondary hover:bg-row-hover hover:text-ink">Assign…</button>
            <button type="button" role="menuitem" disabled={item?.status === "done"} onClick={() => { setPending("mark-done"); setOpen(false); }} className="w-full rounded-md px-3 py-2 text-left text-sm text-ink-secondary hover:bg-row-hover hover:text-ink disabled:cursor-not-allowed disabled:opacity-50">Mark done…</button>
            <button type="button" role="menuitem" onClick={() => { setPending("snooze"); setOpen(false); }} className="w-full rounded-md px-3 py-2 text-left text-sm text-ink-secondary hover:bg-row-hover hover:text-ink">Snooze…</button>
            <p className="px-3 pb-2 text-[11px] text-ink-muted">Local demo action · no external write-back</p>
          </div>
        ) : null}
      </div>
      <Dialog open={pending !== null} title={title} description={description} onClose={() => setPending(null)}>
        {pending === "assign" ? <label className="grid gap-2 text-sm font-semibold text-ink-secondary" htmlFor={`assignee-${itemId}`}>Assign to<select id={`assignee-${itemId}`} value={assigneeId} onChange={(event) => setAssigneeId(event.target.value)} className="min-h-11 rounded-control border border-control-border bg-surface px-3 text-ink">{snapshot.members.filter((member) => member.role === "Engineer").map((member) => <option key={member.id} value={member.id}>{member.name}</option>)}</select></label> : null}
        {pending === "mark-done" ? <p className="text-sm leading-6 text-ink-secondary">Mark <strong className="text-ink">{item?.title ?? itemId}</strong> done in this browser? It will leave the active work queue. You can undo this from the confirmation toast.</p> : null}
        {pending === "snooze" ? <label className="grid gap-2 text-sm font-semibold text-ink-secondary" htmlFor={`snooze-${itemId}`}>Snooze for<select id={`snooze-${itemId}`} value={duration} onChange={(event) => setDuration(event.target.value)} className="min-h-11 rounded-control border border-control-border bg-surface px-3 text-ink"><option value="1">1 day</option><option value="3">3 days</option><option value="7">1 week</option></select><span className="text-xs font-normal text-ink-muted">This hides it from active work until the selected date.</span></label> : null}
        <div className="mt-5 flex flex-wrap justify-end gap-2"><Button type="button" onClick={() => setPending(null)}>Cancel</Button><Button type="button" variant="primary" onClick={confirm}>Confirm local change</Button></div>
      </Dialog>
    </>
  );
}
