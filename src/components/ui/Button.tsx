import type { ButtonHTMLAttributes, ReactNode } from "react";
import { LoaderCircle } from "lucide-react";

type ButtonVariant = "primary" | "secondary" | "tertiary";

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  leadingIcon?: ReactNode;
  trailingIcon?: ReactNode;
  loading?: boolean;
}

const variantClasses: Record<ButtonVariant, string> = {
  primary: "border-transparent bg-action text-action-text shadow-sm hover:bg-action-hover active:bg-action-active",
  secondary: "border-control-border bg-surface-raised text-ink hover:bg-row-hover active:bg-row-selected",
  tertiary: "border-transparent bg-transparent text-action-on-dark hover:bg-row-hover hover:text-ink active:bg-row-selected",
};

export function Button({
  variant = "secondary",
  leadingIcon,
  trailingIcon,
  loading = false,
  className = "",
  children,
  disabled,
  ...props
}: ButtonProps) {
  return (
    <button
      className={`inline-flex min-h-10 items-center justify-center gap-2 rounded-control border px-3.5 text-sm font-semibold transition-colors disabled:cursor-not-allowed disabled:border-line disabled:bg-disabled-surface disabled:text-disabled-text ${variantClasses[variant]} ${className}`}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      {...props}
    >
      {loading ? <LoaderCircle aria-hidden="true" className="size-4 motion-safe:animate-spin" /> : leadingIcon}
      <span>{children}</span>
      {trailingIcon}
    </button>
  );
}
