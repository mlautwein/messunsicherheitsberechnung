import { useCallback, useEffect, useId, useRef, useState } from "react";
import { Info } from "lucide-react";
import { cn } from "@/shared/lib/utils";

/**
 * Kontexthilfe-Icon (docs/17 §3.4, Teil B5): Kurztext als title-Tooltip bei
 * Hover/Fokus, ausführlicher Popover bei Klick/Enter. Tastaturzugänglich
 * (Enter/Space öffnet, Esc schließt), verknüpft über aria-describedby.
 */
export function InfoTip({
  label,
  children,
  className,
}: {
  /** Kurzbeschreibung (Tooltip + aria-label des Buttons). */
  label: string;
  /** Ausführlicher Hilfetext im Popover. */
  children: React.ReactNode;
  className?: string;
}) {
  const [open, setOpen] = useState(false);
  const id = useId();
  const rootRef = useRef<HTMLSpanElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);

  const closeAndRestoreFocus = useCallback(() => {
    setOpen(false);
    window.setTimeout(() => buttonRef.current?.focus(), 0);
  }, []);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") closeAndRestoreFocus();
    };
    const onPointerDown = (event: PointerEvent) => {
      if (rootRef.current && !rootRef.current.contains(event.target as Node)) setOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("pointerdown", onPointerDown);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("pointerdown", onPointerDown);
    };
  }, [closeAndRestoreFocus, open]);

  return (
    <span ref={rootRef} className={cn("relative inline-flex", className)}>
      <button
        ref={buttonRef}
        type="button"
        aria-label={label}
        title={label}
        aria-haspopup="dialog"
        aria-controls={id}
        aria-expanded={open}
        aria-describedby={open ? id : undefined}
        onClick={() => setOpen((v) => !v)}
        className="inline-flex size-5 items-center justify-center rounded-full text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        <Info className="size-3.5" aria-hidden />
      </button>
      {open ? (
        <span
          id={id}
          role="tooltip"
          className="absolute left-0 top-6 z-30 block w-72 rounded-md border border-border bg-card p-3 text-xs leading-relaxed text-foreground shadow-md"
        >
          {children}
        </span>
      ) : null}
    </span>
  );
}
