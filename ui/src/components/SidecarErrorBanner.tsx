import { AlertTriangle, RotateCcw } from "lucide-react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { routes } from "@/app/routes";
import { useEngineSidecarStore } from "@/stores/engine-sidecar-store";
import { useT } from "@/shared/i18n";

export function SidecarErrorBanner() {
  const t = useT();
  const state = useEngineSidecarStore((s) => s.state);
  const error = useEngineSidecarStore((s) => s.error);
  const retry = useEngineSidecarStore((s) => s.retry);

  if (state !== "error" || !error) return null;

  const requestedPort = error.requestedPort ?? null;
  const actualPort = error.port ?? null;

  return (
    <section
      role="alert"
      className="border-b border-danger/40 bg-danger/10 px-4 py-3 text-sm text-danger-foreground"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 space-y-1">
          <div className="flex items-center gap-2 font-medium">
            <AlertTriangle className="size-4 shrink-0" aria-hidden />
            {t.sidecar.startFailed}
          </div>
          <p className="text-muted-foreground">{error.message}</p>
          <dl className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
            {requestedPort !== null ? (
              <div>
                <dt className="inline font-medium">{t.sidecar.port}:</dt>{" "}
                <dd className="inline font-mono">
                  {actualPort && actualPort !== requestedPort
                    ? `${requestedPort} -> ${actualPort}`
                    : requestedPort}
                </dd>
              </div>
            ) : null}
            {error.sidecarPath ? (
              <div className="min-w-0">
                <dt className="inline font-medium">{t.sidecar.engine}:</dt>{" "}
                <dd className="inline break-all font-mono">{error.sidecarPath}</dd>
              </div>
            ) : null}
            {error.formulaDirectory ? (
              <div className="min-w-0">
                <dt className="inline font-medium">{t.sidecar.formulas}:</dt>{" "}
                <dd className="inline break-all font-mono">{error.formulaDirectory}</dd>
              </div>
            ) : null}
          </dl>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <Button type="button" size="sm" variant="outline" onClick={retry}>
            <RotateCcw className="mr-1.5 size-3.5" aria-hidden />
            {t.common.retry}
          </Button>
          <Button asChild size="sm" variant="ghost">
            <Link to={routes.einstellungen}>{t.nav.einstellungen}</Link>
          </Button>
        </div>
      </div>
    </section>
  );
}
