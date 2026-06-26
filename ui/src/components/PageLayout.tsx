import type { ReactNode } from "react";
import { PageHeader } from "@/components/PageHeader";
import { cn } from "@/shared/lib/utils";

/**
 * Einheitliches Seitencontainer-System (docs/17 §2.4):
 *  - `form`:     schmale Inhaltsspalte, Seite scrollt (Formulare/Einstellungen).
 *  - `document`: volle Breite, Seite scrollt (Dashboard, Rechenweg, Export).
 *  - `editor`:   Kopf fix, Inhaltsbereich füllt die Resthöhe mit eigenem
 *                Scrollbereich (Tabellen-Editoren).
 * Genau EINE definierte Scrollfläche pro Seite.
 */
export type PageVariant = "form" | "document" | "editor";

interface PageLayoutProps {
  variant?: PageVariant;
  title: string;
  subtitle?: string;
  /** Zusatzelemente rechts neben dem Titel (z. B. Badges, Aktionen). */
  actions?: ReactNode;
  children: ReactNode;
  className?: string;
}

export function PageLayout({
  variant = "document",
  title,
  subtitle,
  actions,
  children,
  className,
}: PageLayoutProps) {
  const header = (
    <div className="flex flex-wrap items-start justify-between gap-3">
      <PageHeader title={title} subtitle={subtitle} />
      {actions ? <div className="flex shrink-0 items-center gap-2">{actions}</div> : null}
    </div>
  );

  if (variant === "editor") {
    return (
      <div className={cn("flex h-full min-h-0 flex-col p-6 pb-4", className)}>
        {header}
        <div className="min-h-0 flex-1 space-y-[var(--density-section-gap)] overflow-y-auto overscroll-contain pb-2 pr-1">
          {children}
        </div>
      </div>
    );
  }

  return (
    <div className={cn("h-full min-h-0 overflow-y-auto overscroll-contain p-6", className)}>
      <div className={cn("min-h-full", variant === "form" ? "mx-auto w-full max-w-3xl" : undefined)}>
        {header}
        <div className="space-y-[var(--density-section-gap)]">{children}</div>
      </div>
    </div>
  );
}
