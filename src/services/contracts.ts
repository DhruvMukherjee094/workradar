import type {
  DemoScenario,
  EvidenceClaim,
  ResponseOption,
  SampleSourceRecord,
  WorkRadarSnapshot,
} from "@/domain/models";

export interface DemoStorage {
  load(): Promise<WorkRadarSnapshot | null>;
  save(snapshot: WorkRadarSnapshot): Promise<void>;
  clear(): Promise<void>;
}

export interface ScenarioDefinition {
  id: DemoScenario;
  label: string;
  description: string;
}

export interface BriefingDraft {
  title: string;
  claims: readonly EvidenceClaim[];
  responses: readonly ResponseOption[];
  sourceRecordIds: readonly string[];
  provenance: "sample" | "ai-draft-evidence-checked";
}

/** Reserved for the optional server-side AI phase; no provider is called in Phase 1. */
export interface BriefingProvider {
  createBriefing(records: readonly SampleSourceRecord[]): Promise<BriefingDraft>;
}
