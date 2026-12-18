"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { CircleAlert, CircleCheck, Clock3, Info, Sparkles } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { Divider } from "@/components/ui/Divider";
import { EmptyState } from "@/components/ui/EmptyState";
import { RowActionsMenu } from "@/components/ui/RowActionsMenu";
import { SourceAttribution } from "@/components/ui/SourceAttribution";
import { SurfaceCard } from "@/components/ui/SurfaceCard";
import { useWorkRadar } from "@/components/shell/WorkRadarShell";
import { buildPriorityFeed, filterPriorityFeed } from "@/domain/logic";
import type { FreshnessWindow, PriorityReason, TeamFilter } from "@/domain/models";

const controlClass = "flex min-h-12 w-full items-center justify-between rounded-control border border-control-border bg-surface px-4 text-sm text-ink-secondary focus-visible:outline-none";

export default function PriorityPage() {
  const { snapshot } = useWorkRadar();
  const [team, setTeam] = useState<TeamFilter>("all");
  const [reason, setReason] = useState<PriorityReason>("all");
  const [freshness, setFreshness] = useState<FreshnessWindow>("all");
  const rows = useMemo(() => filterPriorityFeed(buildPriorityFeed(snapshot, snapshot.lens), { reason, team, freshness }, snapshot.members, snapshot.sources), [snapshot, reason, team, freshness]);

  const clearFilters = () => { setTeam("all"); setReason("all"); setFreshness("all"); };

  return (
    <div className="grid gap-6">
      <header className="grid gap-1"><h1 className="font-display text-3xl font-extrabold tracking-[-0.035em] text-ink sm:text-4xl">Priority Feed</h1><p className="text-base text-ink-secondary sm:text-lg">Signals that need a closer look, ordered by urgency and evidence.</p></header>

      <div className="grid gap-3 md:grid-cols-3">
        <FilterSelect label="Team" value={team} onChange={(value) => setTeam(value as TeamFilter)} options={[["all", "All teams"], ["Product", "Product"], ["Engineering", "Engineering"]]} />
        <FilterSelect label="Review reason" value={reason} onChange={(value) => setReason(value as PriorityReason)} options={[["all", "All reasons"], ["needs-review", "Needs review"], ["blocked", "Blocked"], ["due", "Due"], ["changed", "Changed"], ["stale", "Stale"], ["conflict", "Conflict"]]} />
        <FilterSelect label="Window" value={freshness} onChange={(value) => setFreshness(value as FreshnessWindow)} options={[["all", "All sample times"], ["today", "17 Dec 2026"], ["24h", "Last 24 hours"]]} />
      </div>

      <p className="flex items-center gap-2 text-sm text-ink-secondary"><Info aria-hidden="true" className="size-4 text-ink-muted" /><span><strong className="text-ink">Need review</strong> = a decision or evidence check is required.</span></p>

      {rows.length ? <SurfaceCard className="overflow-visible px-4 sm:px-5">
        <ol className="divide-y divide-line" aria-label="Priority feed ordered by urgency and evidence">
          {rows.map((row) => {
            const rowSources = row.sourceRecordIds.map((id) => snapshot.sources.find((source) => source.id === id)).filter((source): source is NonNullable<typeof source> => Boolean(source));
            return <li key={row.id} className={`grid grid-cols-[minmax(0,1fr)_auto] gap-3 py-4 md:grid-cols-[minmax(7rem,0.42fr)_minmax(15rem,1.2fr)_minmax(13rem,0.9fr)_auto_auto] md:items-center ${row.reason === "needs-review" ? "border-l-[6px] border-priority-critical pl-3" : ""}`}>
              <div className="col-start-1 row-start-1 md:col-auto md:row-auto"><Badge tone={row.tone} icon={row.tone === "critical" ? <CircleAlert aria-hidden="true" className="size-3.5" /> : row.tone === "confirmed" ? <CircleCheck aria-hidden="true" className="size-3.5" /> : row.tone === "due" ? <Clock3 aria-hidden="true" className="size-3.5" /> : undefined}>{row.badge}</Badge></div>
              <div className="col-span-2 row-start-2 min-w-0 md:col-auto md:row-auto"><Link href={`/items/${row.itemId}`} className="font-display text-base font-bold leading-6 text-ink hover:text-action-on-dark">{row.title}</Link><p className="mt-1 flex items-center gap-1.5 text-sm text-ink-secondary">{row.reason === "needs-review" ? <Sparkles aria-hidden="true" className="size-3.5 text-inferred" /> : null}{row.detail}</p></div>
              <div className="col-span-2 row-start-3 grid min-w-0 gap-1 md:col-auto md:row-auto">{rowSources.length ? rowSources.map((source) => <SourceAttribution key={source.id} source={source} />) : <span className="text-xs text-ink-muted">Source missing</span>}</div>
              <div className="col-start-1 row-start-4 md:col-auto md:row-auto">{row.reason === "needs-review" ? <Badge tone="inferred">Medium confidence</Badge> : <Badge tone="neutral">{row.reason === "conflict" ? "Two sample sources" : "Sample"}</Badge>}</div>
              <div className="col-start-2 row-start-1 justify-self-end md:col-auto md:row-auto"><RowActionsMenu itemId={row.itemId} /></div>
            </li>;
          })}
        </ol>
      </SurfaceCard> : <EmptyState title="No signals match these filters"><p>Broaden the team, reason, or time window to see more sample work.</p><button type="button" onClick={clearFilters} className="font-semibold text-action-on-dark underline underline-offset-2">Clear filters</button></EmptyState>}

      <SurfaceCard raised className="p-4 sm:p-5">
        <div className="grid gap-4 lg:grid-cols-[auto_1fr] lg:items-center"><div className="flex items-center gap-3"><span className="text-sm font-bold text-ink">Evidence and priority legend</span><Divider className="hidden h-8 w-px border-l border-t-0 lg:block" /></div>
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4"><LegendItem tone="confirmed" title="Confirmed" detail="Directly observed" /><LegendItem tone="inferred" title="Inferred" detail="Possible impact; verify" /><LegendItem tone="critical" title="Urgent" detail="Blocked or needs attention" /><LegendItem tone="due" title="Due / stale" detail="Time-sensitive or aging" /></div>
        </div>
      </SurfaceCard>
    </div>
  );
}

function FilterSelect({ label, value, onChange, options }: { label: string; value: string; onChange(value: string): void; options: readonly (readonly [string, string])[] }) {
  return <label className="grid gap-1 text-xs font-semibold text-ink-muted">{label}<select aria-label={label} className={controlClass} value={value} onChange={(event) => onChange(event.target.value)}>{options.map(([option, text]) => <option key={option} value={option}>{text}</option>)}</select></label>;
}

function LegendItem({ tone, title, detail }: { tone: "confirmed" | "inferred" | "critical" | "due"; title: string; detail: string }) {
  const dot = { confirmed: "bg-confirmed", inferred: "bg-inferred", critical: "bg-priority-critical", due: "bg-priority-due" }[tone];
  return <div className="flex items-start gap-2"><span aria-hidden="true" className={`mt-1 size-2.5 shrink-0 rounded-full ${dot}`} /><p className="text-xs leading-4 text-ink-secondary"><strong className="text-ink">{title}</strong> - {detail}</p></div>;
}
