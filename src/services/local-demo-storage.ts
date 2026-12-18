import type { DemoScenario, PersistedDemoState } from "../domain/models.ts";
import { createInitialDemoState, STORAGE_VERSION } from "../domain/logic.ts";

const STORAGE_KEY = "workradar.demo.v1";
const scenarios = new Set<DemoScenario>(["normal", "stale", "conflict", "partial", "error"]);

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function stringRecord(value: unknown): value is Record<string, string> {
  return isRecord(value) && Object.entries(value).every(([key, entry]) => key.length > 0 && typeof entry === "string");
}

function validAction(value: unknown): boolean {
  if (!isRecord(value)) return false;
  return typeof value.id === "string" && typeof value.itemId === "string"
    && ["assign", "mark-done", "snooze"].includes(String(value.action))
    && typeof value.actorId === "string" && typeof value.createdAt === "string" && Number.isFinite(Date.parse(value.createdAt))
    && (value.previousValue === undefined || typeof value.previousValue === "string")
    && (value.nextValue === undefined || typeof value.nextValue === "string")
    && (value.undone === undefined || typeof value.undone === "boolean");
}

function validDecision(value: unknown): boolean {
  return isRecord(value) && typeof value.id === "string" && typeof value.itemId === "string"
    && typeof value.responseId === "string" && ["approved", "edited", "rejected"].includes(String(value.outcome))
    && typeof value.actorId === "string" && typeof value.createdAt === "string" && Number.isFinite(Date.parse(value.createdAt))
    && (value.editedText === undefined || typeof value.editedText === "string");
}

export function decodeDemoState(value: unknown): PersistedDemoState | null {
  if (!isRecord(value) || value.schemaVersion !== STORAGE_VERSION
    || !["pm", "em"].includes(String(value.lens)) || !scenarios.has(value.scenario as DemoScenario)
    || !stringRecord(value.ownerOverrides) || !stringRecord(value.snoozedUntil)
    || !Array.isArray(value.doneItemIds) || !value.doneItemIds.every((entry) => typeof entry === "string")
    || !Array.isArray(value.actions) || !value.actions.every(validAction)
    || !Array.isArray(value.decisions) || !value.decisions.every(validDecision)
    || !Object.values(value.snoozedUntil).every((date) => Number.isFinite(Date.parse(date)))) return null;
  return {
    schemaVersion: STORAGE_VERSION,
    lens: value.lens as PersistedDemoState["lens"],
    scenario: value.scenario as DemoScenario,
    ownerOverrides: value.ownerOverrides,
    doneItemIds: [...new Set(value.doneItemIds as string[])],
    snoozedUntil: value.snoozedUntil,
    actions: value.actions,
    decisions: value.decisions,
  };
}

export function readDemoState(storage: Pick<Storage, "getItem" | "setItem">): { state: PersistedDemoState; recovered: boolean } {
  const initial = createInitialDemoState();
  try {
    const raw = storage.getItem(STORAGE_KEY);
    if (raw === null) return { state: initial, recovered: false };
    const decoded = decodeDemoState(JSON.parse(raw) as unknown);
    if (decoded) return { state: decoded, recovered: false };
    storage.setItem(STORAGE_KEY, JSON.stringify(initial));
    return { state: initial, recovered: true };
  } catch {
    try { storage.setItem(STORAGE_KEY, JSON.stringify(initial)); } catch { /* Storage may be blocked; demo still works in memory. */ }
    return { state: initial, recovered: true };
  }
}

export function writeDemoState(storage: Pick<Storage, "setItem">, state: PersistedDemoState): boolean {
  try {
    storage.setItem(STORAGE_KEY, JSON.stringify(state));
    return true;
  } catch {
    return false;
  }
}

export function resetDemoState(storage: Pick<Storage, "removeItem">): void {
  try { storage.removeItem(STORAGE_KEY); } catch { /* In-memory reset remains available. */ }
}

export const DEMO_STORAGE_KEY = STORAGE_KEY;
