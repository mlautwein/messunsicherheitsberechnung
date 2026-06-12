import { useEffect, type ReactNode } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "@/api";
import { setEngineBaseUrl } from "@/shared/config/env";
import { isTauriRuntime } from "@/shared/lib/tauri";
import { ensureEngineSidecar, stopEngineSidecar } from "@/shared/tauri/engine-sidecar";
import { useSettingsStore } from "@/stores/settings-store";
import { useEngineSidecarStore } from "@/stores/engine-sidecar-store";
import type { EngineSidecarErrorDetails } from "@/shared/tauri/engine-sidecar";

export function TauriEngineProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const settingsHydrated = useSettingsStore((s) => s.hydrated);
  const enginePort = useSettingsStore((s) => s.enginePort);
  const formulaProfilePath = useSettingsStore((s) => s.formulaProfilePath);
  const retryNonce = useEngineSidecarStore((s) => s.retryNonce);
  const setStarting = useEngineSidecarStore((s) => s.setStarting);
  const setReady = useEngineSidecarStore((s) => s.setReady);
  const setError = useEngineSidecarStore((s) => s.setError);

  useEffect(() => {
    if (!isTauriRuntime()) {
      useEngineSidecarStore.getState().clear();
      return;
    }

    if (!settingsHydrated) return;

    let cancelled = false;
    setStarting();
    ensureEngineSidecar({ enginePort, formulaProfilePath })
      .then((status) => {
        if (cancelled) return;
        setEngineBaseUrl(status.baseUrl);
        setReady(status);
        void queryClient.invalidateQueries({ queryKey: queryKeys.health });
        void queryClient.invalidateQueries({ queryKey: queryKeys.version });
      })
      .catch((error) => {
        if (cancelled) return;
        setError(normalizeSidecarError(error, enginePort, formulaProfilePath));
      });

    return () => {
      cancelled = true;
    };
  }, [
    enginePort,
    formulaProfilePath,
    queryClient,
    retryNonce,
    setError,
    setReady,
    setStarting,
    settingsHydrated,
  ]);

  useEffect(() => {
    if (!isTauriRuntime()) return;

    const handleBeforeUnload = () => {
      void stopEngineSidecar();
    };

    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => window.removeEventListener("beforeunload", handleBeforeUnload);
  }, []);

  return children;
}

function normalizeSidecarError(
  error: unknown,
  requestedPort: number,
  formulaDirectory: string | null,
): EngineSidecarErrorDetails {
  if (isSidecarErrorDetails(error)) {
    return {
      message: error.message,
      kind: error.kind,
      requestedPort: error.requestedPort ?? requestedPort,
      port: error.port ?? null,
      formulaDirectory: error.formulaDirectory ?? formulaDirectory,
      sidecarPath: error.sidecarPath ?? null,
    };
  }

  return {
    message: error instanceof Error ? error.message : String(error),
    requestedPort,
    port: null,
    formulaDirectory,
    sidecarPath: null,
  };
}

function isSidecarErrorDetails(value: unknown): value is EngineSidecarErrorDetails {
  return (
    typeof value === "object" &&
    value !== null &&
    "message" in value &&
    typeof (value as { message?: unknown }).message === "string"
  );
}
