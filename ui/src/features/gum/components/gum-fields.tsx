/**
 * Kleine, wiederverwendbare Formularfelder fuer die GUM-Editoren (passiv).
 * Reine Praesentations-/Eingabe-Bausteine — keine Berechnung, kein Parsing.
 */
import type { ReactNode } from "react";
import { Input } from "@/components/ui/input";
import { cn } from "@/shared/lib/utils";

export function Field({
  label,
  children,
  className,
}: {
  label: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <label className={cn("space-y-1 text-sm", className)}>
      <span className="font-medium">{label}</span>
      {children}
    </label>
  );
}

export function TextField({
  label,
  value,
  onChange,
  placeholder,
  className,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  className?: string;
}) {
  return (
    <Field label={label} className={className}>
      <Input
        aria-label={label}
        value={value}
        placeholder={placeholder}
        onChange={(event) => onChange(event.target.value)}
      />
    </Field>
  );
}

export function NumberField({
  label,
  value,
  onChange,
  className,
}: {
  label: string;
  value: number;
  onChange: (value: number) => void;
  className?: string;
}) {
  return (
    <Field label={label} className={className}>
      <Input
        aria-label={label}
        type="number"
        inputMode="decimal"
        value={Number.isFinite(value) ? String(value) : ""}
        onChange={(event) => {
          const parsed = Number(event.target.value);
          onChange(event.target.value === "" || Number.isNaN(parsed) ? 0 : parsed);
        }}
      />
    </Field>
  );
}

/**
 * Optionales Zahlenfeld: leer => null (Feld fehlt im Vertrag). So bleiben
 * Divisor/Freiheitsgrade/Sensitivitaet wirklich optional.
 */
export function OptionalNumberField({
  label,
  value,
  onChange,
  className,
}: {
  label: string;
  value: number | null | undefined;
  onChange: (value: number | null) => void;
  className?: string;
}) {
  return (
    <Field label={label} className={className}>
      <Input
        aria-label={label}
        type="number"
        inputMode="decimal"
        value={value === null || value === undefined ? "" : String(value)}
        onChange={(event) => {
          if (event.target.value === "") {
            onChange(null);
            return;
          }
          const parsed = Number(event.target.value);
          onChange(Number.isNaN(parsed) ? null : parsed);
        }}
      />
    </Field>
  );
}

export function SelectField({
  label,
  value,
  options,
  onChange,
  className,
}: {
  label: string;
  value: string;
  options: ReadonlyArray<{ value: string; label: string }>;
  onChange: (value: string) => void;
  className?: string;
}) {
  return (
    <Field label={label} className={className}>
      <select
        aria-label={label}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className={cn(
          "h-9 w-full rounded-md border border-input bg-background px-3 text-sm shadow-sm transition-colors",
          "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
        )}
      >
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </Field>
  );
}
