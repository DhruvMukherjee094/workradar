import type {
  ActionLogEntry,
  DemoScenario,
  DecisionLogEntry,
  EvidenceClaim,
  FreshnessWindow,
  PersistedDemoState,
  PriorityFeedRow,
  PriorityReason,
  RoleLens,
  SampleSourceRecord,
  SearchFilters,
  SearchResult,
  TeamFilter,
  TeamMember,
  WorkAction,
  WorkItem,
  WorkRadarSnapshot,
} from "./models.ts";

export const STORAGE_VERSION = 1 as const;

export function createInitialDemoState(): PersistedDemoState {
  return {
    schemaVersion: STORAGE_VERSION,
    lens: "pm",
    scenario: "normal",
    ownerOverrides: {},
    doneItemIds: [],
    snoozedUntil: {},
    actions: [],
    decisions: [],
  };
}

const SNAPSHOT_END = Date.parse("2026-12-17T23:59:59+05:30");
const DAY_MS = 24 * 60 * 60 * 1000;

export function applyScenarioToSources(
  sources: readonly SampleSourceRecord[],
  scenario: DemoScenario,
): SampleSourceRecord[] {
  if (scenario === "stale") {
    return sources.map((source) => ({
      ...source,
      observedAt: "2026-12-16T08:24:00+05:30",
      freshness: "stale",
    }));
  }
  if (scenario === "partial") {
    return sources.map((source) => source.id === "source-slack-817"
      ? { ...source, freshness: "missing" }
      : source);
  }
  if (scenario === "conflict") {
    return sources.map((source) => source.id === "source-web-482"
      ? { ...source, freshness: "conflicting", fields: { ...source.fields, status: "In Review" } }
      : source.id === "source-slack-482-conflict"
        ? { ...source, freshness: "conflicting", fields: { ...source.fields, status: "In Progress" } }
        : source);
  }
  if (scenario === "error") {
    return sources.map((source) => source.source === "Jira" ? { ...source, freshness: "stale" } : { ...source });
  }
  return sources.map((source) => ({ ...source }));
}

export function getScenarioMessage(scenario: DemoScenario): string | null {
  switch (scenario) {
    case "stale": return "Synthetic stale-data scenario · showing last-known records from 16 Dec 2026.";
    case "conflict": return "Synthetic conflict scenario · Jira says In Review; Slack says In Progress for WEB-482.";
    case "partial": return "Synthetic partial-data scenario · SLACK-817 is unavailable; its last-known sample remains visible.";
    case "error": return "Synthetic sample-source error · Jira is unavailable; any displayed values are last-known fixtures. No external connection is active.";
    default: return null;
  }
}

function isActive(item: WorkItem, snapshot: WorkRadarSnapshot, now: number): boolean {
  return item.status !== "done" && !snapshot.actions.some((action) => action.itemId === item.id && action.action === "mark-done" && !action.undone)
    && !(item.snoozedUntil && Date.parse(item.snoozedUntil) > now);
}

export function selectTopWork(snapshot: WorkRadarSnapshot, lens: RoleLens, now = Date.now()): WorkItem | undefined {
  const active = snapshot.workItems.filter((item) => isActive(item, snapshot, now));
  return [...active].sort((a, b) => {
    const rank = (item: WorkItem) => lens === "em"
      ? item.status === "blocked" ? 0 : item.priority === "critical" ? 1 : item.priority === "due" ? 2 : 3
      : item.priority === "due" ? 0 : item.status === "blocked" ? 1 : item.priority === "critical" ? 2 : 3;
    return rank(a) - rank(b) || a.title.localeCompare(b.title) || a.id.localeCompare(b.id);
  })[0];
}

export function sortWorkItems(items: readonly WorkItem[], lens: RoleLens): WorkItem[] {
  const baseRank = (item: WorkItem) => item.priority === "critical" ? 0 : item.priority === "high" ? 1 : item.priority === "due" ? 2 : 3;
  return [...items].sort((a, b) => {
    const aRank = lens === "em" && a.status === "blocked" ? -1 : baseRank(a);
    const bRank = lens === "em" && b.status === "blocked" ? -1 : baseRank(b);
    return aRank - bRank || a.title.localeCompare(b.title) || a.id.localeCompare(b.id);
  });
}

export function buildPriorityFeed(snapshot: WorkRadarSnapshot, lens: RoleLens): PriorityFeedRow[] {
  const sources = new Map(snapshot.sources.map((source) => [source.id, source]));
  const items = new Map(snapshot.workItems.map((item) => [item.id, item]));
  const risk = items.get("ID-API-CONTRACT");
  const checkout = items.get("WEB-482");
  const testEnv = items.get("WEB-517");
  const isDone = (id: string) => snapshot.actions.some((entry) => entry.itemId === id && entry.action === "mark-done" && !entry.undone)
    || items.get(id)?.status === "done";
  const isSnoozed = (id: string) => Boolean(items.get(id)?.snoozedUntil && Date.parse(items.get(id)!.snoozedUntil!) > Date.now());
  const rows: PriorityFeedRow[] = [];

  if (risk && !isDone(risk.id) && !isSnoozed(risk.id)) {
    rows.push({ id: risk.id, itemId: risk.id, title: risk.title, detail: "Potential Mobile beta effect · inferred · medium confidence", reason: "needs-review", badge: "NEEDS REVIEW", tone: "critical", sourceRecordIds: ["source-pr-841", "source-slack-817"], rank: lens === "pm" ? 0 : 1 });
    const pr = sources.get("source-pr-841");
    if (pr) rows.push({ id: "PR-841", itemId: risk.id, title: "Identity API contract moved to In Review", detail: "Confirmed source status update", reason: "changed", badge: "CHANGED", tone: "confirmed", sourceRecordIds: [pr.id], rank: lens === "pm" ? 2 : 3 });
    const leo = sources.get("source-slack-812");
    if (leo) rows.push({ id: "SLACK-812", itemId: risk.id, title: "Leo Chen awaiting schema decision", detail: `Blocked · waiting ${leo.fields.wait ?? "time unknown"}`, reason: "blocked", badge: "BLOCKED", tone: "critical", sourceRecordIds: [leo.id], rank: lens === "em" ? 0 : 3 });
  }
  if (checkout && !isDone(checkout.id) && !isSnoozed(checkout.id)) {
    const record = sources.get("source-web-482");
    rows.push({ id: checkout.id, itemId: checkout.id, title: checkout.title, detail: `${checkout.ownerName ?? "Unassigned"} · ${checkout.dueLabel ?? "Due date not supplied"}`, reason: "due", badge: checkout.dueLabel?.toUpperCase() ?? "DUE", tone: "due", sourceRecordIds: checkout.sourceRecordIds, ownerId: checkout.ownerId, rank: lens === "pm" ? 1 : 4 });
    if (record?.freshness === "conflicting") {
      rows.push({ id: "WEB-482-conflict", itemId: checkout.id, title: "Conflicting status reported for Checkout recovery", detail: "Jira reports In Review; Slack reports In Progress", reason: "conflict", badge: "CONFLICT", tone: "conflict", sourceRecordIds: ["source-web-482", "source-slack-482-conflict"], ownerId: checkout.ownerId, rank: lens === "em" ? 1 : 2 });
    }
  }
  if (testEnv && !isDone(testEnv.id) && !isSnoozed(testEnv.id)) {
    rows.push({ id: testEnv.id, itemId: testEnv.id, title: testEnv.title, detail: "Blocked · waiting for test environment", reason: "blocked", badge: "BLOCKED", tone: "high", sourceRecordIds: testEnv.sourceRecordIds, ownerId: testEnv.ownerId, rank: lens === "em" ? 0 : 4 });
  }

  const staleSourceIds = new Set(snapshot.sources.filter((source) => source.freshness === "stale").map((source) => source.id));
  const missingSourceIds = new Set(snapshot.sources.filter((source) => source.freshness === "missing").map((source) => source.id));
  const augmented = rows.map((row) => {
    if (row.reason === "conflict") return row;
    if (row.sourceRecordIds.some((id) => staleSourceIds.has(id))) return { ...row, reason: "stale" as const, badge: "STALE", tone: "stale" as const, detail: `${row.detail} · last known 16 Dec` };
    if (row.sourceRecordIds.some((id) => missingSourceIds.has(id))) return { ...row, detail: `${row.detail} · source missing` };
    return row;
  });
  return augmented.sort((a, b) => a.rank - b.rank || a.title.localeCompare(b.title) || a.id.localeCompare(b.id));
}

export function filterPriorityFeed(
  rows: readonly PriorityFeedRow[],
  options: { reason: PriorityReason; team: TeamFilter; freshness: FreshnessWindow },
  members: readonly TeamMember[],
  sources: readonly SampleSourceRecord[],
): PriorityFeedRow[] {
  const memberById = new Map(members.map((member) => [member.id, member]));
  const sourceById = new Map(sources.map((source) => [source.id, source]));
  return rows.filter((row) => {
    if (options.reason !== "all" && row.reason !== options.reason) return false;
    if (options.team !== "all" && row.ownerId && memberById.get(row.ownerId)?.team !== options.team) return false;
    if (options.freshness === "today" && !row.sourceRecordIds.some((id) => sourceById.get(id)?.observedAt.startsWith("2026-12-17"))) return false;
    if (options.freshness === "24h" && !row.sourceRecordIds.some((id) => SNAPSHOT_END - Date.parse(sourceById.get(id)?.observedAt ?? "") <= DAY_MS && SNAPSHOT_END >= Date.parse(sourceById.get(id)?.observedAt ?? ""))) return false;
    return true;
  });
}

export function searchSnapshot(snapshot: WorkRadarSnapshot, filters: SearchFilters): SearchResult[] {
  const query = filters.query.trim().toLocaleLowerCase();
  if (!query) return [];
  const tokens = query.split(/\s+/).filter(Boolean);
  const itemById = new Map(snapshot.workItems.map((item) => [item.id, item]));
  const sourcesByItem = new Map<string, SampleSourceRecord[]>();
  for (const source of snapshot.sources) {
    const records = sourcesByItem.get(source.itemId) ?? [];
    records.push(source);
    sourcesByItem.set(source.itemId, records);
  }
  const results: SearchResult[] = [];
  const scopes = filters.scope === "all" ? ["work", "people", "milestones", "sources"] : [filters.scope];
  const add = (result: SearchResult, haystack: string) => {
    if (tokens.every((token) => haystack.toLocaleLowerCase().includes(token))) results.push(result);
  };

  if (scopes.includes("work")) for (const item of snapshot.workItems) {
    add({ id: item.id, kind: "work", title: item.title, summary: item.summary, itemId: item.id, sourceRecordIds: item.sourceRecordIds, status: item.status, ownerName: item.ownerName }, `${item.id} ${item.title} ${item.summary} ${item.ownerName ?? ""} ${item.status}`);
  }
  if (scopes.includes("people")) for (const member of snapshot.members) {
    const related = snapshot.sources.filter((source) => source.fields.owner?.toLowerCase() === member.name.toLowerCase());
    const itemId = related[0]?.itemId ?? snapshot.workItems.find((item) => item.ownerId === member.id)?.id ?? "ID-API-CONTRACT";
    add({ id: member.id, kind: "person", title: member.name, summary: `${member.role} · ${member.team}`, itemId, sourceRecordIds: related.map((source) => source.id) }, `${member.id} ${member.name} ${member.role} ${member.team} ${related.map((source) => source.externalId + " " + source.summary).join(" ")}`);
  }
  if (scopes.includes("milestones")) for (const milestone of snapshot.milestones) {
    const evidence = milestone.sourceRecordIds.map((id) => snapshot.sources.find((source) => source.id === id)).filter((source): source is SampleSourceRecord => Boolean(source));
    add({ id: milestone.id, kind: "milestone", title: milestone.name, summary: `Target ${milestone.targetDate} · possible impact is inferred`, itemId: "ID-API-CONTRACT", sourceRecordIds: milestone.sourceRecordIds }, `${milestone.id} ${milestone.name} ${milestone.targetDate} ${evidence.map((source) => source.externalId + " " + source.summary).join(" ")}`);
  }
  if (scopes.includes("sources")) for (const source of snapshot.sources) {
    const item = itemById.get(source.itemId);
    add({ id: source.id, kind: "source", title: source.externalId, summary: source.summary, itemId: source.itemId, sourceRecordIds: [source.id], status: item?.status, ownerName: source.fields.owner, freshness: source.freshness }, `${source.id} ${source.source} ${source.externalId} ${source.itemId} ${source.summary} ${Object.values(source.fields).join(" ")}`);
  }
  const kindOrder = { work: 0, person: 1, milestone: 2, source: 3 };
  return results.sort((a, b) => {
    const aExact = a.id.toLowerCase() === query || a.title.toLowerCase() === query ? 0 : a.title.toLowerCase().startsWith(query) ? 1 : 2;
    const bExact = b.id.toLowerCase() === query || b.title.toLowerCase() === query ? 0 : b.title.toLowerCase().startsWith(query) ? 1 : 2;
    return aExact - bExact || kindOrder[a.kind] - kindOrder[b.kind] || a.title.localeCompare(b.title) || a.id.localeCompare(b.id);
  });
}

export function applyDemoAction(
  state: PersistedDemoState,
  action: WorkAction,
  actorId: string,
  createdAt: string,
  previousValue: string,
  id: string,
): PersistedDemoState {
  const entry: ActionLogEntry = { id, itemId: action.itemId, action: action.type, actorId, createdAt, previousValue, nextValue: action.type === "assign" ? action.assigneeId : action.type === "mark-done" ? "true" : action.until };
  if (action.type === "assign") return { ...state, ownerOverrides: { ...state.ownerOverrides, [action.itemId]: action.assigneeId }, actions: [...state.actions, entry] };
  if (action.type === "mark-done") return { ...state, doneItemIds: [...new Set([...state.doneItemIds, action.itemId])], actions: [...state.actions, entry] };
  return { ...state, snoozedUntil: { ...state.snoozedUntil, [action.itemId]: action.until }, actions: [...state.actions, entry] };
}

export function undoLastDemoAction(state: PersistedDemoState): { state: PersistedDemoState; undone?: ActionLogEntry } {
  const index = state.actions.findLastIndex((entry) => !entry.undone);
  if (index < 0) return { state };
  const entry = state.actions[index];
  const actions = [...state.actions];
  actions[index] = { ...entry, undone: true };
  if (entry.action === "assign") {
    const ownerOverrides = { ...state.ownerOverrides };
    if (entry.previousValue) ownerOverrides[entry.itemId] = entry.previousValue;
    else delete ownerOverrides[entry.itemId];
    return { state: { ...state, ownerOverrides, actions }, undone: actions[index] };
  }
  if (entry.action === "mark-done") return { state: { ...state, doneItemIds: state.doneItemIds.filter((id) => id !== entry.itemId), actions }, undone: actions[index] };
  const snoozedUntil = { ...state.snoozedUntil };
  if (entry.previousValue) snoozedUntil[entry.itemId] = entry.previousValue;
  else delete snoozedUntil[entry.itemId];
  return { state: { ...state, snoozedUntil, actions }, undone: actions[index] };
}

export function appendDecision(
  state: PersistedDemoState,
  decision: Omit<DecisionLogEntry, "id" | "createdAt">,
  createdAt: string,
  id: string,
): PersistedDemoState {
  return { ...state, decisions: [...state.decisions, { ...decision, id, createdAt }] };
}

export function validateEvidenceClaim(claim: EvidenceClaim, sources: readonly SampleSourceRecord[]): boolean {
  const knownIds = new Set(sources.map((source) => source.id));
  if (claim.sourceRecordIds.length === 0 || !claim.sourceRecordIds.every((id) => knownIds.has(id))) return false;
  if (claim.certainty === "inferred") return Boolean(claim.rationale && claim.confidence);
  return true;
}
