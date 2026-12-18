"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { Flag, Layers3, Sparkles, UserRound } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { EmptyState } from "@/components/ui/EmptyState";
import { RowActionsMenu } from "@/components/ui/RowActionsMenu";
import { SourceAttribution } from "@/components/ui/SourceAttribution";
import { SurfaceCard } from "@/components/ui/SurfaceCard";
import { TextInput } from "@/components/ui/TextInput";
import { useWorkRadar } from "@/components/shell/WorkRadarShell";
import { searchSnapshot } from "@/domain/logic";
import type { SearchFilters, SearchResult } from "@/domain/models";

const scopes: readonly { id: SearchFilters["scope"]; label: string }[] = [
  { id: "all", label: "All results" }, { id: "work", label: "Work items" }, { id: "people", label: "People" }, { id: "milestones", label: "Milestones" }, { id: "sources", label: "Source records" },
];

export default function SearchPage({ initialQuery, initialScope }: { initialQuery?: string; initialScope?: SearchFilters["scope"] }) {
  const { snapshot } = useWorkRadar();
  const initial = initialQuery === undefined ? "identity API contract" : initialQuery;
  const [query, setQuery] = useState(initial);
  const [draft, setDraft] = useState(initial);
  const [scope, setScope] = useState<SearchFilters["scope"]>(initialScope ?? "all");
  const inputRef = useRef<HTMLInputElement>(null);
  const results = useMemo(() => searchSnapshot(snapshot, { query, scope }), [snapshot, query, scope]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (event.key === "/" && target?.tagName !== "INPUT" && target?.tagName !== "TEXTAREA" && !target?.isContentEditable) {
        event.preventDefault(); inputRef.current?.focus();
      }
      if (event.key === "Escape" && document.activeElement === inputRef.current) {
        setDraft(""); setQuery(""); inputRef.current?.blur();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const submit = (event: FormEvent<HTMLFormElement>) => { event.preventDefault(); setQuery(draft.trim()); };
  const clear = () => { setDraft(""); setQuery(""); };

  return (
    <div className="grid gap-6">
      <header className="grid gap-1"><h1 className="font-display text-3xl font-extrabold tracking-[-0.035em] text-ink sm:text-4xl">Search delivery context</h1><p className="text-base text-ink-secondary sm:text-lg">Find work, people, milestones and source records.</p></header>

      <form className="grid gap-3 md:grid-cols-[minmax(0,1fr)_auto] md:items-end" onSubmit={submit} role="search">
        <TextInput ref={inputRef} label="Search" name="q" type="search" value={draft} onChange={(event) => setDraft(event.target.value)} placeholder="Search work, people, milestones or source IDs" />
        <button type="submit" className="min-h-12 rounded-control bg-action px-6 text-sm font-bold text-action-text hover:bg-action-hover active:bg-action-active">Search</button>
      </form>

      <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Search result scope"><span className="mr-1 text-sm text-ink-secondary">Scope:</span>
        {scopes.map((entry) => <button key={entry.id} type="button" aria-pressed={scope === entry.id} onClick={() => setScope(entry.id)} className={`min-h-9 rounded-pill border px-3.5 text-sm font-medium ${scope === entry.id ? "border-action bg-action text-action-text" : "border-control-border bg-surface text-ink-secondary hover:bg-surface-raised"}`}>{entry.label}</button>)}
      </div>

      {query ? <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_320px]">
        <div className="grid content-start gap-3">
          <p className="text-sm font-semibold text-ink" aria-live="polite">{results.length} {results.length === 1 ? "result" : "results"}</p>
          {results.length ? results.map((result) => <SearchResultCard key={`${result.kind}:${result.id}`} result={result} query={query} scope={scope} />) : <EmptyState title={`No results for “${query}”`}><p>Try a shorter title, an owner name, a milestone, or an exact source ID.</p><div className="flex flex-wrap gap-2"><button type="button" onClick={clear} className="font-semibold text-action-on-dark underline underline-offset-2">Clear query</button><button type="button" onClick={() => setScope("all")} className="font-semibold text-action-on-dark underline underline-offset-2">Broaden scope</button></div></EmptyState>}
          <p className="border-t border-line pt-4 text-xs text-ink-muted">Synthetic sample results only · no external systems connected.</p>
        </div>
        <SurfaceCard raised className="h-fit p-5"><h2 className="font-display text-lg font-bold text-ink">Search tips</h2><ul className="mt-3 grid gap-3 pl-4 text-sm leading-5 text-ink-secondary marker:text-ink-muted"><li><strong className="text-ink">Use an exact ID.</strong> Try WEB-482, PR-841 or SLACK-817.</li><li><strong className="text-ink">Search a person.</strong> Owners and blocked teammates are indexed.</li><li><strong className="text-ink">Check inferred context.</strong> A possible milestone effect stays labeled inferred.</li><li><strong className="text-ink">Narrow the scope.</strong> Choose a result type above.</li></ul></SurfaceCard>
      </div> : <EmptyState title="Search the Northstar sample"><p>Search work titles, owners, milestones, or source IDs. Press <kbd className="rounded border border-line px-1.5 font-source text-xs">/</kbd> to focus search.</p><button type="button" onClick={() => { setDraft("identity API contract"); setQuery("identity API contract"); }} className="font-semibold text-action-on-dark underline underline-offset-2">Show a sample query</button></EmptyState>}
    </div>
  );
}

function SearchResultCard({ result, query, scope }: { result: SearchResult; query: string; scope: SearchFilters["scope"] }) {
  const { snapshot } = useWorkRadar();
  const sourceRecords = result.sourceRecordIds.map((id) => snapshot.sources.find((source) => source.id === id)).filter((source): source is NonNullable<typeof source> => Boolean(source));
  const Icon = result.kind === "work" ? Layers3 : result.kind === "person" ? UserRound : Flag;
  const href = `/items/${result.itemId}?${new URLSearchParams({ from: "search", q: query, scope }).toString()}`;
  const freshnessTone = result.freshness === "stale" || result.freshness === "missing" ? "stale" : result.freshness === "conflicting" ? "conflict" : null;
  return <SurfaceCard className="p-4 sm:p-5">
    <div className="flex items-start gap-3"><span className="grid size-10 shrink-0 place-items-center rounded-control bg-surface-raised text-action-on-dark"><Icon aria-hidden="true" className="size-5" /></span>
      <div className="min-w-0 flex-1"><div className="flex flex-wrap items-center gap-2"><Link href={href} className="font-display text-lg font-bold text-ink hover:text-action-on-dark">{result.title}</Link>{result.status ? <Badge tone={result.status === "done" ? "success" : result.status === "blocked" ? "high" : "confirmed"}>{result.status === "in-review" ? "In Review" : result.status.replaceAll("-", " ")}</Badge> : null}{freshnessTone ? <Badge tone={freshnessTone}>{result.freshness === "conflicting" ? "Conflict" : result.freshness === "missing" ? "Source unavailable" : "Stale"}</Badge> : null}</div>
        <p className="mt-0.5 text-xs text-ink-muted">{result.kind === "work" ? `Work item · ID: ${result.id}` : result.kind === "person" ? `Person · ID: ${result.id}` : result.kind === "milestone" ? `Milestone · ID: ${result.id}` : `Source record · ${result.id}`}</p>
      </div><RowActionsMenu itemId={result.itemId} />
    </div>
    <p className="mt-3 text-sm leading-6 text-ink-secondary">{result.summary}</p>
    {result.kind === "work" && result.id === "ID-API-CONTRACT" ? <div className="mt-3"><Badge tone="inferred" icon={<Sparkles aria-hidden="true" className="size-3.5" />}>Potential Mobile beta impact · inferred · medium confidence</Badge></div> : null}
    {result.kind === "milestone" ? <p className="mt-2 text-sm text-ink-secondary">No confirmed dependency link.</p> : null}
    {sourceRecords.length ? <div className="mt-3 flex flex-wrap gap-x-4 gap-y-2">{sourceRecords.map((source) => <SourceAttribution key={source.id} source={source} />)}</div> : null}
  </SurfaceCard>;
}
