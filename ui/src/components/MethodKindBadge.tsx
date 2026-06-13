import type { MethodKind } from "@/schemas";
import { Badge } from "@/components/ui/badge";
import { useT } from "@/shared/i18n";

const METHOD_KINDS: MethodKind[] = ["TopDown", "GumGuf", "GumMonteCarlo", "Hybrid"];

export function normalizeMethodKind(value?: string | null): MethodKind {
  return METHOD_KINDS.includes(value as MethodKind) ? (value as MethodKind) : "TopDown";
}

export function MethodKindBadge({ kind }: { kind?: MethodKind | null }) {
  const t = useT();
  const normalized = normalizeMethodKind(kind);

  return (
    <Badge variant="outline" title={t.methodKind.title} aria-label={t.methodKind.aria(normalized)}>
      {t.methodKind.label}: {t.methodKind.values[normalized]}
    </Badge>
  );
}
