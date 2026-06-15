import type { MethodKind } from "@/schemas";
import { useT } from "@/shared/i18n";
import { METHOD_KINDS } from "../measurement-model";
import { SelectField } from "./gum-fields";

/**
 * Methodenauswahl (TopDown / GUM-GUF / Monte-Carlo / Hybrid), GUM-Welle 1.
 * Reine Auswahl — schaltet NICHT still die Berechnung um. Die aktive
 * Auswertung bleibt Top-down, bis das GUM-Modul aktiv ist.
 */
export function MethodKindSelect({
  value,
  onChange,
}: {
  value: MethodKind;
  onChange: (kind: MethodKind) => void;
}) {
  const t = useT();
  const options = METHOD_KINDS.map((kind) => ({
    value: kind,
    label: t.methodKind.values[kind],
  }));

  return (
    <div className="space-y-1">
      <SelectField
        label={t.gum.methodSection.label}
        value={value}
        options={options}
        onChange={(next) => onChange(next as MethodKind)}
      />
      <p className="text-xs text-muted-foreground">{t.gum.methodDescriptions[value]}</p>
    </div>
  );
}
