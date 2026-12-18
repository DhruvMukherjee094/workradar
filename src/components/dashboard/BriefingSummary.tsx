"use client";

import { useMemo, useState } from "react";
import { Sparkles } from "lucide-react";
import { useWorkRadar } from "@/components/shell/WorkRadarShell";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { SourceAttribution } from "@/components/ui/SourceAttribution";
import { SurfaceCard } from "@/components/ui/SurfaceCard";
import { createDeterministicBriefing } from "@/services/briefing";
import type { BriefingResult, BriefingSectionKey } from "@/services/briefing";

const sectionOrder: readonly BriefingSectionKey[] = ["topWork", "changes", "attention", "blockers"];

function isBriefingResult(value: unknown, sourceIds: ReadonlySet<string>): value is BriefingResult {
  if (!value || typeof value !== "object") return false;
  const result = value as Partial<BriefingResult>;
  if (!(result.mode === "ai" || result.mode === "fallback") || !Array.isArray(result.sections) || result.sections.length !== 4) return false;
  return sectionOrder.every((key) => {
    const section = result.sections?.find((entry) => entry.key === key);
    return Boolean(section && typeof section.text === "string" && section.text.length <= 360
      && ["confirmed", "inferred", "needs-confirmation"].includes(section.certainty)
      && Array.isArray(section.sourceRecordIds) && section.sourceRecordIds.every((id) => sourceIds.has(id)));
  });
}

function certaintyBadge(section: BriefingResult["sections"][number]) {
  const tone = section.certainty === "inferred" ? "inferred" : section.certainty === "confirmed" ? "confirmed" : "stale";
  const label = section.certainty === "inferred" ? "Inferred" : section.certainty === "confirmed" ? "Confirmed" : "Needs confirmation";
  return <Badge tone={tone}>{label}</Badge>;
}

export function BriefingSummary() {
  const { snapshot, state } = useWorkRadar();
  const fallback = useMemo(() => createDeterministicBriefing({
    lens: state.lens, scenario: state.scenario, ownerOverrides: state.ownerOverrides,
    doneItemIds: state.doneItemIds, snoozedUntil: state.snoozedUntil,
  }), [state.lens, state.scenario, state.ownerOverrides, state.doneItemIds, state.snoozedUntil]);
  const revision = JSON.stringify([state.lens, state.scenario, state.ownerOverrides, state.doneItemIds, state.snoozedUntil]);
  const [generated, setGenerated] = useState<{ revision: string; result: BriefingResult } | null>(null);
  const [pending, setPending] = useState(false);
  const [networkFailed, setNetworkFailed] = useState(false);
  const result = generated?.revision === revision ? generated.result : fallback;
  const label = result.mode === "ai" ? "AI-generated" : "Deterministic fallback";

  const generate = async () => {
    setPending(true);
    setNetworkFailed(false);
    try {
      const response = await fetch("/api/briefing", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          lens: state.lens, scenario: state.scenario, ownerOverrides: state.ownerOverrides,
          doneItemIds: state.doneItemIds, snoozedUntil: state.snoozedUntil,
        }),
      });
      const payload: unknown = await response.json();
      const validSources = new Set(snapshot.sources.map((source) => source.id));
      if (!response.ok || !isBriefingResult(payload, validSources)) throw new Error("Briefing response was invalid.");
      setGenerated({ revision, result: payload });
    } catch {
      setGenerated({ revision, result: fallback });
      setNetworkFailed(true);
    } finally {
      setPending(false);
    }
  };

  const reason = networkFailed ? "The briefing service could not be reached; the deterministic sample summary is shown."
    : result.reason === "provider-error" ? "The provider did not return a usable briefing; deterministic sample wording is shown."
      : result.reason === "invalid-output" ? "The generated wording failed evidence checks; deterministic sample wording is shown."
        : result.reason === "rate-limited" ? "AI requests are temporarily limited; deterministic sample wording is shown."
          : result.reason === "not-configured" && generated?.revision === revision
            ? "Set OPENAI_API_KEY on the server to enable model-generated wording."
            : null;

  return <SurfaceCard className="grid gap-4 p-5 sm:p-6" aria-labelledby="daily-briefing-title">
    <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
      <div className="grid gap-1">
        <div className="flex flex-wrap items-center gap-2"><h2 id="daily-briefing-title" className="font-display text-xl font-bold tracking-tight text-ink">Daily briefing</h2><Badge tone={result.mode === "ai" ? "confirmed" : "neutral"}>{label}{result.model ? " · " + result.model : ""}</Badge></div>
        <p className="text-xs text-ink-muted">Evidence-led wording from synthetic records · nothing is sent to Jira, GitHub or Slack.</p>
      </div>
      <Button type="button" variant="secondary" loading={pending} leadingIcon={<Sparkles aria-hidden="true" className="size-4" />} onClick={generate} className="w-full shrink-0 sm:w-auto">
        {pending ? "Preparing briefing" : result.mode === "ai" ? "Regenerate briefing" : "Generate AI briefing"}
      </Button>
    </div>
    {reason ? <p role="status" className="rounded-control border border-priority-due/50 bg-priority-due-surface px-3 py-2 text-sm text-ink-secondary">{reason}</p> : null}
    <ol className="grid gap-3 md:grid-cols-2">
      {sectionOrder.map((key) => {
        const section = result.sections.find((entry) => entry.key === key);
        if (!section) return null;
        const sources = section.sourceRecordIds.map((id) => snapshot.sources.find((source) => source.id === id)).filter((source): source is NonNullable<typeof source> => Boolean(source));
        return <li key={key} className="min-w-0 rounded-control border border-line bg-surface-inset p-4">
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2"><h3 className="text-sm font-bold text-ink">{section.title}</h3>{certaintyBadge(section)}</div>
          <p className="text-sm leading-6 text-ink-secondary">{section.text}</p>
          {sources.length ? <div className="mt-3 grid gap-1.5">{sources.map((source) => <SourceAttribution key={source.id} source={source} />)}</div> : <p className="mt-3 text-xs text-ink-muted">No source records in this sample state.</p>}
        </li>;
      })}
    </ol>
    <p className="flex items-center gap-2 border-t border-line pt-3 text-xs text-ink-muted"><Sparkles aria-hidden="true" className="size-3.5 shrink-0" />{result.mode === "ai" ? "Model wording is checked against the source IDs and certainty boundaries shown here." : "Deterministic fallback is available without an API key; use Generate AI briefing to check the optional provider."}</p>
  </SurfaceCard>;
}
