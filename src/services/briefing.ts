import { impactAssessment, milestones, sampleSources, teamMembers, workItems } from "../data/fixtures.ts";
import { applyScenarioToSources, createInitialDemoState, selectTopWork } from "../domain/logic.ts";
import type { DemoScenario, PersistedDemoState, RoleLens, SampleSourceRecord, WorkItem, WorkRadarSnapshot } from "../domain/models.ts";

export type BriefingSectionKey = "topWork" | "changes" | "attention" | "blockers";
export type BriefingCertainty = "confirmed" | "inferred" | "needs-confirmation";
export interface BriefingSection { key: BriefingSectionKey; title: string; text: string; certainty: BriefingCertainty; sourceRecordIds: readonly string[] }
export interface BriefingResult { mode: "ai" | "fallback"; model?: string; reason?: "not-configured" | "provider-error" | "invalid-output" | "rate-limited"; sections: readonly BriefingSection[] }
export interface BriefingRequest { lens: RoleLens; scenario: DemoScenario; ownerOverrides: Readonly<Record<string, string>>; doneItemIds: readonly string[]; snoozedUntil: Readonly<Record<string, string>> }
export interface BriefingFacts { snapshot: WorkRadarSnapshot; sections: readonly BriefingSection[]; evidence: Readonly<Record<BriefingSectionKey, readonly SampleSourceRecord[]>> }

const scenarios = new Set<DemoScenario>(["normal", "stale", "conflict", "partial", "error"]);
const memberIds = new Set(teamMembers.filter((member) => member.role === "Engineer").map((member) => member.id));
const itemIds = new Set(workItems.map((item) => item.id));
const sectionKeys: readonly BriefingSectionKey[] = ["topWork", "changes", "attention", "blockers"];
const titles: Record<BriefingSectionKey, string> = { topWork: "Top work", changes: "What changed", attention: "Needs attention", blockers: "Who is blocked" };

function isRecord(value: unknown): value is Record<string, unknown> { return Boolean(value) && typeof value === "object" && !Array.isArray(value); }
function isStringMap(value: unknown, values: ReadonlySet<string>): value is Record<string, string> {
  return isRecord(value) && Object.entries(value).length <= workItems.length
    && Object.entries(value).every(([key, entry]) => itemIds.has(key) && typeof entry === "string" && values.has(entry));
}

export function parseBriefingRequest(value: unknown): BriefingRequest | null {
  if (!isRecord(value) || !["pm", "em"].includes(String(value.lens)) || !scenarios.has(value.scenario as DemoScenario)
    || !isStringMap(value.ownerOverrides, memberIds) || !isRecord(value.snoozedUntil)
    || Object.entries(value.snoozedUntil).length > workItems.length
    || !Object.entries(value.snoozedUntil).every(([key, date]) => itemIds.has(key) && typeof date === "string"
      && Number.isFinite(Date.parse(date)) && Date.parse(date) <= Date.now() + 8 * 24 * 60 * 60 * 1000)
    || !Array.isArray(value.doneItemIds) || value.doneItemIds.length > workItems.length
    || !value.doneItemIds.every((id) => typeof id === "string" && itemIds.has(id))) return null;
  return {
    lens: value.lens as RoleLens, scenario: value.scenario as DemoScenario,
    ownerOverrides: value.ownerOverrides as Record<string, string>, doneItemIds: [...new Set(value.doneItemIds as string[])],
    snoozedUntil: value.snoozedUntil as Record<string, string>,
  };
}

function buildSnapshot(request: BriefingRequest): WorkRadarSnapshot {
  const initial = createInitialDemoState();
  const state: PersistedDemoState = { ...initial, ...request };
  const memberById = new Map(teamMembers.map((member) => [member.id, member]));
  const items: readonly WorkItem[] = workItems.map((item) => {
    const ownerId = state.ownerOverrides[item.id] ?? item.ownerId;
    return { ...item, ownerId, ownerName: ownerId ? memberById.get(ownerId)?.name : item.ownerName,
      status: state.doneItemIds.includes(item.id) ? "done" : item.status, snoozedUntil: state.snoozedUntil[item.id] };
  });
  return { lens: state.lens, scenario: state.scenario, workItems: items, sources: applyScenarioToSources(sampleSources, state.scenario),
    members: teamMembers, milestones, dependencies: [], actions: [], decisions: [] };
}

function byIds(snapshot: WorkRadarSnapshot, ids: readonly string[]): SampleSourceRecord[] {
  return ids.map((id) => snapshot.sources.find((source) => source.id === id)).filter((source): source is SampleSourceRecord => Boolean(source));
}
function allFresh(records: readonly SampleSourceRecord[]): boolean { return records.length > 0 && records.every((record) => record.freshness === "fresh"); }

export function createBriefingFacts(request: BriefingRequest): BriefingFacts {
  const snapshot = buildSnapshot(request);
  const top = selectTopWork(snapshot, snapshot.lens);
  const topEvidence = top ? byIds(snapshot, top.sourceRecordIds) : [];
  const changeEvidence = byIds(snapshot, snapshot.scenario === "conflict"
    ? ["source-web-482", "source-slack-482-conflict"] : ["source-pr-841", "source-slack-817"]);
  const riskItem = snapshot.workItems.find((item) => item.id === impactAssessment.itemId && item.status !== "done");
  const attentionEvidence = riskItem ? byIds(snapshot, [...impactAssessment.claim.sourceRecordIds, "source-mob-beta"]) : [];
  const doneIds = new Set(snapshot.workItems.filter((item) => item.status === "done").map((item) => item.id));
  const blockerEvidence = snapshot.sources.filter((source) => Boolean(source.fields.wait) && source.freshness !== "missing" && !doneIds.has(source.itemId))
    .sort((a, b) => String(a.fields.owner).localeCompare(String(b.fields.owner)) || a.id.localeCompare(b.id));
  const topText = top
    ? top.title + (top.dueLabel ? " is " + top.dueLabel.toLowerCase() : " is the highest-priority open work")
      + (top.ownerName ? "; owner " + top.ownerName : "; owner needs confirmation") + "."
    : "No active work remains in this synthetic sample; all work is complete or snoozed.";
  const changeText = snapshot.scenario === "conflict"
    ? "Checkout recovery has conflicting sample status values: Jira says In Review and Slack says In Progress."
    : changeEvidence.length ? changeEvidence.map((source) => source.externalId + ": " + source.summary + ".").join(" ")
      : "No changes are present in this sample view.";
  const attentionText = riskItem
    ? impactAssessment.claim.text + " This impact is inferred; confirm whether the contract blocks downstream work."
    : "No active inferred impact needs review in this sample.";
  const blockerText = blockerEvidence.length
    ? blockerEvidence.map((source) => (source.fields.owner ?? "Unknown teammate") + ": " + source.summary
      + (source.fields.wait ? " (reported wait: " + source.fields.wait + ")" : "") + ".").join(" ")
    : "No blocked teammate is listed in this synthetic sample.";
  const sections: BriefingSection[] = [
    { key: "topWork", title: titles.topWork, text: topText, certainty: allFresh(topEvidence) ? "confirmed" : "needs-confirmation", sourceRecordIds: topEvidence.map((s) => s.id) },
    { key: "changes", title: titles.changes, text: changeText, certainty: allFresh(changeEvidence) && snapshot.scenario !== "conflict" ? "confirmed" : "needs-confirmation", sourceRecordIds: changeEvidence.map((s) => s.id) },
    { key: "attention", title: titles.attention, text: attentionText, certainty: riskItem ? "inferred" : "needs-confirmation", sourceRecordIds: attentionEvidence.map((s) => s.id) },
    { key: "blockers", title: titles.blockers, text: blockerText, certainty: allFresh(blockerEvidence) ? "confirmed" : "needs-confirmation", sourceRecordIds: blockerEvidence.map((s) => s.id) },
  ];
  return { snapshot, sections, evidence: { topWork: topEvidence, changes: changeEvidence, attention: attentionEvidence, blockers: blockerEvidence } };
}

export function createDeterministicBriefing(request: BriefingRequest): BriefingResult {
  return { mode: "fallback", reason: "not-configured", sections: createBriefingFacts(request).sections };
}

export function briefingSchema() {
  return {
    type: "object",
    properties: { sections: { type: "array", minItems: 4, maxItems: 4, items: {
      type: "object", properties: {
        key: { type: "string", enum: [...sectionKeys] },
        text: { type: "string" },
        sourceRecordIds: { type: "array", items: { type: "string", enum: sampleSources.map((source) => source.id) } },
      }, required: ["key", "text", "sourceRecordIds"], additionalProperties: false,
    } } },
    required: ["sections"], additionalProperties: false,
  } as const;
}

function words(text: string): Set<string> { return new Set(text.toLowerCase().match(/[a-z0-9]+(?:-[a-z0-9]+)*/g) ?? []); }

function textIsGrounded(key: BriefingSectionKey, text: string, evidence: readonly SampleSourceRecord[], canonical: BriefingSection, snapshot: WorkRadarSnapshot): boolean {
  if (!evidence.length) return text === canonical.text;
  const evidenceText = evidence.map((source) => source.id + " " + source.externalId + " " + source.summary + " " + JSON.stringify(source.fields)).join(" ");
  const contextItem = snapshot.workItems.find((item) => evidence.some((source) => source.itemId === item.id));
  const evidenceWords = words(evidenceText + " " + (contextItem ? contextItem.id + " " + contextItem.title + " " + contextItem.summary + " " + (contextItem.dueLabel ?? "") : ""));
  const outputWords = words(text);
  const meaningfulOverlap = [...outputWords].filter((word) => word.length > 3 && evidenceWords.has(word));
  if (meaningfulOverlap.length < (key === "attention" || key === "blockers" ? 2 : 1)) return false;
  const names = teamMembers.map((member) => member.name).filter((name) => text.toLowerCase().includes(name.toLowerCase()));
  if (names.some((name) => !evidenceText.toLowerCase().includes(name.toLowerCase()))) return false;
  const ids = text.match(/\b[A-Z]{2,}-[A-Z0-9]+(?:-[A-Z0-9]+)*\b/g) ?? [];
  const permittedIds = new Set(evidence.flatMap((source) => [source.id, source.externalId, source.itemId]));
  if (ids.some((id) => !permittedIds.has(id))) return false;
  const numbers = text.match(/\b\d+(?:\.\d+)?\b/g) ?? [];
  const evidenceNumbers = new Set(evidenceText.match(/\b\d+(?:\.\d+)?\b/g) ?? []);
  if (numbers.some((number) => !evidenceNumbers.has(number))) return false;
  if (key === "attention") {
    if (!/mobile\s+beta/i.test(text) || !/\b(may|might|could|possible|potential|possibly)\b/i.test(text)) return false;
    if (/\b(will|does|is|has)\s+(?:definitely\s+)?(?:block|delay|risk|impact)\b/i.test(text)) return false;
  }
  if (key === "blockers" && evidence.some((source) => source.fields.owner && !text.toLowerCase().includes(source.fields.owner.toLowerCase()))) return false;
  return true;
}

export function validateModelBriefing(value: unknown, facts: BriefingFacts): readonly BriefingSection[] | null {
  if (!isRecord(value) || !Array.isArray(value.sections) || value.sections.length !== sectionKeys.length) return null;
  const candidates = new Map<BriefingSectionKey, { text: string; ids: string[] }>();
  for (const valueSection of value.sections) {
    if (!isRecord(valueSection) || !sectionKeys.includes(valueSection.key as BriefingSectionKey)
      || typeof valueSection.text !== "string" || valueSection.text.trim().length < 8 || valueSection.text.length > 360
      || !Array.isArray(valueSection.sourceRecordIds) || !valueSection.sourceRecordIds.every((id) => typeof id === "string")) return null;
    const key = valueSection.key as BriefingSectionKey;
    if (candidates.has(key)) return null;
    candidates.set(key, { text: valueSection.text.trim(), ids: valueSection.sourceRecordIds as string[] });
  }
  const output: BriefingSection[] = [];
  for (const key of sectionKeys) {
    const candidate = candidates.get(key);
    const canonical = facts.sections.find((section) => section.key === key);
    const evidence = facts.evidence[key];
    if (!candidate || !canonical || candidate.ids.length !== canonical.sourceRecordIds.length
      || new Set(candidate.ids).size !== candidate.ids.length
      || canonical.sourceRecordIds.some((id) => !candidate.ids.includes(id))
      || !textIsGrounded(key, candidate.text, evidence, canonical, facts.snapshot)) return null;
    output.push({ ...canonical, text: candidate.text });
  }
  return output;
}
