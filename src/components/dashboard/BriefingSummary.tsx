"use client";

import { useMemo, useState, useTransition } from "react";
import { ListChecks } from "lucide-react";
import { useWorkRadar } from "@/components/shell/WorkRadarShell";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { SourceAttribution } from "@/components/ui/SourceAttribution";
import { SurfaceCard } from "@/components/ui/SurfaceCard";
import { createDeterministicBriefing } from "@/services/briefing";
import type { BriefingPoint } from "@/services/briefing";
import type { Certainty } from "@/domain/models";

const certaintyText: Record<Certainty, string> = {
  confirmed: "Confirmed",
  inferred: "Inferred",
  "needs-confirmation": "Needs confirmation",
};

function pointBadge(point: BriefingPoint) {
  if (point.localOnly) return <Badge tone="neutral">Local demo action</Badge>;
  const tone = point.certainty === "confirmed" ? "confirmed" : point.certainty === "inferred" ? "inferred" : "stale";
  return <Badge tone={tone}>{certaintyText[point.certainty]}</Badge>;
}

export function BriefingSummary() {
  const { snapshot } = useWorkRadar();
  const [hasGenerated, setHasGenerated] = useState(false);
  const [isPending, startTransition] = useTransition();

  const calculation = useMemo(() => {
    if (!hasGenerated) return null;
    try {
      return { result: createDeterministicBriefing(snapshot), failed: false };
    } catch {
      return { result: null, failed: true };
    }
  }, [hasGenerated, snapshot]);
  const result = calculation?.result ?? null;

  const generate = () => startTransition(() => {
    setHasGenerated(true);
  });

  return <SurfaceCard className="grid gap-4 p-5 sm:p-6" aria-labelledby="daily-briefing-title" aria-busy={isPending}>
    <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
      <div className="grid min-w-0 gap-1">
        <div className="flex flex-wrap items-center gap-2">
          <h2 id="daily-briefing-title" className="font-display text-xl font-bold tracking-tight text-ink">Daily briefing</h2>
          <Badge tone="neutral">Intelligent demo briefing · Rules-based</Badge>
        </div>
        <p className="text-xs leading-5 text-ink-muted">Built from Northstar synthetic records · Snapshot 17 Dec 2026 · no API key or network request.</p>
      </div>
      <Button
        type="button"
        variant="secondary"
        loading={isPending}
        leadingIcon={<ListChecks aria-hidden="true" className="size-4" />}
        onClick={generate}
        className="w-full shrink-0 sm:w-auto"
      >
        {isPending ? "Generating briefing…" : hasGenerated ? "Regenerate briefing" : "Generate briefing"}
      </Button>
    </div>

    {isPending ? <p role="status" aria-live="polite" className="text-sm text-ink-secondary">Generating a rules-based summary of the current sample…</p> : null}
    {!hasGenerated ? <p className="rounded-control border border-line bg-surface-inset px-4 py-3 text-sm leading-6 text-ink-secondary">Generate an on-demand briefing from the current sample, including local actions and recorded decisions.</p> : null}
    {calculation?.failed ? <p role="alert" className="rounded-control border border-priority-due/50 bg-priority-due-surface px-4 py-3 text-sm text-ink-secondary">The briefing could not be calculated from this sample state. Try again or reset the demo.</p> : null}

    {result ? <>
      <div className="flex flex-wrap gap-2" aria-label="Current sample status">
        <Badge tone={result.attentionCount ? "due" : "confirmed"}>{result.attentionCount} need attention</Badge>
        <Badge tone="neutral">{result.activeItemCount} active work items</Badge>
      </div>
      <ol className="grid min-w-0 gap-3 md:grid-cols-2">
        {result.sections.map((section) => <li key={section.key} className="min-w-0 rounded-control border border-line bg-surface-inset p-4">
          <h3 className="font-display text-base font-bold text-ink">{section.title}</h3>
          <p className="mt-1 text-sm leading-5 text-ink-secondary">{section.summary}</p>
          {section.points.length ? <ul className="mt-3 grid min-w-0 gap-3">
            {section.points.map((point, index) => {
              const sources = point.sourceRecordIds.map((id) => snapshot.sources.find((source) => source.id === id)).filter((source): source is NonNullable<typeof source> => Boolean(source));
              return <li key={`${section.key}-${index}`} className="min-w-0 border-t border-line/80 pt-3 first:border-0 first:pt-0">
                <div className="grid min-w-0 gap-2">
                  {pointBadge(point)}
                  <p className="break-words text-sm leading-6 text-ink-secondary">{point.text}</p>
                </div>
                {sources.length ? <div className="mt-2 grid min-w-0 gap-1.5">{sources.map((source) => <SourceAttribution key={source.id} source={source} />)}</div> : null}
                {!sources.length && !point.localOnly ? <p className="mt-2 text-xs text-ink-muted">No source record is available in this sample state.</p> : null}
              </li>;
            })}
          </ul> : <p className="mt-3 text-sm text-ink-muted">No details are available for this section.</p>}
        </li>)}
      </ol>
      <p role="status" className="flex items-start gap-2 border-t border-line pt-3 text-xs leading-5 text-ink-muted">
        <ListChecks aria-hidden="true" className="mt-0.5 size-3.5 shrink-0" />
        This briefing recalculates from the current demo state after scenario changes, actions, or decisions. It is rules-based, not LLM-generated. All actions and decisions remain local to this browser.
      </p>
    </> : null}
  </SurfaceCard>;
}
