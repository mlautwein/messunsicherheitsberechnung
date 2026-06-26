import { FlaskConical } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { useT } from "@/shared/i18n";

/**
 * Klarer Hinweis-Badge fuer Hybrid: das Datenmodell ist vorbereitet, aber es
 * wird keine Hybrid-Berechnung ausgefuehrt. GUF und Monte-Carlo haben eigene
 * explizite Beta-Auswertungspanels.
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
