import { useEffect, type ReactNode } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "@/api";
import { setEngineBaseUrl } from "@/shared/config/env";
import { isTauriRuntime } from "@/shared/lib/tauri";
import { ensureEngineSidecar, stopEngineSidecar } from "@/shared/tauri/engine-sidecar";
import { useSettingsStore } from "@/stores/settings-store";

export function TauriEngineProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const enginePort = useSettingsStore((s) => s.enginePort);
  const formulaProfilePath = useSettingsStore((s) => s.formulaProfilePath);

  useEffect(() => {
    if (!isTauriRuntime()) return;

    let cancelled = false;
    ensureEngineSidecar({ enginePort, formulaProfilePath })
      .then((status) => {
        if (cancelled) return;
        setEngineBaseUrl(status.baseUrl);
        void queryClient.invalidateQueries({ queryKey: queryKeys.health });
        void queryClient.invalidateQueries({ queryKey: queryKeys.version });
      })
      .catch((error) => {
        console.error("Engine-Sidecar konnte nicht gestartet werden.", error);
      });

    return () => {
      cancelled = true;
    };
  }, [enginePort, formulaProfilePath, queryClient]);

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
