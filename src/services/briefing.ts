import { impactAssessment, responseOptions, SAMPLE_SNAPSHOT } from "../data/fixtures.ts";
import { sortWorkItems } from "../domain/logic.ts";
import type { Certainty, DemoScenario, SampleSourceRecord, WorkItem, WorkRadarSnapshot } from "../domain/models.ts";

export type BriefingSectionKey = "executive" | "priorities" | "changes" | "attention" | "blockers" | "decision";

export interface BriefingPoint {
  text: string;
  certainty: Certainty;
  sourceRecordIds: readonly string[];
  localOnly?: boolean;
}

export interface BriefingSection {
  key: BriefingSectionKey;
  title: string;
  summary: string;
  points: readonly BriefingPoint[];
}

export interface BriefingResult {
  mode: "rules-based";
  snapshotDate: string;
  scenario: DemoScenario;
  activeItemCount: number;
  attentionCount: number;
  sections: readonly BriefingSection[];
}

const sourceById = (snapshot: WorkRadarSnapshot, id: string) => snapshot.sources.find((source) => source.id === id);

function recordsFor(snapshot: WorkRadarSnapshot, ids: readonly string[]): SampleSourceRecord[] {
  return [...new Set(ids)].map((id) => sourceById(snapshot, id)).filter((source): source is SampleSourceRecord => Boolean(source));
}

function idsFor(records: readonly SampleSourceRecord[]): string[] {
  return [...new Set(records.map((record) => record.id))];
}

function certaintyFor(records: readonly SampleSourceRecord[]): Certainty {
  return records.length > 0 && records.every((record) => record.freshness === "fresh")
    ? "confirmed"
    : "needs-confirmation";
}

function isSnoozed(item: WorkItem, now: number): boolean {
  return Boolean(item.snoozedUntil && Date.parse(item.snoozedUntil) > now);
}

function formatLocalDateTime(value: string): string {
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? "time not recorded"
    : new Intl.DateTimeFormat("en-IN", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Kolkata" }).format(date);
}

function localActionPoints(snapshot: WorkRadarSnapshot, now: number): BriefingPoint[] {
  const points: BriefingPoint[] = [];
  const latestAssignByItem = new Map<string, (typeof snapshot.actions)[number]>();
  for (const action of snapshot.actions) {
    if (!action.undone && action.action === "assign") latestAssignByItem.set(action.itemId, action);
  }
  for (const itemId of latestAssignByItem.keys()) {
    const item = snapshot.workItems.find((candidate) => candidate.id === itemId);
    if (item?.ownerName) points.push({
      text: `${item.title}: owner changed to ${item.ownerName} in this browser. No source system was updated.`,
      certainty: "confirmed",
      sourceRecordIds: [],
      localOnly: true,
    });
  }

  for (const item of snapshot.workItems) {
    const done = item.status === "done" && snapshot.actions.some((action) => action.itemId === item.id && action.action === "mark-done" && !action.undone);
    if (done) points.push({
      text: `${item.title} was marked Done in this browser and is omitted from active priorities. Its source records were not changed.`,
      certainty: "confirmed",
      sourceRecordIds: [],
      localOnly: true,
    });
    if (isSnoozed(item, now)) points.push({
      text: `${item.title} is snoozed until ${formatLocalDateTime(item.snoozedUntil!)} and is omitted from active priorities. Snoozing does not resolve its underlying evidence.`,
      certainty: "confirmed",
      sourceRecordIds: [],
      localOnly: true,
    });
  }
  return points;
}

function activeWork(snapshot: WorkRadarSnapshot, now: number): WorkItem[] {
  return snapshot.workItems.filter((item) => item.status !== "done" && !isSnoozed(item, now));
}

function createExecutiveSection(snapshot: WorkRadarSnapshot, active: readonly WorkItem[], significant: readonly WorkItem[], now: number): BriefingSection {
  const issues: string[] = [];
  if (snapshot.scenario === "stale") issues.push("Every source record is stale in this synthetic scenario.");
  if (snapshot.scenario === "partial") issues.push("SLACK-817 is unavailable in this synthetic scenario.");
  if (snapshot.scenario === "error") issues.push("The synthetic Jira source is unavailable; Jira values are last-known samples.");
  if (snapshot.scenario === "conflict") issues.push("Checkout status has conflicting sample values.");

  let summary: string;
  if (active.length === 0) {
    summary = "No active work remains in the current sample; items marked Done or currently snoozed are excluded from the priority list.";
  } else if (significant.length === 0) {
    summary = `${active.length} active work item${active.length === 1 ? "" : "s"} remain, with no critical, blocked, or due-today item in the current sample.`;
  } else {
    const names = significant.slice(0, 2).map((item) => item.id === "ID-API-CONTRACT" ? "the Identity API review" : item.title);
    summary = `${significant.length} active work item${significant.length === 1 ? "" : "s"} need attention: ${names.join(" and ")}${significant.length > names.length ? " and other work" : ""}.`;
  }
  if (issues.length) summary += ` ${issues.join(" ")}`;

  const points: BriefingPoint[] = [];
  const topItem = sortWorkItems(active, snapshot.lens)[0];
  if (topItem) {
    const records = recordsFor(snapshot, topItem.sourceRecordIds);
    points.push({
      text: `Current ${snapshot.lens === "pm" ? "PM" : "EM"} lens puts ${topItem.title} first${topItem.dueLabel ? ` (${topItem.dueLabel.toLowerCase()})` : topItem.status === "blocked" ? " (blocked)" : ""}.`,
      certainty: certaintyFor(records),
      sourceRecordIds: idsFor(records),
    });
  }
  if (issues.length) {
    const scenarioSourceIds = snapshot.scenario === "conflict" ? ["source-web-482", "source-slack-482-conflict"]
      : snapshot.scenario === "partial" ? ["source-slack-817"]
        : snapshot.scenario === "error" ? snapshot.sources.filter((source) => source.source === "Jira" && source.freshness !== "fresh").map((source) => source.id)
          : snapshot.sources.filter((source) => source.freshness === "stale").map((source) => source.id);
    points.push({ text: issues.join(" "), certainty: "needs-confirmation", sourceRecordIds: scenarioSourceIds });
  }
  points.push(...localActionPoints(snapshot, now).slice(0, 3));

  return { key: "executive", title: "Executive summary", summary, points };
}

function createPrioritiesSection(snapshot: WorkRadarSnapshot, active: readonly WorkItem[], now: number): BriefingSection {
  const ordered = sortWorkItems(active, snapshot.lens).slice(0, 3);
  const points: BriefingPoint[] = ordered.map((item) => {
    const records = recordsFor(snapshot, item.sourceRecordIds);
    const statusLabel = item.status === "blocked" ? "blocked"
      : item.dueLabel ? item.dueLabel.toLowerCase()
        : `${item.priority} priority`;
    const sourceOwner = records.find((record) => record.fields.owner)?.fields.owner ?? "owner needs confirmation";
    let text = `${item.title} — ${statusLabel}; source-record owner: ${sourceOwner}.`;
    if (item.id === impactAssessment.itemId) text += " Possible Mobile beta impact remains inferred; no confirmed dependency is recorded.";
    return { text, certainty: certaintyFor(records), sourceRecordIds: idsFor(records) };
  });

  const latestAssignments = new Map<string, (typeof snapshot.actions)[number]>();
  for (const action of snapshot.actions) if (!action.undone && action.action === "assign") latestAssignments.set(action.itemId, action);
  for (const [itemId] of latestAssignments) {
    const item = snapshot.workItems.find((candidate) => candidate.id === itemId);
    if (item?.ownerName) points.push({ text: `${item.title}: current demo owner is ${item.ownerName} after a local assignment; source records are unchanged.`, certainty: "confirmed", sourceRecordIds: [], localOnly: true });
  }

  if (!ordered.length) points.push({
    text: "No active priorities remain. Items marked Done or snoozed until a future date are left out of this list.",
    certainty: "confirmed",
    sourceRecordIds: [],
    localOnly: true,
  });
  const localPoints = localActionPoints(snapshot, now).filter((point) => point.text.includes("snoozed") || point.text.includes("marked Done"));
  if (localPoints.length && ordered.length) points.push(...localPoints.slice(0, 2));

  return {
    key: "priorities",
    title: "Top priorities",
    summary: ordered.length ? `Ordered from the current ${snapshot.lens === "pm" ? "PM" : "EM"} lens and urgency. The same sample evidence remains available in both lenses.` : "No active work is available to prioritize.",
    points,
  };
}

function createChangesSection(snapshot: WorkRadarSnapshot): BriefingSection {
  const selectedIds = snapshot.scenario === "conflict"
    ? ["source-web-482", "source-slack-482-conflict"]
    : ["source-pr-841", "source-slack-817"];
  const records = recordsFor(snapshot, selectedIds);
  const points: BriefingPoint[] = [];
  if (snapshot.scenario === "conflict") {
    const jira = records.find((record) => record.source === "Jira");
    const slack = records.find((record) => record.source === "Slack");
    if (jira && slack) points.push({
      text: `Checkout recovery has conflicting sample statuses: Jira ${jira.externalId} reports ${jira.fields.status}; Slack ${slack.externalId} reports ${slack.fields.status}. Neither is selected as authoritative.`,
      certainty: "needs-confirmation",
      sourceRecordIds: [jira.id, slack.id],
    });
  } else points.push(...records.map((record): BriefingPoint => {
    if (record.freshness === "missing") return {
      text: `${record.externalId}: ${record.summary}. This record is unavailable in the partial-data scenario; its current status cannot be verified.`,
      certainty: "needs-confirmation",
      sourceRecordIds: [record.id],
    };
    if (record.freshness === "conflicting") {
      return {
        text: `${record.source} reports ${record.fields.status ?? "a status not provided"} for ${record.itemId}; treat this value as unresolved against the conflicting sample.`,
        certainty: "needs-confirmation",
        sourceRecordIds: [record.id],
      };
    }
    if (record.freshness === "stale") return {
      text: `Last-known update ${record.externalId}: ${record.summary}. This record is stale and needs verification before acting.`,
      certainty: "needs-confirmation",
      sourceRecordIds: [record.id],
    };
    return { text: `${record.externalId}: ${record.summary}.`, certainty: "confirmed", sourceRecordIds: [record.id] };
  }));

  if (snapshot.scenario === "stale") {
    const staleIds = snapshot.sources.filter((source) => source.freshness === "stale").map((source) => source.id);
    points.unshift({ text: "All sample sources are last-known from 16 Dec 2026; current status, ownership, and timing need a refresh.", certainty: "needs-confirmation", sourceRecordIds: staleIds });
  }
  if (snapshot.scenario === "error") {
    const jiraIds = snapshot.sources.filter((source) => source.source === "Jira" && source.freshness !== "fresh").map((source) => source.id);
    points.push({ text: "Synthetic Jira source error: Jira records shown elsewhere are last-known samples, not a live outage or current system response.", certainty: "needs-confirmation", sourceRecordIds: jiraIds });
  }
  if (!points.length) points.push({ text: "No source-record changes are available in this sample view.", certainty: "needs-confirmation", sourceRecordIds: [] });

  const summary = snapshot.scenario === "conflict" ? "Two synthetic sources disagree about the Checkout status; WorkRadar does not choose an authoritative value."
    : snapshot.scenario === "partial" ? "Available records are shown with the missing Slack record called out explicitly."
      : snapshot.scenario === "stale" ? "The selected change records are historical samples and should be refreshed before they guide a decision."
        : snapshot.scenario === "error" ? "Only fixture records are shown; Jira values are marked last-known in this demo error scenario."
          : "Source updates are listed with their IDs, sample timestamps, and certainty labels.";
  return { key: "changes", title: "What changed", summary, points };
}

function createAttentionSection(snapshot: WorkRadarSnapshot, now: number): BriefingSection {
  const contract = snapshot.workItems.find((item) => item.id === impactAssessment.itemId);
  const points: BriefingPoint[] = [];
  const impactRecords = recordsFor(snapshot, impactAssessment.claim.sourceRecordIds);
  const missingImpactEvidence = impactRecords.some((record) => record.freshness === "missing");
  const staleImpactEvidence = impactRecords.some((record) => record.freshness === "stale");

  if (contract?.status === "done") {
    points.push({
      text: "Identity API work is marked Done in this browser, while PR-841 still reports In Review. This local action did not change GitHub; verify the source status before treating the risk as resolved.",
      certainty: "needs-confirmation",
      sourceRecordIds: idsFor(impactRecords),
    });
  } else if (contract && (missingImpactEvidence || staleImpactEvidence)) {
    const issue = missingImpactEvidence ? "SLACK-817 is unavailable" : "the cited records are stale";
    points.push({
      text: `The Mobile beta milestone may be affected if the Identity API contract remains unresolved, but ${issue}. The impact is inferred and no confirmed dependency is recorded; verify before changing the milestone commitment.`,
      certainty: "needs-confirmation",
      sourceRecordIds: [...idsFor(impactRecords), "source-mob-beta"],
    });
  } else if (contract) {
    points.push({
      text: `${impactAssessment.claim.text} This is an inferred signal (${impactAssessment.claim.confidence} confidence), not a confirmed dependency. Confirm whether the contract blocks downstream work.`,
      certainty: "inferred",
      sourceRecordIds: [...idsFor(impactRecords), "source-mob-beta"],
    });
  }

  if (snapshot.scenario === "conflict") {
    const conflictRecords = recordsFor(snapshot, ["source-web-482", "source-slack-482-conflict"]);
    points.push({
      text: "Checkout has conflicting sample status values: Jira reports In Review and Slack reports In Progress. Confirm the current status before treating the work as ready.",
      certainty: "needs-confirmation",
      sourceRecordIds: idsFor(conflictRecords),
    });
  }

  const blockedWork = activeWork(snapshot, now).filter((item) => item.status === "blocked");
  for (const item of blockedWork) {
    const records = recordsFor(snapshot, item.sourceRecordIds);
    if (!records.length) continue;
    points.push({
      text: `${item.title} is recorded as blocked and needs a follow-up${item.ownerName ? ` with ${item.ownerName}` : ""}.`,
      certainty: certaintyFor(records),
      sourceRecordIds: idsFor(records),
    });
  }

  if (!points.length) points.push({ text: "No active inferred impact or blocked work needs review in the current sample.", certainty: "confirmed", sourceRecordIds: [] });
  return {
    key: "attention",
    title: "Needs attention",
    summary: "Confirmed source facts, inferred impacts, and unresolved checks remain labeled separately.",
    points,
  };
}

function createBlockersSection(snapshot: WorkRadarSnapshot, now: number): BriefingSection {
  const records = snapshot.sources.filter((source) => Boolean(source.fields.wait));
  const points: BriefingPoint[] = records.map((record) => {
    const item = snapshot.workItems.find((candidate) => candidate.id === record.itemId);
    const owner = record.fields.owner ?? "Unknown teammate";
    const isDoneLocally = item?.status === "done" && snapshot.actions.some((action) => action.itemId === item.id && action.action === "mark-done" && !action.undone);
    const snoozed = item ? isSnoozed(item, now) : false;
    let text = record.freshness === "fresh"
      ? `${owner} is recorded as waiting: ${record.summary}${record.fields.wait ? ` (reported wait: ${record.fields.wait})` : ""}.`
      : `Last-known blocker for ${owner}: ${record.summary}. This record needs verification.`;
    if (isDoneLocally) text += " Related work is marked Done locally, but the source record remains unchanged; confirm the current status.";
    if (snoozed && item?.snoozedUntil) text += ` Related work is snoozed until ${formatLocalDateTime(item.snoozedUntil)}; the blocker remains in the source record.`;
    return { text, certainty: record.freshness === "fresh" ? "confirmed" : "needs-confirmation", sourceRecordIds: [record.id] };
  });

  return {
    key: "blockers",
    title: "Who is blocked",
    summary: records.length ? "Teammates are listed from recorded blocker evidence, without productivity scores or rankings." : "No blocker records are present in this sample.",
    points: points.length ? points : [{ text: "No blocked teammate is listed in the current synthetic sample.", certainty: "needs-confirmation", sourceRecordIds: [] }],
  };
}

function createDecisionSection(snapshot: WorkRadarSnapshot): BriefingSection {
  const contract = snapshot.workItems.find((item) => item.id === impactAssessment.itemId);
  const records = recordsFor(snapshot, [...impactAssessment.claim.sourceRecordIds, "source-mob-beta"]);
  const decisions = [...snapshot.decisions].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const points: BriefingPoint[] = [];
  const latest = decisions[0];

  if (latest) {
    const actor = snapshot.members.find((member) => member.id === latest.actorId)?.name ?? "A manager";
    const response = responseOptions.find((option) => option.id === latest.responseId)?.label ?? "a response option";
    const outcome = latest.outcome === "rejected" ? "rejected the suggested responses"
      : latest.outcome === "edited" ? `recorded an edited response: “${latest.editedText ?? response}”`
        : `approved “${response}”`;
    points.push({
      text: `${actor} ${outcome} at ${formatLocalDateTime(latest.createdAt)}. This is a local decision receipt only; no external system was changed.`,
      certainty: "confirmed",
      sourceRecordIds: [],
      localOnly: true,
    });
  }

  if (snapshot.scenario === "conflict") {
    points.push({ text: "Confirm which Checkout status is current before communicating readiness or changing the plan.", certainty: "needs-confirmation", sourceRecordIds: idsFor(recordsFor(snapshot, ["source-web-482", "source-slack-482-conflict"])) });
  } else if (snapshot.scenario === "partial") {
    points.push({ text: "Confirm whether the Identity API review request is still active; SLACK-817 is unavailable in this sample.", certainty: "needs-confirmation", sourceRecordIds: idsFor(recordsFor(snapshot, ["source-pr-841", "source-slack-817"])) });
  } else if (snapshot.scenario === "stale") {
    points.push({ text: "Refresh the stale source records and verify current ownership and timing before changing the Mobile beta commitment.", certainty: "needs-confirmation", sourceRecordIds: idsFor(snapshot.sources.filter((source) => source.freshness === "stale")) });
  } else if (snapshot.scenario === "error") {
    points.push({ text: "Verify current Jira status and blocker details outside this synthetic error scenario; the demo has no live Jira connection.", certainty: "needs-confirmation", sourceRecordIds: idsFor(snapshot.sources.filter((source) => source.source === "Jira" && source.freshness !== "fresh")) });
  } else if (contract?.status === "done") {
    points.push({ text: "Confirm the source status for PR-841 before treating the Identity API work as resolved; Mark Done changed only this browser's demo state.", certainty: "needs-confirmation", sourceRecordIds: idsFor(records) });
  } else {
    points.push({ text: "Confirm whether the Identity API contract still blocks downstream work before changing the Mobile beta commitment. No confirmed dependency is recorded in the sample.", certainty: "needs-confirmation", sourceRecordIds: idsFor(records) });
  }

  return {
    key: "decision",
    title: "Manager decision required",
    summary: latest ? "Decision history is included below; recorded responses do not update source systems or confirm an inferred dependency." : "A human should verify the evidence and choose what to do. WorkRadar never records a decision from briefing generation.",
    points,
  };
}

export function createDeterministicBriefing(snapshot: WorkRadarSnapshot, now = Date.now()): BriefingResult {
  const active = activeWork(snapshot, now);
  const significant = active.filter((item) => item.priority !== "normal" || item.status === "blocked");
  return {
    mode: "rules-based",
    snapshotDate: SAMPLE_SNAPSHOT,
    scenario: snapshot.scenario,
    activeItemCount: active.length,
    attentionCount: significant.length,
    sections: [
      createExecutiveSection(snapshot, active, significant, now),
      createPrioritiesSection(snapshot, active, now),
      createChangesSection(snapshot),
      createAttentionSection(snapshot, now),
      createBlockersSection(snapshot, now),
      createDecisionSection(snapshot),
    ],
  };
}
