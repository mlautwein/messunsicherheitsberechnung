import { useState } from "react";
import { parseDecimalInput, formatNumber } from "@/shared/lib/number-format";
import { cn } from "@/shared/lib/utils";

/**
 * Numerische Eingabe: Anzeige lokalisiert (Dezimalkomma erlaubt), gespeicherter
 * Wert ist invariant (number). Es wird NICHT gerechnet und nicht gerundet —
 * nur das Trennzeichen normalisiert (docs/15, Abschnitt 5.3).
 *
 * Ungültige, nicht-leere Eingaben werden beim Verlassen sichtbar als ungültig
 * markiert (`aria-invalid` + roter Rahmen) und der Wert bleibt unverändert,
 * statt die Eingabe still zu verschlucken (docs/22, D4).
 */
interface NumberInputProps {
  value: number | null;
  onChange: (value: number | null) => void;
  locale?: string;
  placeholder?: string;
  className?: string;
  "aria-label"?: string;
}

export function NumberInput({
  value,
  onChange,
  locale = "de-DE",
  placeholder,
  className,
  ...aria
}: NumberInputProps) {
  const [draft, setDraft] = useState<string | null>(null);
  const [invalid, setInvalid] = useState(false);

  const display = draft ?? (value === null ? "" : formatNumber(value, locale, { maximumFractionDigits: 20 }));

  return (
    <input
      {...aria}
      inputMode="decimal"
      placeholder={placeholder}
      value={display}
      aria-invalid={invalid || undefined}
      onChange={(e) => {
        setDraft(e.target.value);
        if (invalid) setInvalid(false);
      }}
      onBlur={() => {
        if (draft === null) return; // unverändert → nichts committen
        const parsed = parseDecimalInput(draft);
        if (parsed === null && draft.trim() !== "") {
          // Nicht-leere, nicht parsebare Eingabe: sichtbar ungültig, Wert behalten.
          setInvalid(true);
          return;
        }
        setInvalid(false);
        onChange(parsed);
        setDraft(null);
      }}
      className={cn(
        "h-[var(--density-control-height)] w-full rounded-control border bg-background px-3 text-sm tabular-nums",
        "focus-visible:outline-none focus-visible:ring-2",
        invalid ? "border-danger focus-visible:ring-danger" : "border-input focus-visible:ring-ring",
        className,
      )}
    />
  );
}
