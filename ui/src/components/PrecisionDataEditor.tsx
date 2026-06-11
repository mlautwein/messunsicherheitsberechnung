import type {
  PrecisionDataMode,
  PrecisionDataSet,
  PrecisionGroup,
  RangeObservation,
} from "@/schemas";
import { DataTableEditor, type DataTableColumn } from "@/components/DataTableEditor";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { parseDecimalInput } from "@/shared/lib/number-format";
import { cn } from "@/shared/lib/utils";

interface PrecisionDataEditorProps {
  value: PrecisionDataSet;
  onChange: (value: PrecisionDataSet) => void;
}

const MODES: PrecisionDataMode[] = ["Replicates", "PooledGroups", "Ranges"];

function parseNumber(value: string): number | null {
  return parseDecimalInput(value);
}

function parseInteger(value: string): number | null {
  const parsed = parseDecimalInput(value);
  if (parsed === null || !Number.isFinite(parsed)) return null;
  return Math.max(0, Math.trunc(parsed));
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

function normalizeForMode(data: PrecisionDataSet, mode: PrecisionDataMode): PrecisionDataSet {
  const base = {
    mode,
    unit: data.unit ?? "",
    coversWholeAnalyticalProcess: data.coversWholeAnalyticalProcess ?? false,
  };
  if (mode === "Replicates") {
    return { ...base, replicates: data.replicates ?? [] };
  }
  if (mode === "PooledGroups") {
    return { ...base, groups: data.groups ?? [] };
  }
  return { ...base, ranges: data.ranges ?? [] };
}

export function PrecisionDataEditor({ value, onChange }: PrecisionDataEditorProps) {
  const mode = value.mode;
  const n =
    mode === "Replicates"
      ? (value.replicates ?? []).length
      : mode === "PooledGroups"
        ? (value.groups ?? []).reduce((sum, group) => sum + group.values.length, 0)
        : (value.ranges ?? []).reduce((sum, range) => sum + range.replicateCount, 0);

  const setMode = (nextMode: PrecisionDataMode) => onChange(normalizeForMode(value, nextMode));

  return (
    <div className="space-y-4">
      <section className="space-y-3 rounded-md border border-border bg-card p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-semibold">Praezisionsdaten</h2>
            <p className="text-xs text-muted-foreground">n = {n}</p>
          </div>
          <ModeButtons modes={MODES} value={mode} onChange={setMode} />
        </div>

        <div className="grid gap-3 sm:grid-cols-[minmax(10rem,16rem)_1fr]">
          <label className="space-y-1 text-sm">
            <span className="font-medium">Einheit</span>
            <Input
              aria-label="Praezision Einheit"
              value={value.unit ?? ""}
              onChange={(event) => onChange({ ...value, unit: event.target.value })}
            />
          </label>
          <label className="flex items-center gap-2 self-end text-sm">
            <input
              aria-label="Gesamten analytischen Prozess abgedeckt"
              type="checkbox"
              checked={value.coversWholeAnalyticalProcess ?? false}
              onChange={(event) =>
                onChange({ ...value, coversWholeAnalyticalProcess: event.target.checked })
              }
            />
            Gesamten analytischen Prozess abgedeckt
          </label>
        </div>
      </section>

      {mode === "Replicates" ? (
        <ReplicatesEditor
          values={value.replicates ?? []}
          onChange={(replicates) => onChange({ ...normalizeForMode(value, "Replicates"), replicates })}
        />
      ) : null}
      {mode === "PooledGroups" ? (
        <PooledGroupsEditor
          groups={value.groups ?? []}
          onChange={(groups) => onChange({ ...normalizeForMode(value, "PooledGroups"), groups })}
        />
      ) : null}
      {mode === "Ranges" ? (
        <RangesEditor
          ranges={value.ranges ?? []}
          onChange={(ranges) => onChange({ ...normalizeForMode(value, "Ranges"), ranges })}
        />
      ) : null}

      <StructuralNotes data={value} />
    </div>
  );
}

function ModeButtons<T extends string>({
  modes,
  value,
  onChange,
}: {
  modes: T[];
  value: T;
  onChange: (value: T) => void;
}) {
  return (
    <div className="flex flex-wrap gap-1" role="radiogroup" aria-label="Praezisionsmodus">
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

function ReplicatesEditor({
  values,
  onChange,
}: {
  values: number[];
  onChange: (values: number[]) => void;
}) {
  type Row = { value: string };
  const rows = values.map((value) => ({ value: String(value) }));
  const columns: DataTableColumn<Row>[] = [
    {
      key: "value",
      header: "Wert",
      kind: "number",
      get: (row) => row.value,
      set: (_row, raw) => ({ value: raw }),
      ariaLabel: (index) => `Replikat ${index + 1}`,
    },
  ];
  const commitRows = (nextRows: Row[]) =>
    onChange(nextRows.map((row) => parseNumber(row.value)).filter((item): item is number => item !== null));

  return (
    <DataTableEditor
      title="Replikate"
      rows={rows}
      columns={columns}
      createRow={() => ({ value: "0" })}
      getRowKey={(_, index) => `replicate-${index}`}
      onRowsChange={commitRows}
      addLabel="Replikat hinzufuegen"
    />
  );
}

function PooledGroupsEditor({
  groups,
  onChange,
}: {
  groups: PrecisionGroup[];
  onChange: (groups: PrecisionGroup[]) => void;
}) {
  const columns: DataTableColumn<PrecisionGroup>[] = [
    {
      key: "name",
      header: "Gruppe",
      get: (row) => row.name,
      set: (row, raw) => ({ ...row, name: raw }),
      ariaLabel: (index) => `Praezisionsgruppe ${index + 1}`,
    },
    {
      key: "values",
      header: "Werte",
      get: (row) => formatNumberList(row.values),
      set: (row, raw) => ({ ...row, values: parseNumberList(raw) }),
      ariaLabel: (index) => `Praezisionsgruppe ${index + 1} Werte`,
    },
    {
      key: "n",
      header: "n",
      readOnly: true,
      get: (row) => row.values.length,
    },
  ];

  return (
    <DataTableEditor
      title="Gepoolte Gruppen"
      rows={groups}
      columns={columns}
      createRow={() => ({ name: "", values: [] })}
      getRowKey={(_, index) => `group-${index}`}
      onRowsChange={onChange}
      addLabel="Gruppe hinzufuegen"
    />
  );
}

function RangesEditor({
  ranges,
  onChange,
}: {
  ranges: RangeObservation[];
  onChange: (ranges: RangeObservation[]) => void;
}) {
  const columns: DataTableColumn<RangeObservation>[] = [
    {
      key: "name",
      header: "Name",
      get: (row) => row.name ?? "",
      set: (row, raw) => ({ ...row, name: raw }),
      ariaLabel: (index) => `Spannweite ${index + 1} Name`,
    },
    {
      key: "range",
      header: "Spannweite",
      kind: "number",
      get: (row) => row.range,
      set: (row, raw) => {
        const next = parseNumber(raw);
        return next === null ? row : { ...row, range: next };
      },
      ariaLabel: (index) => `Spannweite ${index + 1}`,
    },
    {
      key: "replicateCount",
      header: "n",
      kind: "number",
      get: (row) => row.replicateCount,
      set: (row, raw) => {
        const next = parseInteger(raw);
        return next === null ? row : { ...row, replicateCount: next };
      },
      ariaLabel: (index) => `Spannweite ${index + 1} n`,
    },
  ];

  return (
    <DataTableEditor
      title="Spannweiten"
      rows={ranges}
      columns={columns}
      createRow={() => ({ name: "", range: 0, replicateCount: 2 })}
      getRowKey={(_, index) => `range-${index}`}
      onRowsChange={onChange}
      addLabel="Spannweite hinzufuegen"
    />
  );
}

function StructuralNotes({ data }: { data: PrecisionDataSet }) {
  const notes: string[] = [];
  if (data.mode === "Replicates" && (data.replicates ?? []).length === 0) {
    notes.push("Keine Replikate erfasst.");
  }
  if (data.mode === "PooledGroups" && (data.groups ?? []).some((group) => group.name.trim() === "")) {
    notes.push("Gruppen ohne Namen sind strukturell unvollstaendig.");
  }
  if (data.mode === "Ranges" && (data.ranges ?? []).some((range) => range.replicateCount <= 0)) {
    notes.push("Spannweiten brauchen eine positive Anzahl n.");
  }

  if (notes.length === 0) return null;

  return (
    <div className={cn("rounded-md border border-warning/40 bg-warning/10 p-3 text-xs")}>
      <p className="font-medium">Strukturelle Hinweise</p>
      <ul className="mt-1 list-disc pl-4">
        {notes.map((note) => (
          <li key={note}>{note}</li>
        ))}
      </ul>
    </div>
  );
}
