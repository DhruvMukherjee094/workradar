import Link from "next/link";
import { EmptyState } from "@/components/ui/EmptyState";

export default function NotFound() {
  return <EmptyState title="That sample item was not found"><p>Check the item ID or return to the Priority Feed.</p><Link className="inline-flex min-h-10 items-center rounded-control bg-action px-4 text-sm font-semibold text-action-text hover:bg-action-hover" href="/priority">Open Priority Feed</Link></EmptyState>;
}
