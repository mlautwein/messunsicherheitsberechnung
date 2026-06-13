/**
 * Warnungsverteilung nach Kategorie (docs/17 §6.3 V3).
 * Gruppierung AUSSCHLIESSLICH über Code-Präfixe — keine Interpretation der
 * Warnungstexte; die Engine-Texte selbst bleiben verbatim im WarningPanel.
 */
import type { DomainWarning } from "@/schemas";
import { useT } from "@/shared/i18n";

export type WarningCategory = "precision" | "bias" | "validation" | "engine" | "other";

const CATEGORY_ORDER: WarningCategory[] = ["precision", "bias", "validation", "engine", "other"];

export function categorizeWarningCode(code: string): WarningCategory {
  const prefix = code.split(".")[0];
  if (prefix === "precision" || prefix === "bias" || prefix === "validation" || prefix === "engine") {
    return prefix;
  }
  return "other";
}

export function groupWarningsByCategory(
  warnings: DomainWarning[],
): Array<{ category: WarningCategory; count: number }> {
  const counts = new Map<WarningCategory, number>();
  for (const warning of warnings) {
    const category = categorizeWarningCode(warning.code);
    counts.set(category, (counts.get(category) ?? 0) + 1);
  }
  return CATEGORY_ORDER.filter((category) => counts.has(category)).map((category) => ({
    category,
    count: counts.get(category) ?? 0,
  }));
}

export function WarningDistribution({ warnings }: { warnings: DomainWarning[] }) {
  const t = useT();
  const groups = groupWarningsByCategory(warnings);

  if (groups.length === 0) {
    return <p className="text-sm text-muted-foreground">{t.warnings.none}</p>;
  }

  const max = Math.max(...groups.map((g) => g.count));

  return (
    <ul className="space-y-1.5">
      {groups.map((group) => (
        <li key={group.category} className="flex items-center gap-2 text-sm">
          <span className="w-32 shrink-0 text-muted-foreground">
            {t.warnings.categories[group.category]}
          </span>
          <span aria-hidden className="h-2 flex-1 rounded-full bg-muted">
            <span
              className="block h-2 rounded-full bg-warning"
              style={{ width: `${(group.count / max) * 100}%` }}
            />
          </span>
          <span className="w-6 shrink-0 text-right font-mono tabular-nums">{group.count}</span>
        </li>
      ))}
    </ul>
  );
}
