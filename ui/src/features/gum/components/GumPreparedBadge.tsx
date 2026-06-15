import { FlaskConical } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { useT } from "@/shared/i18n";

/**
 * Klarer Hinweis-Badge: das GUM-Datenmodell ist erfasst/vorbereitet, aber die
 * Berechnung (GUF/Monte-Carlo) ist noch nicht aktiv. Verhindert die falsche
 * Erwartung eines GUM-Ergebnisses (docs/11 §4: keine stille Methodenumschaltung).
 */
export function GumPreparedBadge() {
  const t = useT();
  return (
    <Badge
      variant="outline"
      className="border-warning/50 text-warning-foreground"
      title={t.gum.preparedBadge}
    >
      <FlaskConical className="size-3.5" aria-hidden />
      {t.gum.preparedBadge}
    </Badge>
  );
}
