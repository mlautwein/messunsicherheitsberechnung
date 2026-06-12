import type { AdditionalComponent } from "@/schemas";
import { DataTableEditor, type DataTableColumn } from "@/components/DataTableEditor";
import { parseDecimalInput } from "@/shared/lib/number-format";

interface AdditionalComponentsEditorProps {
  value: AdditionalComponent[];
  defaultUnit?: string;
  onChange: (value: AdditionalComponent[]) => void;
}

function parseNumber(value: string): number | null {
  return parseDecimalInput(value);
}

export function AdditionalComponentsEditor({
  value,
  defaultUnit = "",
  onChange,
}: AdditionalComponentsEditorProps) {
  const columns: DataTableColumn<AdditionalComponent>[] = [
    {
      key: "name",
      header: "Name",
      get: (row) => row.name,
      set: (row, raw) => ({ ...row, name: raw }),
      ariaLabel: (index) => `Zusatzkomponente ${index + 1} Name`,
    },
    {
      key: "standardUncertainty",
      header: "Standardunsicherheit",
      kind: "number",
      get: (row) => row.standardUncertainty,
      set: (row, raw) => {
        const next = parseNumber(raw);
        return next === null ? row : { ...row, standardUncertainty: next };
      },
      ariaLabel: (index) => `Zusatzkomponente ${index + 1} Standardunsicherheit`,
    },
    {
      key: "unit",
      header: "Einheit",
      get: (row) => row.unit ?? "",
      set: (row, raw) => ({ ...row, unit: raw }),
      ariaLabel: (index) => `Zusatzkomponente ${index + 1} Einheit`,
    },
    {
      key: "distribution",
      header: "Verteilung",
      get: (row) => row.distribution ?? "",
      set: (row, raw) => ({ ...row, distribution: raw }),
      ariaLabel: (index) => `Zusatzkomponente ${index + 1} Verteilung`,
    },
    {
      key: "source",
      header: "Quelle",
      get: (row) => row.source ?? "",
      set: (row, raw) => ({ ...row, source: raw }),
      ariaLabel: (index) => `Zusatzkomponente ${index + 1} Quelle`,
    },
  ];

  return (
    <div className="space-y-3 rounded-md border border-border bg-card p-4">
      <div>
        <h2 className="text-sm font-semibold">Zusatzkomponenten</h2>
        <p className="text-xs text-muted-foreground">{value.length} Komponenten</p>
      </div>

      <DataTableEditor
        title="Komponenten"
        rows={value}
        columns={columns}
        createRow={() => ({
          name: "",
          standardUncertainty: 0,
          unit: defaultUnit,
          distribution: "",
          source: "",
        })}
        getRowKey={(_, index) => `additional-component-${index}`}
        onRowsChange={onChange}
        addLabel="Komponente hinzufuegen"
        emptyText="Noch keine Zusatzkomponenten."
      />

      <StructuralNotes components={value} />
    </div>
  );
}

function StructuralNotes({ components }: { components: AdditionalComponent[] }) {
  const notes: string[] = [];

  if (components.some((component) => component.name.trim() === "")) {
    notes.push("Zusatzkomponenten ohne Namen sind strukturell unvollstaendig.");
  }
  if (components.some((component) => !Number.isFinite(component.standardUncertainty))) {
    notes.push("Standardunsicherheiten muessen numerisch sein.");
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
