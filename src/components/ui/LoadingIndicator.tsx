import { LoaderCircle } from "lucide-react";

export function LoadingIndicator({ label = "Loading" }: { label?: string }) {
  return (
    <span role="status" className="inline-flex items-center gap-2 text-sm text-ink-secondary">
      <LoaderCircle aria-hidden="true" className="size-4 motion-safe:animate-spin" />
      <span>{label}</span>
    </span>
  );
}
