import type {
  BiasCorrectionMode,
  BiasDataMode,
  BiasDataSet,
  ReferenceMeasurement,
} from "@/schemas";
import { DataTableEditor, type DataTableColumn } from "@/components/DataTableEditor";
import { HelpBox } from "@/components/HelpBox";
import { InfoTip } from "@/components/InfoTip";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { parseDecimalInput } from "@/shared/lib/number-format";
import { useT } from "@/shared/i18n";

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
  const t = useT();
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
            <h2 className="inline-flex items-center gap-1.5 text-sm font-semibold">
              {t.editors.bias.title}
              <InfoTip label={t.help.bias.modes[value.mode].title}>
                {t.help.bias.modes[value.mode].body.intro}
              </InfoTip>
            </h2>
            <p className="text-xs text-muted-foreground">{t.editors.bias.count(n)}</p>
          </div>
          <ModeButtons
            label={t.editors.bias.modeLabel}
            modes={MODES}
            value={value.mode}
            onChange={setMode}
          />
        </div>

        <HelpBox
          id={`bias-mode-${value.mode}`}
          title={t.help.bias.modes[value.mode].title}
          body={t.help.bias.modes[value.mode].body}
          defaultCollapsed
          className="bg-background/60"
        />

        <div className="grid gap-3 sm:grid-cols-[minmax(10rem,16rem)_1fr]">
          <label className="space-y-1 text-sm">
            <span className="font-medium">{t.editors.unit}</span>
            <Input
              aria-label={t.editors.bias.unitAria}
              value={value.unit ?? ""}
              onChange={(event) => onChange({ ...value, unit: event.target.value })}
            />
          </label>
          <div className="space-y-1">
            <p className="inline-flex items-center gap-1.5 text-sm font-medium">
              {t.editors.bias.correctionMode}
              <InfoTip label={t.help.bias.correctionMode.title}>
                {t.help.bias.correctionMode.body.intro}
              </InfoTip>
            </p>
            <ModeButtons
              label={t.editors.bias.correctionMode}
              modes={CORRECTION_MODES}
              value={value.correctionMode}
              onChange={setCorrectionMode}
            />
            <HelpBox
              id="bias-correction-mode"
              title={t.help.bias.correctionMode.title}
              body={t.help.bias.correctionMode.body}
              defaultCollapsed
              className="mt-2 bg-background/60"
            />
          </div>
        </div>
      </section>

      {value.mode === "None" ? (
        <p className="rounded-md border border-border bg-muted/30 p-3 text-sm text-muted-foreground">
          {t.editors.bias.noneActive}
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
          {/* Vertrags-Token, bleibt verbatim sichtbar. */}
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
  const t = useT();
  const columns: DataTableColumn<ReferenceMeasurement>[] = [
    {
      key: "name",
      header: t.editors.bias.referenceHeader,
      get: (row) => row.name ?? "",
      set: (row, raw) => ({ ...row, name: raw }),
      ariaLabel: (index) => t.editors.bias.referenceNameAria(index + 1),
    },
    {
      key: "observedValues",
      header: t.editors.bias.observedHeader,
      get: (row) => formatNumberList(row.observedValues),
      set: (row, raw) => ({ ...row, observedValues: parseNumberList(raw) }),
      ariaLabel: (index) => t.editors.bias.observedAria(index + 1),
    },
    {
      key: "referenceValue",
      header: t.editors.bias.referenceValueHeader,
      kind: "number",
      get: (row) => row.referenceValue,
      set: (row, raw) => {
        const next = parseNumber(raw);
        return next === null ? row : { ...row, referenceValue: next };
      },
      ariaLabel: (index) => t.editors.bias.referenceValueAria(index + 1),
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
      ariaLabel: (index) => t.editors.bias.uRefAria(index + 1),
    },
    {
      key: "unit",
      header: t.editors.unit,
      get: (row) => row.unit ?? "",
      set: (row, raw) => ({ ...row, unit: raw }),
      ariaLabel: (index) => t.editors.bias.unitAriaRow(index + 1),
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
      title={t.editors.bias.referencesTitle}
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
      addLabel={t.editors.bias.addReference}
    />
  );
}

function StructuralNotes({ data }: { data: BiasDataSet }) {
  const t = useT();
  const notes: string[] = [];
  const references = data.references ?? [];

  if (data.mode === "SingleReference" && references.length > 1) {
    notes.push(t.editors.bias.noteSingleOne);
  }
  if (data.mode !== "None" && references.length === 0) {
    notes.push(t.editors.bias.noteRequired);
  }
  if (references.some((reference) => (reference.name ?? "").trim() === "")) {
    notes.push(t.editors.bias.noteUnnamed);
  }
  if (references.some((reference) => reference.observedValues.length === 0)) {
    notes.push(t.editors.bias.noteNoObserved);
  }

  if (notes.length === 0) return null;

  return (
    <div className="rounded-md border border-warning/40 bg-warning/10 p-3 text-xs">
      <p className="font-medium">{t.editors.structuralNotesTitle}</p>
      <ul className="mt-1 list-disc pl-4">
        {notes.map((note) => (
          <li key={note}>{note}</li>
        ))}
      </ul>
    </div>
  );
}
