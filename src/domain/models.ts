export type RoleLens = "pm" | "em";
export type Priority = "critical" | "high" | "due" | "normal";
export type Certainty = "confirmed" | "inferred" | "needs-confirmation";
export type Freshness = "fresh" | "stale" | "missing" | "conflicting";
export type WorkStatus = "in-review" | "in-progress" | "blocked" | "done" | "open";
export type DemoScenario = "normal" | "stale" | "conflict" | "partial" | "error";

export interface SampleSourceRecord {
  id: string;
  source: "GitHub" | "Jira" | "Slack";
  externalId: string;
  itemId: string;
  observedAt: string;
  freshness: Freshness;
  summary: string;
  fields: Readonly<Record<string, string>>;
}

export interface WorkItem {
  id: string;
  title: string;
  status: WorkStatus;
  ownerId?: string;
  ownerName?: string;
  priority: Priority;
  dueLabel?: string;
  summary: string;
  sourceRecordIds: readonly string[];
  reviewReason?: string;
  snoozedUntil?: string;
}

export interface TeamMember {
  id: string;
  name: string;
  role: "Product Manager" | "Engineering Manager" | "Engineer";
  initials: string;
  team: "Product" | "Engineering";
}

export interface Milestone {
  id: string;
  name: string;
  targetDate: string;
  sourceRecordIds: readonly string[];
}

/** Only source-record-backed edges belong here; inferred impact is modeled separately. */
export interface DependencyEdge {
  fromId: string;
  toId: string;
  relation: string;
  sourceRecordId: string;
}

export interface EvidenceClaim {
  id: string;
  text: string;
  certainty: Certainty;
  sourceRecordIds: readonly string[];
  rationale?: string;
  confidence?: "low" | "medium" | "high";
}

export interface ImpactAssessment {
  itemId: string;
  milestoneId: string;
  claim: EvidenceClaim;
  confirmationNeeded: string;
  hasConfirmedDependency: false;
}

export interface ResponseOption {
  id: string;
  label: string;
  tradeoff: string;
}

export type WorkAction =
  | { type: "assign"; itemId: string; assigneeId: string }
  | { type: "mark-done"; itemId: string }
  | { type: "snooze"; itemId: string; until: string };

export interface ActionLogEntry {
  id: string;
  itemId: string;
  action: WorkAction["type"];
  actorId: string;
  createdAt: string;
  previousValue?: string;
  nextValue?: string;
  undone?: boolean;
}

export interface DecisionLogEntry {
  id: string;
  itemId: string;
  responseId: string;
  outcome: "approved" | "edited" | "rejected";
  actorId: string;
  createdAt: string;
  editedText?: string;
}

export interface SearchFilters {
  query: string;
  scope: "all" | "work" | "people" | "milestones" | "sources";
}

export interface PersistedDemoState {
  schemaVersion: 1;
  lens: RoleLens;
  scenario: DemoScenario;
  ownerOverrides: Readonly<Record<string, string>>;
  doneItemIds: readonly string[];
  snoozedUntil: Readonly<Record<string, string>>;
  actions: readonly ActionLogEntry[];
  decisions: readonly DecisionLogEntry[];
}

export type PriorityReason = "all" | "needs-review" | "blocked" | "due" | "changed" | "stale" | "conflict";
export type TeamFilter = "all" | "Product" | "Engineering";
export type FreshnessWindow = "all" | "today" | "24h";

export interface PriorityFeedRow {
  id: string;
  itemId: string;
  title: string;
  detail: string;
  reason: Exclude<PriorityReason, "all">;
  badge: string;
  tone: "critical" | "high" | "due" | "confirmed" | "inferred" | "stale" | "conflict";
  sourceRecordIds: readonly string[];
  ownerId?: string;
  rank: number;
}

export type SearchResultKind = "work" | "person" | "milestone" | "source";

export interface SearchResult {
  id: string;
  kind: SearchResultKind;
  title: string;
  summary: string;
  itemId: string;
  sourceRecordIds: readonly string[];
  status?: WorkStatus;
  ownerName?: string;
  freshness?: Freshness;
}

/** Contracts for the next functional phase; the Phase 1 UI does not write to sources. */
export interface WorkRadarRepository {
  getSnapshot(): Promise<WorkRadarSnapshot>;
  applyAction(action: WorkAction): Promise<ActionLogEntry>;
  recordDecision(entry: Omit<DecisionLogEntry, "id" | "createdAt">): Promise<DecisionLogEntry>;
  setLens(lens: RoleLens): Promise<void>;
  setScenario(scenario: DemoScenario): Promise<void>;
  resetDemo(): Promise<void>;
}

export interface WorkRadarSnapshot {
  lens: RoleLens;
  scenario: DemoScenario;
  workItems: readonly WorkItem[];
  sources: readonly SampleSourceRecord[];
  members: readonly TeamMember[];
  milestones: readonly Milestone[];
  dependencies: readonly DependencyEdge[];
  actions: readonly ActionLogEntry[];
  decisions: readonly DecisionLogEntry[];
}
