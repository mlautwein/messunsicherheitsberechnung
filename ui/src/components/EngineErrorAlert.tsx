import { TriangleAlert } from "lucide-react";
import { EngineError, describeEngineError } from "@/api";

/**
 * Zeigt einen TRANSPORTfehler (EngineError) nutzerlesbar an.
 * Domain-Warnungen gehoeren NICHT hierher — die laufen ueber das WarningPanel.
 */
export function EngineErrorAlert({ error }: { error: unknown }) {
  if (!error) return null;
  const message =
    error instanceof EngineError
      ? describeEngineError(error)
      : error instanceof Error
        ? error.message
        : "Unbekannter Fehler.";
  const code = error instanceof EngineError ? error.code : undefined;

  return (
    <div
      role="alert"
      className="flex items-start gap-2 rounded-md border border-danger/40 bg-danger/10 px-3 py-2 text-sm text-foreground"
    >
      <TriangleAlert className="mt-0.5 size-4 shrink-0 text-danger" aria-hidden />
      <span>
        {message}
        {code ? <code className="ml-1 text-xs text-muted-foreground">({code})</code> : null}
      </span>
    </div>
  );
}
