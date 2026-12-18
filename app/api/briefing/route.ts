import { NextRequest, NextResponse } from "next/server";
import { parseBriefingRequest } from "@/services/briefing";
import { createDeterministicBriefing } from "@/services/briefing";
import { generateBriefingWithOpenAI } from "@/services/openai-briefing";

export const runtime = "nodejs";
export const maxDuration = 15;

const WINDOW_MS = 60_000;
const MAX_REQUESTS_PER_WINDOW = 3;
const requestWindows = new Map<string, { start: number; count: number }>();

function isRateLimited(request: NextRequest): boolean {
  const forwarded = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  const clientIp = forwarded || request.headers.get("x-real-ip") || "unknown";
  const now = Date.now();
  const current = requestWindows.get(clientIp);
  if (!current || now - current.start >= WINDOW_MS) {
    if (requestWindows.size > 500) {
      for (const [key, value] of requestWindows) if (now - value.start >= WINDOW_MS) requestWindows.delete(key);
    }
    requestWindows.set(clientIp, { start: now, count: 1 });
    return false;
  }
  current.count += 1;
  return current.count > MAX_REQUESTS_PER_WINDOW;
}

export async function POST(request: NextRequest) {
  const length = Number(request.headers.get("content-length") ?? 0);
  if (length > 12_000) return NextResponse.json({ error: "Request is too large." }, { status: 413 });
  let body: unknown;
  try {
    const raw = await request.text();
    if (raw.length > 12_000) return NextResponse.json({ error: "Request is too large." }, { status: 413 });
    body = JSON.parse(raw) as unknown;
  } catch { return NextResponse.json({ error: "Invalid request." }, { status: 400 }); }
  const safeRequest = parseBriefingRequest(body);
  if (!safeRequest) return NextResponse.json({ error: "Invalid briefing context." }, { status: 400 });
  if (!process.env.OPENAI_API_KEY) return NextResponse.json(createDeterministicBriefing(safeRequest));
  if (isRateLimited(request)) {
    return NextResponse.json({ ...createDeterministicBriefing(safeRequest), reason: "rate-limited" });
  }
  const model = process.env.OPENAI_MODEL?.trim() || "gpt-6-luna";
  const result = await generateBriefingWithOpenAI(safeRequest, process.env.OPENAI_API_KEY, model);
  return NextResponse.json(result);
}
