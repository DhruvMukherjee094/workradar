"use client";

import Link from "next/link";
import { ArrowRight, CalendarClock, CircleAlert, CircleCheck, Link2, UserRound } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { Divider } from "@/components/ui/Divider";
import { EmptyState } from "@/components/ui/EmptyState";
import { RowActionsMenu } from "@/components/ui/RowActionsMenu";
import { SourceAttribution } from "@/components/ui/SourceAttribution";
import { SurfaceCard } from "@/components/ui/SurfaceCard";
import { BriefingSummary } from "@/components/dashboard/BriefingSummary";
import { RoleGreeting, useWorkRadar } from "@/components/shell/WorkRadarShell";
import { selectTopWork } from "@/domain/logic";
import type { SampleSourceRecord } from "@/domain/models";

function SectionTitle({ title }: { title: string }) {
  return <h2 className="mb-4 font-display text-xl font-bold tracking-tight text-ink">{title}</h2>;
}

export default function TodayPage() {
  const { snapshot, resetDemo } = useWorkRadar();
  const topWork = selectTopWork(snapshot, snapshot.lens);
  const risk = snapshot.workItems.find((item) => item.id === "ID-API-CONTRACT" && item.status !== "done");
  const importantSources = snapshot.scenario === "conflict"
    ? ["source-web-482", "source-slack-482-conflict"]
    : ["source-pr-841", "source-slack-817"];
  const changed = importantSources.map((id) => snapshot.sources.find((source) => source.id === id)).filter((source): source is SampleSourceRecord => Boolean(source));
  const blockedSources = snapshot.sources.filter((source) => Boolean(source.fields.wait) && source.freshness !== "missing");

  return (
    <div className="grid gap-6">
      <header className="grid gap-1">
        <RoleGreeting />
        <p className="text-base text-ink-secondary sm:text-lg">The work, change and risk that need a decision.</p>
      </header>

      <BriefingSummary />

      {!topWork ? <EmptyState title="No active work in this sample">All sample work is done or snoozed until later.<button type="button" onClick={resetDemo} className="font-semibold text-action-on-dark underline">Restore sample state</button></EmptyState> : null}

      {topWork ? <div className="grid gap-4 xl:grid-cols-[0.92fr_1fr]">
        <SurfaceCard className="p-5 sm:p-6">
          <div className="mb-5 flex items-start justify-between gap-3"><SectionTitle title="Top work" /><RowActionsMenu itemId={topWork.id} /></div>
          <div className="flex min-w-0 items-start gap-4">
            <span className="grid size-12 shrink-0 place-items-center rounded-control bg-surface-raised text-action-on-dark"><CalendarClock aria-hidden="true" className="size-6" /></span>
            <div className="min-w-0 flex-1">
              <Link href={`/items/${topWork.id}`} className="font-display text-lg font-bold text-ink hover:text-action-on-dark">{topWork.title}</Link>
              <div className="mt-2 flex flex-wrap items-center gap-2.5">
                {topWork.dueLabel ? <Badge tone="due">{topWork.dueLabel.toUpperCase()}</Badge> : null}
                {topWork.status === "blocked" ? <Badge tone="high">BLOCKED</Badge> : null}
                <span className="inline-flex items-center gap-1.5 text-sm text-ink-secondary"><UserRound aria-hidden="true" className="size-4 text-ink-muted" />{topWork.ownerName ?? "Owner needs confirmation"}</span>
              </div>
              <div className="mt-3 grid gap-2">{topWork.sourceRecordIds.map((id) => snapshot.sources.find((source) => source.id === id)).filter((source): source is SampleSourceRecord => Boolean(source)).map((source) => <SourceAttribution key={source.id} source={source} />)}</div>
            </div>
          </div>
        </SurfaceCard>

        <SurfaceCard className="p-5 sm:p-6">
          <SectionTitle title="What changed" />
          <div className="grid">
            {changed.map((source, index) => <div key={source.id}>
              {index ? <Divider className="my-2" /> : null}
              <article className="flex items-start gap-3 py-2">
                <span className={`grid size-10 shrink-0 place-items-center rounded-control ${source.freshness === "conflicting" ? "bg-conflict-surface text-conflict" : "bg-confirmed-surface text-confirmed"}`}>{source.freshness === "conflicting" ? <CircleAlert aria-hidden="true" className="size-5" /> : <CircleCheck aria-hidden="true" className="size-5" />}</span>
                <div className="min-w-0 flex-1"><Link href={`/items/${source.itemId}`} className="font-semibold text-ink hover:text-action-on-dark">{source.freshness === "conflicting" ? `${source.source} reports ${source.fields.status}` : source.summary}</Link><div className="mt-1"><SourceAttribution source={source} /></div></div>
                <RowActionsMenu itemId={source.itemId} />
              </article>
            </div>)}
          </div>
        </SurfaceCard>
      </div> : null}

      {risk ? <SurfaceCard className="border-priority-critical/80 bg-priority-critical-surface p-5 sm:p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="min-w-0">
            <div className="mb-3 flex flex-wrap items-center gap-2"><Badge tone="critical" icon={<CircleAlert aria-hidden="true" className="size-3.5" />}>NEEDS REVIEW</Badge><Badge tone="inferred">INFERRED IMPACT</Badge></div>
            <h2 className="font-display text-xl font-extrabold leading-tight tracking-tight text-ink sm:text-2xl">{risk.title}</h2>
            <p className="mt-1.5 max-w-3xl text-base leading-6 text-ink-secondary">The Mobile beta milestone may be affected if the contract remains unresolved.</p>
            <div className="mt-3 flex flex-wrap items-center gap-2"><Badge tone="inferred">INFERRED · Medium confidence</Badge><span className="inline-flex items-center gap-1.5 text-sm text-ink-secondary"><Link2 aria-hidden="true" className="size-4" />PR-841 and SLACK-817</span></div>
            <p className="mt-3 text-sm text-ink-secondary">No confirmed dependency link. Verify whether the contract still blocks downstream work.</p>
          </div>
          <Link href={`/items/${risk.id}`} className="inline-flex min-h-10 shrink-0 items-center justify-center gap-2 rounded-control bg-action px-3.5 text-sm font-semibold text-action-text shadow-sm transition-colors hover:bg-action-hover focus-visible:outline-none active:bg-action-active">Review impact <ArrowRight aria-hidden="true" className="size-4" /></Link>
        </div>
      </SurfaceCard> : <EmptyState title="No open review signal">The Identity API item is marked done in this local demo. Reset sample state to restore it.<button type="button" onClick={resetDemo} className="font-semibold text-action-on-dark underline">Reset sample</button></EmptyState>}

      <SurfaceCard className="p-5 sm:p-6">
        <SectionTitle title="Who is blocked" />
        {blockedSources.length ? <div className="grid">{blockedSources.map((source, index) => <div key={source.id}>
          {index ? <Divider /> : null}
          <BlockedRow source={source} itemId={source.itemId} />
        </div>)}</div> : <p className="text-sm text-ink-secondary">No blocked people are listed in the current sample.</p>}
      </SurfaceCard>
    </div>
  );
}

function BlockedRow({ source, itemId }: { source: SampleSourceRecord; itemId: string }) {
  const { snapshot } = useWorkRadar();
  const owner = snapshot.members.find((member) => member.name === source.fields.owner);
  return <div className="grid gap-3 py-3 sm:grid-cols-[minmax(10rem,0.8fr)_minmax(11rem,1fr)_auto_minmax(16rem,1.2fr)_auto] sm:items-center">
    <div className="flex min-w-0 items-center gap-3"><span aria-hidden="true" className="grid size-10 shrink-0 place-items-center rounded-full bg-nav-active text-xs font-bold text-nav-text">{owner?.initials ?? "?"}</span><span className="truncate font-semibold text-ink">{owner?.name ?? source.fields.owner ?? "Unknown owner"}</span></div>
    <Link href={`/items/${itemId}`} className="text-sm text-ink-secondary hover:text-ink">{source.summary}</Link>
    <Badge tone={source.fields.wait === "1 day" ? "high" : "due"}>{source.fields.wait ?? "Wait unknown"}</Badge>
    <SourceAttribution source={source} />
    <RowActionsMenu itemId={itemId} />
  </div>;
}
