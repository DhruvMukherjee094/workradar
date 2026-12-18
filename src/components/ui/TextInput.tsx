import { forwardRef, type InputHTMLAttributes } from "react";
import { Search } from "lucide-react";

interface TextInputProps extends InputHTMLAttributes<HTMLInputElement> {
  label: string;
  hint?: string;
  error?: string;
}

export const TextInput = forwardRef<HTMLInputElement, TextInputProps>(function TextInput({ label, hint, error, id, className = "", ...props }, ref) {
  const inputId = id ?? props.name ?? "workradar-input";
  const hintId = hint ? `${inputId}-hint` : undefined;
  const errorId = error ? `${inputId}-error` : undefined;
  return (
    <div className="grid gap-2">
      <label htmlFor={inputId} className="text-sm font-semibold text-ink-secondary">{label}</label>
      <div className={`flex min-h-12 items-center gap-3 rounded-control border ${error ? "border-priority-critical" : "border-control-border"} bg-surface-inset px-3.5 text-ink focus-within:border-focus`}>
        <Search aria-hidden="true" className="size-5 shrink-0 text-ink-muted" />
        <input
          ref={ref}
          id={inputId}
          aria-describedby={[hintId, errorId].filter(Boolean).join(" ") || undefined}
          aria-invalid={Boolean(error)}
          className={`min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-input-placeholder ${className}`}
          {...props}
        />
        {props.type === "search" ? <kbd className="rounded-md border border-line bg-surface-raised px-2 py-1 font-source text-xs text-ink-muted">/</kbd> : null}
      </div>
      {hint ? <p id={hintId} className="text-xs text-ink-muted">{hint}</p> : null}
      {error ? <p id={errorId} role="alert" className="text-xs font-medium text-priority-critical">{error}</p> : null}
    </div>
  );
});
