import type { CalculationTraceEntry } from "@/schemas";

export function traceFlowStepId(entry: CalculationTraceEntry, index: number): string {
  const raw = entry.stepId || entry.formulaId || `step-${index + 1}`;
  return `trace-step-${index}-${slugTraceFlowId(raw)}`;
}

export function slugTraceFlowId(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}
