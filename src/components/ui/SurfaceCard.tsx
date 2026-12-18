import type { HTMLAttributes, ReactNode } from "react";

interface SurfaceCardProps extends HTMLAttributes<HTMLElement> {
  children: ReactNode;
  raised?: boolean;
  as?: "section" | "article" | "div";
}

export function SurfaceCard({
  children,
  raised = false,
  as: Element = "section",
  className = "",
  ...props
}: SurfaceCardProps) {
  const background = raised ? "bg-surface-raised" : "bg-surface";
  return (
    <Element
      className={`rounded-surface border border-line ${background} ${className}`}
      {...props}
    >
      {children}
    </Element>
  );
}
