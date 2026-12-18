import { GitBranch, MessageSquare, SquareKanban } from "lucide-react";
import type { SampleSourceRecord } from "@/domain/models";
import { Badge } from "@/components/ui/Badge";

const sourceIcons = {
  GitHub: GitBranch,
  Jira: SquareKanban,
  Slack: MessageSquare,
} as const;

export function SourceAttribution({ source, compact = false }: { source: SampleSourceRecord; compact?: boolean }) {
  const Icon = sourceIcons[source.source];
  const time = new Intl.DateTimeFormat("en-US", {
    hour: "numeric",
    minute: "2-digit",
    timeZone: "Asia/Kolkata",
  }).format(new Date(source.observedAt));

  return (
    <span className="inline-flex min-w-0 flex-wrap items-center gap-2 text-xs text-ink-secondary">
      <Icon aria-hidden="true" className="size-4 shrink-0 text-ink-muted" />
      {!compact ? <span>{source.source}</span> : null}
      <span className="truncate font-source text-[11px] text-ink-muted">{source.externalId}</span>
      <span className="shrink-0 text-ink-muted">Sample {time}</span>
      {source.freshness === "stale" ? <Badge tone="stale">Stale</Badge> : null}
      {source.freshness === "missing" ? <Badge tone="stale">Source unavailable · last known</Badge> : null}
      {source.freshness === "conflicting" ? <Badge tone="conflict">Conflicting value</Badge> : null}
    </span>
  );
}
