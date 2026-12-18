"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowLeft, CheckCircle2, Link2, ShieldCheck } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Dialog } from "@/components/ui/Dialog";
import { Divider } from "@/components/ui/Divider";
import { EmptyState } from "@/components/ui/EmptyState";
import { RowActionsMenu } from "@/components/ui/RowActionsMenu";
import { SourceAttribution } from "@/components/ui/SourceAttribution";
import { SurfaceCard } from "@/components/ui/SurfaceCard";
import { useWorkRadar } from "@/components/shell/WorkRadarShell";
import { impactAssessment, responseOptions } from "@/data/fixtures";
import { validateEvidenceClaim } from "@/domain/logic";
import type { SampleSourceRecord } from "@/domain/models";

export default function ItemDetailClient({ itemId, returnHref = "/priority" }: { itemId: string; returnHref?: string }) {
  const { snapshot, recordDecision } = useWorkRadar();
  const item = snapshot.workItems.find((candidate) => candidate.id === itemId);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [editing, setEditing] = useState(false);
  const [editedText, setEditedText] = useState("");
  const [confirming, setConfirming] = useState(false);
  const [rejecting, setRejecting] = useState(false);
  const [decisionError, setDecisionError] = useState<string | null>(null);
  const isIdentity = itemId === "ID-API-CONTRACT";
  const sourceById = new Map(snapshot.sources.map((source) => [source.id, source]));
  const itemSources = snapshot.sources.filter((source) => source.itemId === itemId);
  const confirmedSources = isIdentity ? [sourceById.get("source-pr-841"), sourceById.get("source-slack-817")].filter((source): source is SampleSourceRecord => Boolean(source)) : itemSources;
  const selectedOption = responseOptions.find((option) => option.id === selectedId);
  const selectedText = editedText || selectedOption?.label || "";
  const claimIsSupported = validateEvidenceClaim(impactAssessment.claim, snapshot.sources);

  if (!item) return <EmptyState title="This sample item was not found"><p>Return to the Priority Feed and open one of the available sample records.</p><Link href="/priority" className="font-semibold text-action-on-dark underline">Open Priority Feed</Link></EmptyState>;

  const confirmDecision = () => {
    if (rejecting) {
      recordDecision({ itemId, responseId: "all-responses", outcome: "rejected", actorId: snapshot.lens === "pm" ? "maya-patel" : "jordan-lee" });
      setRejecting(false); setConfirming(false); setDecisionError(null); return;
    }
    if (!selectedOption) { setDecisionError("Choose a response before recording a decision."); return; }
    recordDecision({ itemId, responseId: selectedOption.id, outcome: editedText.trim() && editedText.trim() !== selectedOption.label ? "edited" : "approved", actorId: snapshot.lens === "pm" ? "maya-patel" : "jordan-lee", editedText: editedText.trim() || undefined });
    setConfirming(false); setDecisionError(null); setEditing(false); setSelectedId(null); setEditedText("");
  };

  return (
    <div className="grid gap-6">
      <div className="flex items-center justify-between gap-4"><Link href={returnHref} className="inline-flex items-center gap-2 text-sm font-semibold text-ink-secondary hover:text-ink"><ArrowLeft aria-hidden="true" className="size-4" />{returnHref.startsWith("/search") ? "Search results" : "Priority Feed"}</Link><RowActionsMenu itemId={item.id} /></div>
      <header className="grid gap-2"><h1 className="max-w-5xl font-display text-2xl font-extrabold tracking-[-0.035em] text-ink sm:text-3xl lg:text-4xl">{item.title}</h1><p className="max-w-4xl text-base leading-7 text-ink-secondary">{isIdentity ? "The Mobile beta milestone may be affected if the contract remains unresolved." : item.summary}</p><div className="flex flex-wrap gap-2"><Badge tone={item.status === "done" ? "success" : item.status === "blocked" ? "high" : "confirmed"}>{item.status.replaceAll("-", " ")}</Badge>{item.snoozedUntil ? <Badge tone="stale">Snoozed until {new Date(item.snoozedUntil).toLocaleDateString()}</Badge> : null}{item.ownerName ? <Badge tone="neutral">Owner · {item.ownerName}</Badge> : <Badge tone="due">Owner needs confirmation</Badge>}</div></header>

      {isIdentity ? <div className="grid gap-4 xl:grid-cols-2">
        <SurfaceCard className="min-h-[36rem] p-5 sm:p-6">
          <h2 className="font-display text-2xl font-bold tracking-tight text-ink">What we know</h2>
          <div className="mt-5 grid gap-3">{confirmedSources.map((source) => <FactCard key={source.id} source={source} />)}
            <div className="rounded-control border border-priority-due/50 bg-priority-due-surface p-4"><div className="flex items-start gap-3"><ShieldCheck aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-priority-due" /><div className="min-w-0"><div className="flex flex-wrap items-center gap-2"><h3 className="font-semibold text-ink">Whether the contract is still blocking downstream work</h3><Badge tone="due">Needs confirmation</Badge></div><p className="mt-1 text-sm text-ink-secondary">No owner response confirmed after 8:12 AM.</p>{sourceById.get("source-slack-812") ? <div className="mt-2"><SourceAttribution source={sourceById.get("source-slack-812")!} /></div> : null}</div></div></div>
          </div>
          <p className="mt-5 flex items-start gap-2 text-sm text-ink-secondary"><Link2 aria-hidden="true" className="mt-0.5 size-4 shrink-0" />No confirmed dependency link to Mobile beta in this sample.</p>
        </SurfaceCard>

        <SurfaceCard className="min-h-[36rem] p-5 sm:p-6">
          <h2 className="font-display text-2xl font-bold tracking-tight text-ink">What could happen</h2>
          {claimIsSupported ? <><div className="mt-4 flex flex-wrap items-center gap-2"><Badge tone="inferred">INFERRED</Badge><span className="text-sm text-ink-secondary">Medium confidence</span></div><p className="mt-3 text-lg font-bold leading-7 text-ink">{impactAssessment.claim.text}</p><p className="mt-3 text-sm leading-6 text-ink-secondary">Rationale: {impactAssessment.claim.rationale}</p><p className="mt-2 text-sm text-ink-secondary">Inferred relationship · not a confirmed dependency.</p></> : <p role="alert" className="mt-4 text-sm text-priority-critical">This sample claim is missing valid source evidence and is not shown as a supported fact.</p>}
          <Divider className="my-5" />
          <fieldset className="grid gap-3 border-0 p-0"><legend className="mb-1 text-sm font-bold text-ink">Possible responses · choose one to review</legend>
            {responseOptions.map((option) => <label key={option.id} className={`flex cursor-pointer items-start gap-3 rounded-control border p-3.5 transition-colors ${selectedId === option.id ? "border-action bg-action-tint" : "border-line bg-surface-raised hover:border-control-border"}`}><input type="radio" name={`response-${itemId}`} value={option.id} checked={selectedId === option.id} onChange={() => { setSelectedId(option.id); setEditedText(""); setDecisionError(null); }} className="mt-1 size-4 accent-[var(--wr-color-action)]" /><span className="grid min-w-0 gap-1"><span className="text-sm font-bold leading-5 text-ink">{option.label}</span><span className="text-xs text-ink-secondary">Trade-off: {option.tradeoff}</span></span></label>)}
          </fieldset>
          {selectedOption ? <div className="mt-3">{editing ? <label className="grid gap-2 text-sm font-semibold text-ink-secondary" htmlFor="edited-response">Edit response<textarea id="edited-response" rows={3} value={editedText || selectedOption.label} onChange={(event) => setEditedText(event.target.value)} className="rounded-control border border-control-border bg-surface-inset p-3 text-sm text-ink" /></label> : null}<button type="button" onClick={() => { if (!editing && !editedText) setEditedText(selectedOption.label); setEditing((value) => !value); }} className="text-sm font-semibold text-action-on-dark underline underline-offset-2">{editing ? "Done editing" : "Edit selected response"}</button></div> : null}
          <p className="mt-4 text-xs leading-5 text-ink-muted">Your approval is required. Nothing is sent to Jira, GitHub or Slack.</p>
          {decisionError ? <p role="alert" className="mt-2 text-sm text-priority-critical">{decisionError}</p> : null}
          <div className="mt-3 flex flex-wrap gap-2"><Button type="button" variant="primary" disabled={!selectedOption || !claimIsSupported} onClick={() => { setRejecting(false); setConfirming(true); }}>Review and record decision</Button><Button type="button" disabled={!claimIsSupported} onClick={() => { setRejecting(true); setConfirming(true); }}>Reject suggestions…</Button></div>
          {!claimIsSupported ? <p className="mt-2 text-xs text-ink-muted">Decision recording is unavailable until supported evidence is present.</p> : null}
        </SurfaceCard>
      </div> : <SurfaceCard className="p-5 sm:p-6"><h2 className="font-display text-xl font-bold text-ink">What we know</h2>{itemSources.length ? <div className="mt-4 grid gap-3">{itemSources.map((source) => <FactCard key={source.id} source={source} showSummary />)}</div> : <p className="mt-3 text-sm text-ink-secondary">No source records are attached to this sample item.</p>}{itemId === "WEB-482" && snapshot.scenario === "conflict" ? <div className="mt-4 rounded-control border border-conflict/50 bg-conflict-surface p-4"><Badge tone="conflict">Conflicting sample values</Badge><p className="mt-2 text-sm text-ink">Jira reports In Review; Slack reports In Progress.</p><p className="mt-1 text-xs text-ink-secondary">Both are synthetic records with their own timestamps. WorkRadar does not choose an authoritative value.</p></div> : null}</SurfaceCard>}

      <SurfaceCard className="p-5 sm:p-6"><h2 className="font-display text-xl font-bold text-ink">Decision and action history</h2>
        {snapshot.decisions.some((entry) => entry.itemId === itemId) || snapshot.actions.some((entry) => entry.itemId === itemId) ? <ol className="mt-4 grid gap-3">{[...snapshot.decisions.filter((entry) => entry.itemId === itemId).map((entry) => ({ id: entry.id, date: entry.createdAt, actorId: entry.actorId, text: entry.outcome === "rejected" ? "Suggestions rejected" : `${responseOptions.find((option) => option.id === entry.responseId)?.label ?? "Response"}${entry.outcome === "edited" ? " (edited)" : " approved"}` })), ...snapshot.actions.filter((entry) => entry.itemId === itemId && !entry.undone).map((entry) => ({ id: entry.id, date: entry.createdAt, actorId: entry.actorId, text: entry.action === "assign" ? `Assigned to ${snapshot.members.find((member) => member.id === entry.nextValue)?.name ?? entry.nextValue}` : entry.action === "mark-done" ? "Marked done" : `Snoozed until ${entry.nextValue ? new Date(entry.nextValue).toLocaleString() : "date not recorded"}` }))].sort((a, b) => b.date.localeCompare(a.date)).map((entry) => <li key={entry.id} className="flex flex-wrap items-center justify-between gap-2 border-b border-line pb-3 text-sm"><span className="font-semibold text-ink">{entry.text}</span><span className="text-xs text-ink-muted">{snapshot.members.find((member) => member.id === entry.actorId)?.name ?? "Sample user"} · {new Date(entry.date).toLocaleString()}</span></li>)}</ol> : <p className="mt-3 text-sm text-ink-secondary">No decisions or local actions have been recorded for this item.</p>}
      </SurfaceCard>
      <p className="text-xs text-ink-muted">Synthetic sample records · decisions and actions remain in this browser; no source systems are connected.</p>

      <Dialog open={confirming} title={rejecting ? "Reject these suggestions?" : "Record this decision?"} description="This confirmation writes a local WorkRadar decision record only. Nothing is sent to an external system." onClose={() => { setConfirming(false); setRejecting(false); }}>
        <p className="text-sm leading-6 text-ink-secondary">{rejecting ? "Record that you rejected the suggested responses." : <><strong className="text-ink">{selectedText}</strong><br />This records your selection and the current time in the local decision history.</>}</p>
        {decisionError ? <p role="alert" className="mt-2 text-sm text-priority-critical">{decisionError}</p> : null}
        <div className="mt-5 flex justify-end gap-2"><Button type="button" onClick={() => { setConfirming(false); setRejecting(false); }}>Cancel</Button><Button type="button" variant="primary" onClick={confirmDecision}>{rejecting ? "Confirm rejection" : "Confirm local decision"}</Button></div>
      </Dialog>
    </div>
  );
}

function FactCard({ source, showSummary = false }: { source: SampleSourceRecord; showSummary?: boolean }) {
  const isConfirmed = source.id === "source-pr-841" || source.id === "source-slack-817";
  return <article className={`rounded-control border p-4 ${isConfirmed ? "border-confirmed/60 bg-confirmed-surface" : "border-line bg-surface-raised"}`}>
    <div className="flex items-start gap-3"><CheckCircle2 aria-hidden="true" className={`mt-0.5 size-5 shrink-0 ${isConfirmed ? "text-confirmed" : "text-ink-muted"}`} /><div className="min-w-0"><div className="flex flex-wrap items-center gap-2"><h3 className="font-semibold text-ink">{showSummary ? source.summary : source.id === "source-pr-841" ? "GitHub PR #841 moved to In Review" : source.summary}</h3>{isConfirmed ? <Badge tone="confirmed">Confirmed</Badge> : null}</div><div className="mt-2"><SourceAttribution source={source} /></div></div></div>
  </article>;
}
