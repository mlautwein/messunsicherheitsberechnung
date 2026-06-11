import { isTauriRuntime } from "@/shared/lib/tauri";

/** Erkennt, ob die UI in Tauri laeuft (vs. reiner Browser-Dev-Modus). */
export function useIsTauri(): boolean {
  return isTauriRuntime();
}
