"use client";

import { CircleAlert } from "lucide-react";
import { Button } from "@/components/ui/Button";

export default function RouteError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <section role="alert" className="grid justify-items-start gap-4 rounded-surface border border-priority-critical/50 bg-priority-critical-surface p-6">
      <CircleAlert aria-hidden="true" className="size-6 text-priority-critical" />
      <div><h1 className="font-display text-xl font-bold text-ink">This sample view did not load</h1><p className="mt-1 text-sm text-ink-secondary">Try rendering the local sample again. No external source is connected.</p></div>
      <Button variant="secondary" onClick={reset}>Try again</Button>
    </section>
  );
}
