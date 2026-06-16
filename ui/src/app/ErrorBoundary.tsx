import { Component, type ErrorInfo, type ReactNode } from "react";
import { TriangleAlert } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useT } from "@/shared/i18n";

/**
 * Globaler Fehlerfänger (docs/22, C1): verhindert, dass ein Render-Fehler die
 * ganze App in den Weißbildschirm reißt. Zeigt einen freundlichen Fallback mit
 * Neu-laden-Aktion. Reine UI — keine Fachlogik, keine Engine-Aufrufe.
 */
interface ErrorBoundaryState {
  hasError: boolean;
}

export class ErrorBoundary extends Component<{ children: ReactNode }, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    // Sichtbar in der Konsole/Desktop-Logs; kein Telemetrie-Versand.
    console.error("Unbehandelter UI-Fehler:", error, info.componentStack);
  }

  render(): ReactNode {
    if (this.state.hasError) {
      return <ErrorFallback />;
    }
    return this.props.children;
  }
}

function ErrorFallback() {
  const t = useT();
  return (
    <div
      role="alert"
      className="flex h-full min-h-[60vh] flex-col items-center justify-center gap-4 p-8 text-center"
    >
      <TriangleAlert className="size-10 text-danger" aria-hidden />
      <div className="max-w-md space-y-2">
        <h1 className="text-lg font-semibold">{t.errorBoundary.title}</h1>
        <p className="text-sm text-muted-foreground">{t.errorBoundary.message}</p>
      </div>
      <Button type="button" onClick={() => window.location.reload()}>
        {t.errorBoundary.reload}
      </Button>
    </div>
  );
}
