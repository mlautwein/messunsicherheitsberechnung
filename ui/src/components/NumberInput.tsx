import { useState } from "react";
import { parseDecimalInput, formatNumber } from "@/shared/lib/number-format";
import { cn } from "@/shared/lib/utils";

/**
 * Numerische Eingabe: Anzeige lokalisiert (Dezimalkomma erlaubt), gespeicherter
 * Wert ist invariant (number). Es wird NICHT gerechnet und nicht gerundet —
 * nur das Trennzeichen normalisiert (docs/15, Abschnitt 5.3).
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

  const display = draft ?? (value === null ? "" : formatNumber(value, locale, { maximumFractionDigits: 20 }));

  return (
    <input
      {...aria}
      inputMode="decimal"
      placeholder={placeholder}
      value={display}
      onChange={(e) => setDraft(e.target.value)}
      onBlur={() => {
        onChange(draft === null ? value : parseDecimalInput(draft));
        setDraft(null);
      }}
      className={cn(
        "h-9 w-full rounded-md border border-input bg-background px-3 text-sm tabular-nums",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
        className,
      )}
    />
  );
}
