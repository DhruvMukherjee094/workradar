import ItemDetailClient from "@/components/items/ItemDetailClient";

export default async function ItemDetailPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ from?: string; q?: string; scope?: string }> }) {
  const { id } = await params;
  const query = await searchParams;
  const returnHref = query.from === "search" && query.q
    ? `/search?${new URLSearchParams({ q: query.q, scope: query.scope ?? "all" }).toString()}`
    : "/priority";
  return <ItemDetailClient itemId={id} returnHref={returnHref} />;
}
