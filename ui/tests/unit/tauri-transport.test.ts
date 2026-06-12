import { beforeEach, describe, expect, it, vi } from "vitest";

describe("Tauri engine transport", () => {
  beforeEach(() => {
    vi.resetModules();
    vi.unmock("@/shared/lib/tauri");
    vi.unmock("@tauri-apps/api/core");
  });

  it("bricht haengende invoke-Aufrufe per Engine-Timeout ab", async () => {
    vi.doMock("@/shared/lib/tauri", () => ({ isTauriRuntime: () => true }));
    vi.doMock("@tauri-apps/api/core", () => ({
      invoke: vi.fn(() => new Promise(() => {})),
    }));

    const { getHealth } = await import("@/api");

    await expect(getHealth({ timeoutMs: 5 })).rejects.toMatchObject({ code: "engine.timeout" });
  });

  it("respektiert externe AbortSignals auch im Tauri-Pfad", async () => {
    vi.doMock("@/shared/lib/tauri", () => ({ isTauriRuntime: () => true }));
    vi.doMock("@tauri-apps/api/core", () => ({
      invoke: vi.fn(() => new Promise(() => {})),
    }));

    const { getHealth } = await import("@/api");
    const controller = new AbortController();
    const request = getHealth({ signal: controller.signal, timeoutMs: 10_000 });

    controller.abort();

    await expect(request).rejects.toMatchObject({ code: "engine.timeout" });
  });

  it("meldet invoke-Fehler als nicht erreichbare Engine", async () => {
    vi.doMock("@/shared/lib/tauri", () => ({ isTauriRuntime: () => true }));
    vi.doMock("@tauri-apps/api/core", () => ({
      invoke: vi.fn(() => Promise.reject(new Error("sidecar down"))),
    }));

    const { getHealth } = await import("@/api");

    await expect(getHealth({ timeoutMs: 100 })).rejects.toMatchObject({
      code: "engine.unreachable",
    });
  });
});
