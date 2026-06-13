import type { ReactNode } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/shared/lib/utils";

/**
 * Gemeinsamer Rahmen aller Diagramme (docs/17 §6.2): Titel, optionaler
 * Untertitel, Inhalt. Diagramme zeigen ausschließlich Engine-/Eingabewerte —
 * jede Karte muss eine zugängliche Alternative (Tabelle/Liste) enthalten.
 */
export function ChartCard({
  title,
  subtitle,
  children,
  className,
}: {
  title: string;
  subtitle?: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <Card className={cn(className)}>
      <CardHeader className="pb-2">
        <CardTitle className="text-sm">{title}</CardTitle>
        {subtitle ? <p className="text-xs text-muted-foreground">{subtitle}</p> : null}
      </CardHeader>
      <CardContent>{children}</CardContent>
    </Card>
  );
}
