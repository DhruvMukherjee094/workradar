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
import { createBriefingFacts, createDeterministicBriefing, parseBriefingRequest, validateModelBriefing } from "../src/services/briefing.ts";
import { generateBriefingWithOpenAI } from "../src/services/openai-briefing.ts";

function makeSnapshot(state = createInitialDemoState()) {
  return {
    lens: state.lens,
    scenario: state.scenario,
    workItems,
    sources: sampleSources,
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

test("briefing request accepts only bounded synthetic demo overlays", () => {
  const valid = parseBriefingRequest({ lens: "pm", scenario: "normal", ownerOverrides: {}, doneItemIds: [], snoozedUntil: {} });
  assert.ok(valid);
  assert.equal(parseBriefingRequest({ lens: "admin", scenario: "normal", ownerOverrides: {}, doneItemIds: [], snoozedUntil: {} }), null);
  assert.equal(parseBriefingRequest({ lens: "pm", scenario: "normal", ownerOverrides: { "WEB-482": "unknown-user" }, doneItemIds: [], snoozedUntil: {} }), null);
  assert.equal(parseBriefingRequest({ lens: "pm", scenario: "normal", ownerOverrides: {}, doneItemIds: ["external-item"], snoozedUntil: {} }), null);
});

test("briefing model output requires four evidence-grounded sections with required citations", () => {
  const request = { lens: "pm", scenario: "normal", ownerOverrides: {}, doneItemIds: [], snoozedUntil: {} };
  const fallback = createDeterministicBriefing(request);
  const candidate = { sections: fallback.sections.map(({ key, text, sourceRecordIds }) => ({ key, text, sourceRecordIds })) };
  assert.equal(validateModelBriefing(candidate, createBriefingFacts(request))?.length, 4);
  const fabricated = structuredClone(candidate);
  fabricated.sections.find((section) => section.key === "attention").text = "The Mobile beta release will be blocked by an approved dependency next week.";
  assert.equal(validateModelBriefing(fabricated, createBriefingFacts(request)), null);
  const uncited = structuredClone(candidate);
  uncited.sections[0].sourceRecordIds = [];
  assert.equal(validateModelBriefing(uncited, createBriefingFacts(request)), null);
});

test("AI briefing uses structured Responses output when available and falls back safely", async () => {
  const request = { lens: "pm", scenario: "normal", ownerOverrides: {}, doneItemIds: [], snoozedUntil: {} };
  const fallback = createDeterministicBriefing(request);
  const modelSections = fallback.sections.map(({ key, text, sourceRecordIds }) => ({ key, text, sourceRecordIds }));
  let called = false;
  const result = await generateBriefingWithOpenAI(request, "fake-test-key", "test-model", async (_url, init) => {
    called = true;
    const body = JSON.parse(init.body);
    assert.equal(body.store, false);
    assert.equal(body.text.format.type, "json_schema");
    return new Response(JSON.stringify({ status: "completed", output_text: JSON.stringify({ sections: modelSections }) }), { status: 200 });
  });
  assert.equal(called, true);
  assert.equal(result.mode, "ai");
  assert.equal(result.model, "test-model");
  let missingKeyCalled = false;
  const noKey = await generateBriefingWithOpenAI(request, undefined, "test-model", async () => { missingKeyCalled = true; throw new Error("must not call provider"); });
  assert.equal(noKey.mode, "fallback");
  assert.equal(missingKeyCalled, false);
  const invalid = await generateBriefingWithOpenAI(request, "fake-test-key", "test-model", async () => new Response(JSON.stringify({ status: "completed", output_text: JSON.stringify({ sections: [] }) }), { status: 200 }));
  assert.equal(invalid.mode, "fallback");
  assert.equal(invalid.reason, "invalid-output");
  const failed = await generateBriefingWithOpenAI(request, "fake-test-key", "test-model", async () => new Response("{}", { status: 503 }));
  assert.equal(failed.mode, "fallback");
  assert.equal(failed.reason, "provider-error");
});
