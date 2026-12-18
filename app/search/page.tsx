import SearchClient from "@/components/search/SearchClient";
import type { SearchFilters } from "@/domain/models";

const validScopes = new Set<SearchFilters["scope"]>(["all", "work", "people", "milestones", "sources"]);

export default async function SearchPage({ searchParams }: { searchParams: Promise<{ q?: string; scope?: string }> }) {
  const params = await searchParams;
  const scope = params.scope && validScopes.has(params.scope as SearchFilters["scope"])
    ? params.scope as SearchFilters["scope"]
    : undefined;
  return <SearchClient initialQuery={params.q} initialScope={scope} />;
}
