import { Link } from "react-router-dom";
import { EngineError, explainEngineError } from "@/api";
import { ErrorAlert } from "@/components/ErrorAlert";
import { Button } from "@/components/ui/button";
import { tokenLabel, useT } from "@/shared/i18n";

/**
 * Zeigt einen TRANSPORTfehler (EngineError) nutzerlesbar an — mit Erklärung,
 * Handlungsempfehlung und optionalem Aktions-Button (docs/17 §3.5, Teil B6).
 * Domain-Warnungen gehören NICHT hierher — die laufen über das WarningPanel.
 */
export function EngineErrorAlert({ error }: { error: unknown }) {
  const t = useT();
  if (!error) return null;

  const explanation =
    error instanceof EngineError
      ? explainEngineError(error, t)
      : { message: error instanceof Error ? error.message : t.errors.unknown };
  const code = error instanceof EngineError ? error.code : undefined;

  return (
    <ErrorAlert
      title={tokenLabel(t, "Error")}
      message={explanation.message}
      code={code ? `(${code})` : undefined}
      action={
        explanation.actionLabel && explanation.actionRoute ? (
          <Button asChild variant="outline" size="sm">
            <Link to={explanation.actionRoute}>{explanation.actionLabel}</Link>
          </Button>
        ) : null
      }
    >
      {explanation.recommendation}
    </ErrorAlert>
  );
}
