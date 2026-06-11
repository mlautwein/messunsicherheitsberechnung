import type {
  BiasCorrectionMode,
  BiasDataMode,
  BiasDataSet,
  ReferenceMeasurement,
} from "@/schemas";
import { DataTableEditor, type DataTableColumn } from "@/components/DataTableEditor";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { parseDecimalInput } from "@/shared/lib/number-format";

interface BiasDataEditorProps {
  value: BiasDataSet;
  onChange: (value: BiasDataSet) => void;
}

const MODES: BiasDataMode[] = [
  "None",
  "SingleReference",
  "MultipleReferences",
  "Recovery",
  "ExternalQualityControl",
];
const CORRECTION_MODES: BiasCorrectionMode[] = [
  "NoCorrection",
  "CorrectedResult",
  "MethodCorrection",
];

function parseNumber(value: string): number | null {
  return parseDecimalInput(value);
}

function parseNumberList(value: string): number[] {
  return value
    .split(/[\t\n; ]+/)
    .map((part) => part.trim())
    .filter(Boolean)
    .map(parseNumber)
    .filter((item): item is number => item !== null);
}

function formatNumberList(values: number[] = []): string {
  return values.join("; ");
}

function normalizeForMode(data: BiasDataSet, mode: BiasDataMode): BiasDataSet {
  if (mode === "None") {
    return {
      mode,
      correctionMode: data.correctionMode ?? "NoCorrection",
      references: [],
      unit: data.unit ?? "",
    };
  }

  return {
    mode,
    correctionMode: data.correctionMode ?? "NoCorrection",
    references: data.references ?? [],
    unit: data.unit ?? "",
  };
}

export function BiasDataEditor({ value, onChange }: BiasDataEditorProps) {
  const references = value.references ?? [];
  const n = references.reduce((sum, reference) => sum + reference.observedValues.length, 0);

  const setMode = (mode: BiasDataMode) => onChange(normalizeForMode(value, mode));
  const setCorrectionMode = (correctionMode: BiasCorrectionMode) =>
    onChange({ ...value, correctionMode });

  return (
    <div className="space-y-4">
      <section className="space-y-3 rounded-md border border-border bg-card p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-semibold">Bias-/Referenzdaten</h2>
            <p className="text-xs text-muted-foreground">n beobachtete Werte = {n}</p>
          </div>
          <ModeButtons
            label="Bias-Datenmodus"
            modes={MODES}
            value={value.mode}
            onChange={setMode}
          />
        </div>

        <div className="grid gap-3 sm:grid-cols-[minmax(10rem,16rem)_1fr]">
          <label className="space-y-1 text-sm">
            <span className="font-medium">Einheit</span>
            <Input
              aria-label="Bias Einheit"
              value={value.unit ?? ""}
              onChange={(event) => onChange({ ...value, unit: event.target.value })}
            />
          </label>
          <div className="space-y-1">
            <p className="text-sm font-medium">Korrekturmodus</p>
            <ModeButtons
              label="Korrekturmodus"
              modes={CORRECTION_MODES}
              value={value.correctionMode}
              onChange={setCorrectionMode}
            />
          </div>
        </div>
      </section>

      {value.mode === "None" ? (
        <p className="rounded-md border border-border bg-muted/30 p-3 text-sm text-muted-foreground">
          Keine Bias-/Referenzdaten aktiv. Es werden keine Referenzwerte im Frontend abgeleitet.
        </p>
      ) : (
        <ReferencesEditor
          references={references}
          onChange={(nextReferences) => onChange({ ...value, references: nextReferences })}
        />
      )}

      <StructuralNotes data={value} />
    </div>
  );
}

function ModeButtons<T extends string>({
  label,
  modes,
  value,
  onChange,
}: {
  label: string;
  modes: T[];
  value: T;
  onChange: (value: T) => void;
}) {
  return (
    <div className="flex flex-wrap gap-1" role="radiogroup" aria-label={label}>
      {modes.map((mode) => (
        <Button
          key={mode}
          type="button"
          size="sm"
          variant={mode === value ? "default" : "outline"}
          role="radio"
          aria-checked={mode === value}
          onClick={() => onChange(mode)}
        >
          {mode}
        </Button>
      ))}
    </div>
  );
}

function ReferencesEditor({
  references,
  onChange,
}: {
  references: ReferenceMeasurement[];
  onChange: (references: ReferenceMeasurement[]) => void;
}) {
  const columns: DataTableColumn<ReferenceMeasurement>[] = [
    {
      key: "name",
      header: "Referenz",
      get: (row) => row.name ?? "",
      set: (row, raw) => ({ ...row, name: raw }),
      ariaLabel: (index) => `Referenz ${index + 1} Name`,
    },
    {
      key: "observedValues",
      header: "beobachtete Werte",
      get: (row) => formatNumberList(row.observedValues),
      set: (row, raw) => ({ ...row, observedValues: parseNumberList(raw) }),
      ariaLabel: (index) => `Referenz ${index + 1} beobachtete Werte`,
    },
    {
      key: "referenceValue",
      header: "Referenzwert",
      kind: "number",
      get: (row) => row.referenceValue,
      set: (row, raw) => {
        const next = parseNumber(raw);
        return next === null ? row : { ...row, referenceValue: next };
      },
      ariaLabel: (index) => `Referenz ${index + 1} Referenzwert`,
    },
    {
      key: "referenceStandardUncertainty",
      header: "u_ref",
      kind: "number",
      get: (row) => row.referenceStandardUncertainty,
      set: (row, raw) => {
        const next = parseNumber(raw);
        return next === null ? row : { ...row, referenceStandardUncertainty: next };
      },
      ariaLabel: (index) => `Referenz ${index + 1} u_ref`,
    },
    {
      key: "unit",
      header: "Einheit",
      get: (row) => row.unit ?? "",
      set: (row, raw) => ({ ...row, unit: raw }),
      ariaLabel: (index) => `Referenz ${index + 1} Einheit`,
    },
    {
      key: "n",
      header: "n",
      readOnly: true,
      get: (row) => row.observedValues.length,
    },
  ];

  return (
    <DataTableEditor
      title="Referenzmessungen"
      rows={references}
      columns={columns}
      createRow={() => ({
        name: "",
        observedValues: [],
        referenceValue: 0,
        referenceStandardUncertainty: 0,
        unit: "",
      })}
      getRowKey={(_, index) => `reference-${index}`}
      onRowsChange={onChange}
      addLabel="Referenz hinzufuegen"
    />
  );
}

function StructuralNotes({ data }: { data: BiasDataSet }) {
  const notes: string[] = [];
  const references = data.references ?? [];

  if (data.mode === "SingleReference" && references.length > 1) {
    notes.push("SingleReference sollte strukturell genau eine Referenz enthalten.");
  }
  if (data.mode !== "None" && references.length === 0) {
    notes.push("Fuer den gewaehlten Modus sind Referenzmessungen zu erfassen.");
  }
  if (references.some((reference) => (reference.name ?? "").trim() === "")) {
    notes.push("Referenzen ohne Namen sind strukturell unvollstaendig.");
  }
  if (references.some((reference) => reference.observedValues.length === 0)) {
    notes.push("Referenzen ohne beobachtete Werte sind strukturell unvollstaendig.");
  }

  if (notes.length === 0) return null;

  return (
    <div className="rounded-md border border-warning/40 bg-warning/10 p-3 text-xs">
      <p className="font-medium">Strukturelle Hinweise</p>
      <ul className="mt-1 list-disc pl-4">
        {notes.map((note) => (
          <li key={note}>{note}</li>
        ))}
      </ul>
    </div>
  );
}
