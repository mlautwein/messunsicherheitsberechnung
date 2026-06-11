import { useEffect, useState, type ClipboardEvent } from "react";
import { Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/shared/lib/utils";

export interface DataTableColumn<Row> {
  key: string;
  header: string;
  kind?: "text" | "number";
  className?: string;
  placeholder?: string;
  readOnly?: boolean;
  get: (row: Row) => string | number;
  set?: (row: Row, value: string) => Row;
  ariaLabel?: (rowIndex: number) => string;
}

interface DataTableEditorProps<Row> {
  title: string;
  rows: Row[];
  columns: DataTableColumn<Row>[];
  createRow: () => Row;
  onRowsChange: (rows: Row[]) => void;
  getRowKey: (row: Row, index: number) => string;
  addLabel?: string;
  emptyText?: string;
}

function splitClipboardRows(text: string, columnCount: number): string[][] {
  return text
    .replace(/\r/g, "")
    .split("\n")
    .filter((line) => line.trim() !== "")
    .map((line) => {
      if (line.includes("\t")) return line.split("\t");
      if (line.includes(";")) return line.split(";");
      if (columnCount > 1 && line.includes(",")) return line.split(",");
      return [line];
    });
}

export function DataTableEditor<Row>({
  title,
  rows,
  columns,
  createRow,
  onRowsChange,
  getRowKey,
  addLabel = "Zeile hinzufuegen",
  emptyText = "Noch keine Zeilen.",
}: DataTableEditorProps<Row>) {
  const editableColumns = columns.filter((column) => !column.readOnly && column.set);

  const updateCell = (rowIndex: number, column: DataTableColumn<Row>, rawValue: string) => {
    if (!column.set) return;
    const next = rows.map((row, index) => (index === rowIndex ? column.set!(row, rawValue) : row));
    onRowsChange(next);
  };

  const applyPaste = (startRow: number, startColumn: DataTableColumn<Row>, text: string) => {
    const startColumnIndex = editableColumns.findIndex((column) => column.key === startColumn.key);
    if (startColumnIndex < 0) return;

    const pastedRows = splitClipboardRows(text, editableColumns.length);
    if (pastedRows.length === 0) return;

    const next = [...rows];
    pastedRows.forEach((pastedRow, offset) => {
      const rowIndex = startRow + offset;
      let row = next[rowIndex] ?? createRow();

      pastedRow.forEach((value, cellOffset) => {
        const column = editableColumns[startColumnIndex + cellOffset];
        if (column?.set) {
          row = column.set(row, value);
        }
      });

      next[rowIndex] = row;
    });

    onRowsChange(next);
  };

  const handlePaste =
    (rowIndex: number, column: DataTableColumn<Row>) => (event: ClipboardEvent<HTMLInputElement>) => {
      const text = event.clipboardData.getData("text");
      if (!text.includes("\n") && !text.includes("\t") && !text.includes(";")) return;
      event.preventDefault();
      applyPaste(rowIndex, column, text);
    };

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-sm font-semibold">{title}</h2>
        <Button size="sm" variant="outline" onClick={() => onRowsChange([...rows, createRow()])}>
          <Plus className="size-4" />
          {addLabel}
        </Button>
      </div>

      <div className="overflow-x-auto rounded-md border border-border">
        <table className="w-full min-w-[36rem] text-sm">
          <thead>
            <tr className="border-b border-border bg-muted/40 text-left text-xs text-muted-foreground">
              {columns.map((column) => (
                <th key={column.key} className={cn("px-2 py-2 font-medium", column.className)}>
                  {column.header}
                </th>
              ))}
              <th className="w-12 px-2 py-2 text-right font-medium">Aktion</th>
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 ? (
              <tr>
                <td className="px-2 py-6 text-sm text-muted-foreground" colSpan={columns.length + 1}>
                  {emptyText}
                </td>
              </tr>
            ) : (
              rows.map((row, rowIndex) => (
                <tr key={getRowKey(row, rowIndex)} className="border-b border-border last:border-0">
                  {columns.map((column) => {
                    const value = column.get(row);
                    return (
                      <td key={column.key} className={cn("px-2 py-1.5 align-top", column.className)}>
                        {column.readOnly ? (
                          <span className="inline-flex h-9 items-center text-xs tabular-nums text-muted-foreground">
                            {String(value)}
                          </span>
                        ) : (
                          <DraftCellInput
                            ariaLabel={column.ariaLabel?.(rowIndex) ?? column.header}
                            inputMode={column.kind === "number" ? "decimal" : undefined}
                            placeholder={column.placeholder}
                            value={String(value)}
                            onCommit={(nextValue) => updateCell(rowIndex, column, nextValue)}
                            onPaste={handlePaste(rowIndex, column)}
                          />
                        )}
                      </td>
                    );
                  })}
                  <td className="px-2 py-1.5 text-right align-top">
                    <Button
                      aria-label={`Zeile ${rowIndex + 1} loeschen`}
                      size="icon"
                      variant="ghost"
                      onClick={() => onRowsChange(rows.filter((_, index) => index !== rowIndex))}
                    >
                      <Trash2 className="size-4" />
                    </Button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <p className="text-xs text-muted-foreground">
        Einfuegen aus Excel/CSV ist moeglich. Die UI speichert nur Eingabewerte und rechnet keine Kennzahlen.
      </p>
    </div>
  );
}

function DraftCellInput({
  ariaLabel,
  inputMode,
  placeholder,
  value,
  onCommit,
  onPaste,
}: {
  ariaLabel: string;
  inputMode?: "decimal";
  placeholder?: string;
  value: string;
  onCommit: (value: string) => void;
  onPaste: (event: ClipboardEvent<HTMLInputElement>) => void;
}) {
  const [draft, setDraft] = useState(value);

  useEffect(() => setDraft(value), [value]);

  return (
    <Input
      aria-label={ariaLabel}
      inputMode={inputMode}
      placeholder={placeholder}
      value={draft}
      onChange={(event) => setDraft(event.target.value)}
      onBlur={() => onCommit(draft)}
      onPaste={onPaste}
      className="h-8 min-w-28"
    />
  );
}
