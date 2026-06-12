import { create } from "zustand";
import type { EngineSidecarErrorDetails, EngineSidecarStatus } from "@/shared/tauri/engine-sidecar";

type EngineSidecarRuntimeState = "idle" | "starting" | "ready" | "error";

interface EngineSidecarStore {
  state: EngineSidecarRuntimeState;
  status: EngineSidecarStatus | null;
  error: EngineSidecarErrorDetails | null;
  retryNonce: number;
  setStarting: () => void;
  setReady: (status: EngineSidecarStatus) => void;
  setError: (error: EngineSidecarErrorDetails) => void;
  retry: () => void;
  clear: () => void;
}

export const useEngineSidecarStore = create<EngineSidecarStore>((set) => ({
  state: "idle",
  status: null,
  error: null,
  retryNonce: 0,
  setStarting: () => set({ state: "starting", error: null }),
  setReady: (status) => set({ state: "ready", status, error: null }),
  setError: (error) => set({ state: "error", error }),
  retry: () => set((state) => ({ retryNonce: state.retryNonce + 1 })),
  clear: () => set({ state: "idle", status: null, error: null }),
}));
