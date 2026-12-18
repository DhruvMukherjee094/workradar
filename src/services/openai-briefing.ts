import { briefingSchema, createDeterministicBriefing, createBriefingFacts, validateModelBriefing } from "./briefing.ts";
import type { BriefingRequest, BriefingResult } from "./briefing.ts";

interface OpenAIResponse {
  status?: string;
  output_text?: string;
  output?: Array<{ type?: string; content?: Array<{ type?: string; text?: string }> }>;
}

function readOutputText(response: OpenAIResponse): string | null {
  if (typeof response.output_text === "string") return response.output_text;
  const texts = (response.output ?? []).flatMap((item) => item.content ?? [])
    .filter((content) => content.type === "output_text" && typeof content.text === "string")
    .map((content) => content.text as string);
  return texts.join("\n") || null;
}

export async function generateBriefingWithOpenAI(
  request: BriefingRequest,
  apiKey: string | undefined,
  model = "gpt-6-luna",
  fetcher: typeof fetch = fetch,
): Promise<BriefingResult> {
  const fallback = createDeterministicBriefing(request);
  if (!apiKey) return fallback;
  const facts = createBriefingFacts(request);
  const evidenceInput = facts.sections.map((section) => ({
    key: section.key,
    expectedCertainty: section.certainty,
    requiredSourceRecordIds: section.sourceRecordIds,
    allowedEvidence: facts.evidence[section.key].map((source) => ({
      id: source.id,
      externalId: source.externalId,
      source: source.source,
      summary: source.summary,
      observedAt: source.observedAt,
      freshness: source.freshness,
      fields: source.fields,
    })),
    canonicalContext: section.key === "attention" ? {
      allowedInference: section.text,
      milestone: "Mobile beta (possible impact, inferred)",
      unresolvedQuestion: "Whether the Identity API contract blocks downstream work",
    } : section.text,
  }));
  try {
    const response = await fetcher("https://api.openai.com/v1/responses", {
      method: "POST",
      headers: { Authorization: "Bearer " + apiKey, "Content-Type": "application/json" },
      signal: AbortSignal.timeout(12_000),
      body: JSON.stringify({
        model,
        store: false,
        max_output_tokens: 700,
        instructions: [
          "Create a concise synthetic delivery briefing with exactly four sections using the supplied keys.",
          "Use only the supplied evidence. Cite the exact required sourceRecordIds for each section; do not add or omit IDs.",
          "Write brief, readable paraphrases. Do not invent people, IDs, dates, status, durations, dependencies, actions, or decisions.",
          "The attention section must remain explicitly uncertain: the Mobile beta effect is inferred, and whether the Identity API contract blocks downstream work needs confirmation.",
          "The other sections may report only their supplied facts. Never make a dependency edge or recommendation decision.",
          "Return only the required structured object.",
        ].join(" "),
        input: JSON.stringify(evidenceInput),
        text: { format: { type: "json_schema", name: "workradar_daily_briefing", strict: true, schema: briefingSchema() } },
      }),
    });
    if (!response.ok) return { ...fallback, reason: "provider-error" };
    const payload = await response.json() as OpenAIResponse;
    if (payload.status && payload.status !== "completed") return { ...fallback, reason: "provider-error" };
    const text = readOutputText(payload);
    if (!text) return { ...fallback, reason: "provider-error" };
    const parsed: unknown = JSON.parse(text);
    const validated = validateModelBriefing(parsed, facts);
    if (!validated) return { ...fallback, reason: "invalid-output" };
    return { mode: "ai", model, sections: validated };
  } catch {
    return { ...fallback, reason: "provider-error" };
  }
}

export function serializeBriefingEvidence(request: BriefingRequest): string {
  const facts = createBriefingFacts(request);
  return JSON.stringify(facts.sections.map((section) => ({
    key: section.key,
    certainty: section.certainty,
    sourceRecordIds: section.sourceRecordIds,
    sources: facts.evidence[section.key].map((source) => ({
      id: source.id, externalId: source.externalId, source: source.source,
      summary: source.summary, observedAt: source.observedAt, freshness: source.freshness, fields: source.fields,
    })),
  })));
}
