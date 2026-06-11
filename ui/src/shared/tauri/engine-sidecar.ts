export interface EngineSidecarLaunchConfig {
  enginePort: number;
  formulaProfilePath: string | null;
}

export interface EngineSidecarStatus {
  baseUrl: string;
  port: number;
  formulaDirectory: string;
  sidecarPath: string;
  healthy: boolean;
  restarted: boolean;
}

async function invokeTauri<T>(command: string, args?: Record<string, unknown>): Promise<T> {
  const { invoke } = await import("@tauri-apps/api/core");
  return invoke<T>(command, args);
}

export function ensureEngineSidecar(config: EngineSidecarLaunchConfig): Promise<EngineSidecarStatus> {
  return invokeTauri<EngineSidecarStatus>("ensure_engine_sidecar", { config });
}

export function stopEngineSidecar(): Promise<void> {
  return invokeTauri<void>("stop_engine_sidecar");
}
