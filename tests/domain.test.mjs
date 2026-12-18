import test from "node:test";
import assert from "node:assert/strict";
import {
  applyDemoAction,
  applyScenarioToSources,
  appendDecision,
  buildPriorityFeed,
  createInitialDemoState,
  filterPriorityFeed,
  searchSnapshot,
  selectTopWork,
  undoLastDemoAction,
  validateEvidenceClaim,
} from "../src/domain/logic.ts";
import { impactClaim, milestones, sampleSources, teamMembers, workItems } from "../src/data/fixtures.ts";
import { decodeDemoState, readDemoState, writeDemoState, resetDemoState, DEMO_STORAGE_KEY } from "../src/services/local-demo-storage.ts";
import { createDeterministicBriefing } from "../src/services/briefing.ts";

function makeSnapshot(state = createInitialDemoState()) {
  const memberById = new Map(teamMembers.map((member) => [member.id, member]));
  const items = workItems.map((item) => {
    const ownerId = state.ownerOverrides[item.id] ?? item.ownerId;
    return {
      ...item,
      ownerId,
      ownerName: ownerId ? memberById.get(ownerId)?.name : item.ownerName,
      status: state.doneItemIds.includes(item.id) ? "done" : item.status,
      snoozedUntil: state.snoozedUntil[item.id],
    };
  });
  return {
    lens: state.lens,
    scenario: state.scenario,
    workItems: items,
    sources: applyScenarioToSources(sampleSources, state.scenario),
    members: teamMembers,
    milestones,
    dependencies: [],
    actions: state.actions,
    decisions: state.decisions,
  };
}

test("priority order is deterministic and the EM lens lifts blocked work without removing rows", () => {
  const snapshot = makeSnapshot();
  const pm = buildPriorityFeed(snapshot, "pm");
  const em = buildPriorityFeed(snapshot, "em");
  assert.equal(pm[0].reason, "needs-review");
  assert.equal(em[0].reason, "blocked");
  assert.deepEqual(new Set(pm.map((row) => row.id)), new Set(em.map((row) => row.id)));
  assert.deepEqual(pm.map((row) => row.id), buildPriorityFeed(snapshot, "pm").map((row) => row.id));
});

test("PM top work centers the due-today commitment; EM top work centers a blocker", () => {
  const snapshot = makeSnapshot();
  assert.equal(selectTopWork(snapshot, "pm")?.id, "WEB-482");
  assert.equal(selectTopWork(snapshot, "em")?.id, "WEB-517");
});

test("search indexes work, owner, milestone, and source identifiers by scope", () => {
  const snapshot = makeSnapshot();
  assert.equal(searchSnapshot(snapshot, { query: "Checkout recovery", scope: "work" })[0]?.id, "WEB-482");
  assert.ok(searchSnapshot(snapshot, { query: "Leo Chen", scope: "people" }).some((result) => result.id === "leo-chen"));
  assert.ok(searchSnapshot(snapshot, { query: "Mobile beta", scope: "milestones" }).some((result) => result.id === "MOB-BETA-DEC22"));
  assert.ok(searchSnapshot(snapshot, { query: "PR-841", scope: "sources" }).some((result) => result.title === "PR-841"));
  assert.deepEqual(searchSnapshot(snapshot, { query: "no matching sample", scope: "all" }), []);
});

test("scenario transforms expose stale, partial, conflict, and error data honestly", () => {
  assert.ok(applyScenarioToSources(sampleSources, "stale").every((source) => source.freshness === "stale"));
  assert.equal(applyScenarioToSources(sampleSources, "partial").find((source) => source.id === "source-slack-817")?.freshness, "missing");
  const conflict = applyScenarioToSources(sampleSources, "conflict");
  assert.equal(conflict.find((source) => source.id === "source-web-482")?.fields.status, "In Review");
  assert.equal(conflict.find((source) => source.id === "source-slack-482-conflict")?.fields.status, "In Progress");
  assert.ok(applyScenarioToSources(sampleSources, "error").filter((source) => source.source === "Jira").every((source) => source.freshness === "stale"));
});

test("feed filters refine by reason, owner team, and frozen snapshot date", () => {
  const snapshot = makeSnapshot();
  const rows = buildPriorityFeed(snapshot, "pm");
  assert.ok(filterPriorityFeed(rows, { reason: "blocked", team: "Engineering", freshness: "all" }, snapshot.members, snapshot.sources).length > 0);
  assert.equal(filterPriorityFeed(rows, { reason: "due", team: "Product", freshness: "all" }, snapshot.members, snapshot.sources).length, 0);
  assert.ok(filterPriorityFeed(rows, { reason: "all", team: "all", freshness: "today" }, snapshot.members, snapshot.sources).length > 0);
});

test("assign/done/snooze overlays are reversible and do not mutate fixtures", () => {
  const initial = createInitialDemoState();
  const assigned = applyDemoAction(initial, { type: "assign", itemId: "WEB-482", assigneeId: "amina-yusuf" }, "maya-patel", "2026-12-18T10:00:00Z", "", "action-1");
  assert.equal(assigned.ownerOverrides["WEB-482"], "amina-yusuf");
  const undone = undoLastDemoAction(assigned);
  assert.equal(undone.state.ownerOverrides["WEB-482"], undefined);
  assert.equal(undone.undone?.undone, true);
  const marked = applyDemoAction(initial, { type: "mark-done", itemId: "WEB-482" }, "maya-patel", "2026-12-18T10:01:00Z", "false", "action-2");
  assert.ok(marked.doneItemIds.includes("WEB-482"));
  assert.ok(!undoLastDemoAction(marked).state.doneItemIds.includes("WEB-482"));
  const snoozed = applyDemoAction(initial, { type: "snooze", itemId: "WEB-482", until: "2026-12-19T10:00:00Z" }, "maya-patel", "2026-12-18T10:02:00Z", "", "action-3");
  assert.equal(undoLastDemoAction(snoozed).state.snoozedUntil["WEB-482"], undefined);
  assert.equal(workItems.find((item) => item.id === "WEB-482")?.ownerId, "priya-nair");
});

test("decision history changes only when an explicit record operation occurs", () => {
  const initial = createInitialDemoState();
  assert.equal(initial.decisions.length, 0);
  const updated = appendDecision(initial, { itemId: "ID-API-CONTRACT", responseId: "confirm-contract", outcome: "approved", actorId: "maya-patel" }, "2026-12-18T10:00:00Z", "decision-1");
  assert.equal(updated.decisions.length, 1);
  assert.equal(updated.decisions[0].outcome, "approved");
});

test("impact claim must cite existing evidence and inferred claims need rationale/confidence", () => {
  assert.equal(validateEvidenceClaim(impactClaim, sampleSources), true);
  assert.equal(validateEvidenceClaim({ ...impactClaim, sourceRecordIds: ["missing"] }, sampleSources), false);
  assert.equal(validateEvidenceClaim({ ...impactClaim, rationale: undefined }, sampleSources), false);
});

test("versioned local state loads, and malformed or outdated payloads recover to defaults", () => {
  const initial = createInitialDemoState();
  assert.deepEqual(decodeDemoState(initial), initial);
  assert.equal(decodeDemoState({ ...initial, schemaVersion: 99 }), null);
  const map = new Map([[DEMO_STORAGE_KEY, "{bad json"]]);
  const storage = { getItem: (key) => map.get(key) ?? null, setItem: (key, value) => map.set(key, value) };
  const read = readDemoState(storage);
  assert.equal(read.recovered, true);
  assert.equal(read.state.scenario, "normal");
  assert.equal(JSON.parse(map.get(DEMO_STORAGE_KEY)).schemaVersion, 1);
});

test("visitor state is isolated per browser storage and reset restores shared fixtures", () => {
  const firstBrowser = new Map();
  const secondBrowser = new Map();
  const firstStorage = { getItem: (key) => firstBrowser.get(key) ?? null, setItem: (key, value) => firstBrowser.set(key, value), removeItem: (key) => firstBrowser.delete(key) };
  const secondStorage = { getItem: (key) => secondBrowser.get(key) ?? null, setItem: (key, value) => secondBrowser.set(key, value), removeItem: (key) => secondBrowser.delete(key) };
  const firstVisitor = { ...createInitialDemoState(), lens: "em", scenario: "conflict" };
  writeDemoState(firstStorage, firstVisitor);
  assert.equal(readDemoState(firstStorage).state.lens, "em");
  assert.equal(readDemoState(firstStorage).state.scenario, "conflict");
  assert.equal(readDemoState(secondStorage).state.lens, "pm");
  assert.equal(readDemoState(secondStorage).state.scenario, "normal");
  resetDemoState(firstStorage);
  assert.equal(readDemoState(firstStorage).state.lens, "pm");
  assert.equal(readDemoState(firstStorage).state.scenario, "normal");
  assert.equal(workItems.find((item) => item.id === "WEB-482")?.ownerId, "priya-nair");
});

const briefingText = (briefing) => briefing.sections.flatMap((section) => [section.summary, ...section.points.map((point) => point.text)]).join(" ");
const briefingSection = (briefing, key) => briefing.sections.find((section) => section.key === key);

test("rules-based briefing produces the six scannable sections with cited normal-scenario facts", () => {
  const briefing = createDeterministicBriefing(makeSnapshot(), Date.parse("2026-12-17T12:00:00+05:30"));
  const text = briefingText(briefing);
  assert.equal(briefing.mode, "rules-based");
  assert.deepEqual(briefing.sections.map((section) => section.key), ["executive", "priorities", "changes", "attention", "blockers", "decision"]);
  assert.equal(briefing.attentionCount, 3);
  assert.match(text, /Checkout recovery plan/);
  assert.match(text, /inferred/i);
  assert.match(text, /no confirmed dependency/i);
  assert.match(text, /Leo Chen/);
  assert.match(text, /Amina Yusuf/);
  assert.ok(briefingSection(briefing, "changes").points.some((point) => point.sourceRecordIds.includes("source-pr-841")));
  assert.ok(briefingSection(briefing, "changes").points.some((point) => point.sourceRecordIds.includes("source-slack-817")));
});

test("conflict scenario changes the briefing and presents both values without choosing one", () => {
  const conflict = createDeterministicBriefing(makeSnapshot({ ...createInitialDemoState(), scenario: "conflict" }), Date.parse("2026-12-17T12:00:00+05:30"));
  const changeText = briefingSection(conflict, "changes").points.map((point) => point.text).join(" ");
  assert.match(changeText, /Jira.*In Review.*Slack.*In Progress/);
  assert.equal(briefingSection(conflict, "changes").points[0].certainty, "needs-confirmation");
  assert.ok(briefingText(conflict).includes("Neither is selected as authoritative"));
});

test("stale and partial scenarios identify their data limitations", () => {
  const stale = createDeterministicBriefing(makeSnapshot({ ...createInitialDemoState(), scenario: "stale" }), Date.parse("2026-12-17T12:00:00+05:30"));
  const partial = createDeterministicBriefing(makeSnapshot({ ...createInitialDemoState(), scenario: "partial" }), Date.parse("2026-12-17T12:00:00+05:30"));
  assert.match(briefingText(stale), /stale|last-known/i);
  assert.match(briefingText(stale), /16 Dec 2026/);
  assert.match(briefingText(partial), /SLACK-817.*unavailable|unavailable.*SLACK-817/i);
  assert.match(briefingText(partial), /cannot be verified/i);
});

test("error scenario labels last-known Jira records without claiming a live outage", () => {
  const error = createDeterministicBriefing(makeSnapshot({ ...createInitialDemoState(), scenario: "error" }), Date.parse("2026-12-17T12:00:00+05:30"));
  const text = briefingText(error);
  assert.match(text, /synthetic Jira source error/i);
  assert.match(text, /last-known samples/i);
  assert.doesNotMatch(text, /Jira is currently down|live Jira outage/i);
});

test("assign and Mark Done overlays update priorities and briefing wording", () => {
  const initial = createInitialDemoState();
  const assignedState = applyDemoAction(initial, { type: "assign", itemId: "WEB-482", assigneeId: "amina-yusuf" }, "maya-patel", "2026-12-17T09:00:00+05:30", "", "assign-briefing");
  const assigned = createDeterministicBriefing(makeSnapshot(assignedState), Date.parse("2026-12-17T12:00:00+05:30"));
  assert.match(briefingText(assigned), /current demo owner is Amina Yusuf/);
  assert.match(briefingText(assigned), /local assignment/i);

  const doneState = applyDemoAction(initial, { type: "mark-done", itemId: "WEB-482" }, "maya-patel", "2026-12-17T09:00:00+05:30", "false", "done-briefing");
  const done = createDeterministicBriefing(makeSnapshot(doneState), Date.parse("2026-12-17T12:00:00+05:30"));
  const priorityText = briefingSection(done, "priorities").points.filter((point) => !point.localOnly).map((point) => point.text).join(" ");
  assert.equal(done.activeItemCount, 2);
  assert.doesNotMatch(priorityText, /Checkout recovery plan/);
  assert.match(briefingText(done), /marked Done in this browser/i);
});

test("snoozed items are excluded from active priorities and explained as local state", () => {
  const now = Date.parse("2026-12-17T12:00:00+05:30");
  const snoozedState = applyDemoAction(createInitialDemoState(), { type: "snooze", itemId: "WEB-482", until: "2026-12-19T12:00:00+05:30" }, "maya-patel", "2026-12-17T09:00:00+05:30", "", "snooze-briefing");
  const briefing = createDeterministicBriefing(makeSnapshot(snoozedState), now);
  const sourcePriorities = briefingSection(briefing, "priorities").points.filter((point) => !point.localOnly).map((point) => point.text).join(" ");
  assert.equal(briefing.activeItemCount, 2);
  assert.doesNotMatch(sourcePriorities, /Checkout recovery plan/);
  assert.match(briefingText(briefing), /snoozed until/i);
});

test("recorded decisions appear as local receipts without resolving inferred dependencies", () => {
  const decided = appendDecision(createInitialDemoState(), { itemId: "ID-API-CONTRACT", responseId: "confirm-contract", outcome: "approved", actorId: "maya-patel" }, "2026-12-17T10:00:00+05:30", "decision-briefing");
  const briefing = createDeterministicBriefing(makeSnapshot(decided), Date.parse("2026-12-17T12:00:00+05:30"));
  const decisionText = briefingSection(briefing, "decision").points.map((point) => point.text).join(" ");
  assert.match(decisionText, /Maya Patel approved/);
  assert.match(decisionText, /local decision receipt only/i);
  assert.match(decisionText, /no confirmed dependency/i);
});

test("empty briefing input returns explicit empty and confirmation states", () => {
  const empty = createDeterministicBriefing({ ...makeSnapshot(), workItems: [], sources: [], milestones: [], dependencies: [] }, Date.parse("2026-12-17T12:00:00+05:30"));
  assert.equal(empty.activeItemCount, 0);
  assert.match(briefingSection(empty, "executive").summary, /No active work remains/);
  assert.match(briefingSection(empty, "changes").points[0].text, /No source-record changes/);
  assert.match(briefingSection(empty, "blockers").points[0].text, /No blocked teammate/);
});

test("briefing generation is deterministic, leaves its input untouched, and makes no network request", () => {
  const snapshot = makeSnapshot();
  const before = structuredClone(snapshot);
  const originalFetch = globalThis.fetch;
  let requests = 0;
  globalThis.fetch = async () => { requests += 1; throw new Error("Network access is not part of the demo briefing"); };
  try {
    const first = createDeterministicBriefing(snapshot, Date.parse("2026-12-17T12:00:00+05:30"));
    const second = createDeterministicBriefing(snapshot, Date.parse("2026-12-17T12:00:00+05:30"));
    assert.deepEqual(first, second);
    assert.deepEqual(snapshot, before);
    assert.equal(requests, 0);
  } finally {
    globalThis.fetch = originalFetch;
  }
});
