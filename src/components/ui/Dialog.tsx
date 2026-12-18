"use client";

import { useEffect, useId, useRef, type ReactNode } from "react";
import { X } from "lucide-react";

export function Dialog({
  open,
  title,
  description,
  children,
  onClose,
}: {
  open: boolean;
  title: string;
  description?: string;
  children: ReactNode;
  onClose: () => void;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const id = useId();
  const titleId = `workradar-dialog-title-${id}`;
  const descriptionId = description ? `workradar-dialog-description-${id}` : undefined;

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    <dialog
        ref={dialogRef}
        onCancel={(event) => { event.preventDefault(); onClose(); }}
        onClose={onClose}
        aria-labelledby={titleId}
        aria-describedby={descriptionId}
        className="m-auto w-[calc(100%-2rem)] max-w-lg rounded-surface border border-control-border bg-surface-dialog p-5 text-ink shadow-popover backdrop:bg-black/70 sm:p-6"
      >
        <header className="mb-4 flex items-start justify-between gap-4">
          <div className="grid gap-1">
            <h2 id={titleId} className="font-display text-xl font-bold text-ink">{title}</h2>
            {description ? <p id={descriptionId} className="text-sm leading-6 text-ink-secondary">{description}</p> : null}
          </div>
          <button type="button" onClick={onClose} aria-label="Close dialog" className="grid size-9 shrink-0 place-items-center rounded-control text-ink-muted hover:bg-row-hover hover:text-ink">
            <X aria-hidden="true" className="size-4" />
          </button>
        </header>
        {children}
    </dialog>
  );
}
