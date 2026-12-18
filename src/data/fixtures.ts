import type {
  EvidenceClaim,
  ImpactAssessment,
  Milestone,
  ResponseOption,
  SampleSourceRecord,
  TeamMember,
  WorkItem,
} from "@/domain/models";

export const SAMPLE_SNAPSHOT = "17 Dec 2026";
export const WORKSPACE_NAME = "Northstar";

export const teamMembers: readonly TeamMember[] = [
  { id: "maya-patel", name: "Maya Patel", role: "Product Manager", initials: "MP", team: "Product" },
  { id: "jordan-lee", name: "Jordan Lee", role: "Engineering Manager", initials: "JL", team: "Engineering" },
  { id: "priya-nair", name: "Priya Nair", role: "Engineer", initials: "PN", team: "Engineering" },
  { id: "leo-chen", name: "Leo Chen", role: "Engineer", initials: "LC", team: "Engineering" },
  { id: "amina-yusuf", name: "Amina Yusuf", role: "Engineer", initials: "AY", team: "Engineering" },
];

export const sampleSources: readonly SampleSourceRecord[] = [
  {
    id: "source-web-482",
    source: "Jira",
    externalId: "WEB-482",
    itemId: "WEB-482",
    observedAt: "2026-12-17T08:24:00+05:30",
    freshness: "fresh",
    summary: "Checkout recovery plan due today",
    fields: { status: "In Progress", owner: "Priya Nair", due: "Today" },
  },
  {
    id: "source-pr-841",
    source: "GitHub",
    externalId: "PR-841",
    itemId: "ID-API-CONTRACT",
    observedAt: "2026-12-17T08:24:00+05:30",
    freshness: "fresh",
    summary: "Identity API contract moved to In Review",
    fields: { status: "In Review" },
  },
  {
    id: "source-slack-817",
    source: "Slack",
    externalId: "SLACK-817",
    itemId: "ID-API-CONTRACT",
    observedAt: "2026-12-17T08:17:00+05:30",
    freshness: "fresh",
    summary: "Review requested in #proj-checkout",
    fields: { channel: "#proj-checkout", event: "Review requested" },
  },
  {
    id: "source-slack-812",
    source: "Slack",
    externalId: "SLACK-812",
    itemId: "ID-API-CONTRACT",
    observedAt: "2026-12-17T08:12:00+05:30",
    freshness: "fresh",
    summary: "Leo Chen is awaiting a schema decision",
    fields: { owner: "Leo Chen", wait: "1 day", channel: "#proj-checkout" },
  },
  {
    id: "source-web-517",
    source: "Jira",
    externalId: "WEB-517",
    itemId: "WEB-517",
    observedAt: "2026-12-17T08:24:00+05:30",
    freshness: "fresh",
    summary: "Amina Yusuf is waiting for the test environment",
    fields: { owner: "Amina Yusuf", wait: "4 hours", status: "Blocked" },
  },
  {
    id: "source-mob-beta",
    source: "Jira",
    externalId: "MOB-BETA-DEC22",
    itemId: "MOB-BETA-DEC22",
    observedAt: "2026-12-17T08:24:00+05:30",
    freshness: "fresh",
    summary: "Mobile beta milestone scheduled for Dec 22",
    fields: { targetDate: "2026-12-22" },
  },
  {
    id: "source-slack-482-conflict",
    source: "Slack",
    externalId: "SLACK-482-STATUS",
    itemId: "WEB-482",
    observedAt: "2026-12-17T09:02:00+05:30",
    freshness: "fresh",
    summary: "Checkout recovery plan status reported as In Progress",
    fields: { channel: "#proj-checkout", status: "In Progress" },
  },
];

export const workItems: readonly WorkItem[] = [
  {
    id: "WEB-482",
    title: "Checkout recovery plan",
    status: "in-progress",
    ownerId: "priya-nair",
    ownerName: "Priya Nair",
    priority: "due",
    dueLabel: "Due today",
    summary: "Recovery work for the checkout flow.",
    sourceRecordIds: ["source-web-482"],
  },
  {
    id: "ID-API-CONTRACT",
    title: "Identity API contract review needs confirmation",
    status: "in-review",
    priority: "critical",
    summary: "The Mobile beta milestone may be affected if the contract remains unresolved.",
    sourceRecordIds: ["source-pr-841", "source-slack-817", "source-slack-812"],
    reviewReason: "Inferred milestone impact; confirm whether downstream work is blocked.",
  },
  {
    id: "WEB-517",
    title: "Amina Yusuf waiting for test environment",
    status: "blocked",
    ownerId: "amina-yusuf",
    ownerName: "Amina Yusuf",
    priority: "high",
    summary: "Waiting for the test environment.",
    sourceRecordIds: ["source-web-517"],
    reviewReason: "Blocked work needs a follow-up.",
  },
];

export const milestones: readonly Milestone[] = [
  {
    id: "MOB-BETA-DEC22",
    name: "Mobile beta",
    targetDate: "2026-12-22",
    sourceRecordIds: ["source-mob-beta"],
  },
];

export const explicitDependencies = [] as const;

export const impactClaim: EvidenceClaim = {
  id: "claim-mobile-beta-may-be-affected",
  text: "The Mobile beta milestone may be affected if the contract remains unresolved.",
  certainty: "inferred",
  sourceRecordIds: ["source-pr-841", "source-slack-817"],
  rationale: "The contract remains in review; downstream confirmation is missing.",
  confidence: "medium",
};

export const impactAssessment: ImpactAssessment = {
  itemId: "ID-API-CONTRACT",
  milestoneId: "MOB-BETA-DEC22",
  claim: impactClaim,
  confirmationNeeded: "Whether the contract is still blocking downstream work.",
  hasConfirmedDependency: false,
};

export const responseOptions: readonly ResponseOption[] = [
  {
    id: "confirm-contract",
    label: "Ask the API team to confirm contract status and timing",
    tradeoff: "Fast clarity - interrupts the team",
  },
  {
    id: "review-beta-scope",
    label: "Review Mobile beta scope if confirmation does not arrive",
    tradeoff: "Protects the milestone - may reduce scope",
  },
];
