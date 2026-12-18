import { explicitDependencies, milestones, sampleSources, teamMembers, workItems } from "@/data/fixtures";
import type { PersistedDemoState, WorkRadarSnapshot } from "@/domain/models";
import { applyScenarioToSources } from "@/domain/logic";

export function buildSnapshot(state: PersistedDemoState): WorkRadarSnapshot {
  const sources = applyScenarioToSources(sampleSources, state.scenario);
  const memberById = new Map(teamMembers.map((member) => [member.id, member]));
  const items = workItems.map((item) => {
    const ownerId = state.ownerOverrides[item.id] ?? item.ownerId;
    const ownerName = ownerId ? memberById.get(ownerId)?.name : item.ownerName;
    const done = state.doneItemIds.includes(item.id) && !state.actions.some((entry) => entry.itemId === item.id && entry.action === "mark-done" && entry.undone);
    const snoozedUntil = state.snoozedUntil[item.id];
    return { ...item, ownerId, ownerName, status: done ? "done" as const : item.status, snoozedUntil };
  });
  return {
    lens: state.lens,
    scenario: state.scenario,
    workItems: items,
    sources,
    members: teamMembers,
    milestones,
    dependencies: explicitDependencies,
    actions: state.actions,
    decisions: state.decisions,
  };
}
