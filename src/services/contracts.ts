import type { DemoScenario, WorkRadarSnapshot } from "@/domain/models";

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

