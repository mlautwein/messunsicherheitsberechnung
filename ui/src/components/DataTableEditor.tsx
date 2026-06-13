import {
  memo,
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type ClipboardEvent,
} from "react";
import { Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useT } from "@/shared/i18n";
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

type PendingFocus =
  | { type: "cell"; rowIndex: number; columnKey: string }
  | { type: "delete"; rowIndex: number }
  | { type: "add" };

export function DataTableEditor<Row>({
  title,
  rows,
  columns,
  createRow,
  onRowsChange,
  getRowKey,
  addLabel,
  emptyText,
}: DataTableEditorProps<Row>) {
  const t = useT();
  addLabel ??= t.editors.addRow;
  emptyText ??= t.editors.emptyRows;
  const editableColumns = useMemo(
    () => columns.filter((column) => !column.readOnly && column.set),
    [columns],
  );
  const tableId = useId();
  const hintId = `${tableId}-paste-hint`;
  const rootRef = useRef<HTMLDivElement>(null);
  const addButtonRef = useRef<HTMLButtonElement>(null);
  const [pendingFocus, setPendingFocus] = useState<PendingFocus | null>(null);

  useEffect(() => {
    if (!pendingFocus) return;

    let target: HTMLElement | null = null;
    if (pendingFocus.type === "cell") {
      target = rootRef.current?.querySelector<HTMLElement>(
        `[data-cell-focus-key="${pendingFocus.rowIndex}:${pendingFocus.columnKey}"]`,
      ) ?? null;
    } else if (pendingFocus.type === "delete") {
      target = rootRef.current?.querySelector<HTMLElement>(
        `[data-row-delete-key="${pendingFocus.rowIndex}"]`,
      ) ?? null;
    } else {
      target = addButtonRef.current;
    }

    target?.focus();
    setPendingFocus(null);
  }, [pendingFocus, rows.length]);

  const updateCell = useCallback(
    (rowIndex: number, column: DataTableColumn<Row>, rawValue: string) => {
      if (!column.set) return;
      const next = rows.map((row, index) => (index === rowIndex ? column.set!(row, rawValue) : row));
      onRowsChange(next);
    },
    [onRowsChange, rows],
  );

  const applyPaste = useCallback(
    (startRow: number, startColumn: DataTableColumn<Row>, text: string) => {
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
    },
    [createRow, editableColumns, onRowsChange, rows],
  );

  const handlePaste = useCallback(
    (rowIndex: number, column: DataTableColumn<Row>) =>
      (event: ClipboardEvent<HTMLInputElement>) => {
        const text = event.clipboardData.getData("text");
        if (!text.includes("\n") && !text.includes("\t") && !text.includes(";")) return;
        event.preventDefault();
        applyPaste(rowIndex, column, text);
      },
    [applyPaste],
  );

  const focusRowAfterChange = useCallback(
    (rowIndex: number, nextRows: Row[]) => {
      if (nextRows.length === 0) {
        setPendingFocus({ type: "add" });
        return;
      }

      const nextRowIndex = Math.min(rowIndex, nextRows.length - 1);
      const firstEditable = editableColumns[0];
      setPendingFocus(
        firstEditable
          ? { type: "cell", rowIndex: nextRowIndex, columnKey: firstEditable.key }
          : { type: "delete", rowIndex: nextRowIndex },
      );
    },
    [editableColumns],
  );

  const addRow = useCallback(() => {
    const nextRows = [...rows, createRow()];
    focusRowAfterChange(nextRows.length - 1, nextRows);
    onRowsChange(nextRows);
  }, [createRow, focusRowAfterChange, onRowsChange, rows]);

  const deleteRow = useCallback(
    (rowIndex: number) => {
      const nextRows = rows.filter((_, index) => index !== rowIndex);
      focusRowAfterChange(rowIndex, nextRows);
      onRowsChange(nextRows);
    },
    [focusRowAfterChange, onRowsChange, rows],
  );

  return (
    <div ref={rootRef} className="space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 id={`${tableId}-title`} className="text-sm font-semibold">
          {title}
        </h2>
        <Button ref={addButtonRef} type="button" size="sm" variant="outline" onClick={addRow}>
          <Plus className="size-4" />
          {addLabel}
        </Button>
      </div>

      <div className="overflow-x-auto rounded-md border border-border">
        <table
          className="w-full min-w-[36rem] text-sm"
          aria-labelledby={`${tableId}-title`}
          aria-describedby={hintId}
        >
          <caption className="sr-only">{title}</caption>
          <thead>
            <tr className="border-b border-border bg-muted/40 text-left text-xs text-muted-foreground">
              {columns.map((column) => (
                <th
                  id={`${tableId}-${column.key}-header`}
                  key={column.key}
                  scope="col"
                  className={cn("px-2 py-2 font-medium", column.className)}
                >
                  {column.header}
                </th>
              ))}
              <th scope="col" className="w-12 px-2 py-2 text-right font-medium">
                {t.editors.actionColumn}
              </th>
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
                          <span
                            aria-label={`${column.header} ${rowIndex + 1}: ${String(value)}`}
                            className="inline-flex h-9 items-center text-xs tabular-nums text-muted-foreground"
                          >
                            {String(value)}
                          </span>
                        ) : (
                          <DraftCellInput
                            ariaLabel={column.ariaLabel?.(rowIndex) ?? column.header}
                            focusKey={`${rowIndex}:${column.key}`}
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
                      type="button"
                      data-row-delete-key={rowIndex}
                      aria-label={t.editors.deleteRow(rowIndex + 1)}
                      size="icon"
                      variant="ghost"
                      onClick={() => deleteRow(rowIndex)}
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

      <p id={hintId} className="text-xs text-muted-foreground">
        {t.editors.pasteHint}
      </p>
    </div>
  );
}

const DraftCellInput = memo(function DraftCellInput({
  ariaLabel,
  focusKey,
  inputMode,
  placeholder,
  value,
  onCommit,
  onPaste,
}: {
  ariaLabel: string;
  focusKey: string;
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
      data-cell-focus-key={focusKey}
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
});
