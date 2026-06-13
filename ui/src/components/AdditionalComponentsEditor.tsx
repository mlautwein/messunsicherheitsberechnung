import type { AdditionalComponent } from "@/schemas";
import { DataTableEditor, type DataTableColumn } from "@/components/DataTableEditor";
import { InfoTip } from "@/components/InfoTip";
import { parseDecimalInput } from "@/shared/lib/number-format";
import { useT } from "@/shared/i18n";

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
  const t = useT();
  const columns: DataTableColumn<AdditionalComponent>[] = [
    {
      key: "name",
      header: t.editors.name,
      get: (row) => row.name,
      set: (row, raw) => ({ ...row, name: raw }),
      ariaLabel: (index) => t.editors.components.nameAria(index + 1),
    },
    {
      key: "standardUncertainty",
      header: t.editors.components.suHeader,
      kind: "number",
      get: (row) => row.standardUncertainty,
      set: (row, raw) => {
        const next = parseNumber(raw);
        return next === null ? row : { ...row, standardUncertainty: next };
      },
      ariaLabel: (index) => t.editors.components.suAria(index + 1),
    },
    {
      key: "unit",
      header: t.editors.unit,
      get: (row) => row.unit ?? "",
      set: (row, raw) => ({ ...row, unit: raw }),
      ariaLabel: (index) => t.editors.components.unitAria(index + 1),
    },
    {
      key: "distribution",
      header: t.editors.components.distributionHeader,
      get: (row) => row.distribution ?? "",
      set: (row, raw) => ({ ...row, distribution: raw }),
      ariaLabel: (index) => t.editors.components.distributionAria(index + 1),
    },
    {
      key: "source",
      header: t.editors.components.sourceHeader,
      get: (row) => row.source ?? "",
      set: (row, raw) => ({ ...row, source: raw }),
      ariaLabel: (index) => t.editors.components.sourceAria(index + 1),
    },
  ];

  return (
    <div className="space-y-3 rounded-md border border-border bg-card p-4">
      <div>
        <h2 className="inline-flex items-center gap-1.5 text-sm font-semibold">
          {t.editors.components.title}
          <InfoTip label={t.help.components.title}>{t.help.components.body.intro}</InfoTip>
        </h2>
        <p className="text-xs text-muted-foreground">{t.editors.components.count(value.length)}</p>
      </div>

      <DataTableEditor
        title={t.editors.components.tableTitle}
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
        addLabel={t.editors.components.addComponent}
        emptyText={t.editors.components.empty}
      />

      <StructuralNotes components={value} />
    </div>
  );
}

function StructuralNotes({ components }: { components: AdditionalComponent[] }) {
  const t = useT();
  const notes: string[] = [];

  if (components.some((component) => component.name.trim() === "")) {
    notes.push(t.editors.components.noteUnnamed);
  }
  if (components.some((component) => !Number.isFinite(component.standardUncertainty))) {
    notes.push(t.editors.components.noteNumeric);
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
