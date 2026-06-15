import { describe, it, expect } from "vitest";
import { getWorkspaceStatus } from "@/features/workspace";

/**
 * Reine Statusableitung (docs/20). Deckt alle Lebenszyklus-Stände ab; keine
 * Berechnung, kein Store, keine Engine.
 */
describe("getWorkspaceStatus", () => {
  it("none, wenn kein Projekt geladen ist", () => {
    expect(getWorkspaceStatus({ hasProject: false, path: null, isDirty: false, isDemo: false })).toBe(
      "none",
    );
  });

  it("demo hat Vorrang vor dem Persistenzstand (synthetische Herkunft)", () => {
    expect(getWorkspaceStatus({ hasProject: true, path: null, isDirty: true, isDemo: true })).toBe(
      "demo",
    );
    expect(getWorkspaceStatus({ hasProject: true, path: "/p.json", isDirty: false, isDemo: true })).toBe(
      "demo",
    );
  });

  it("new, wenn geändert und noch nie gespeichert (kein Pfad)", () => {
    expect(getWorkspaceStatus({ hasProject: true, path: null, isDirty: true, isDemo: false })).toBe(
      "new",
    );
  });

  it("modified, wenn gespeichert und danach erneut geändert (Pfad + dirty)", () => {
    expect(
      getWorkspaceStatus({ hasProject: true, path: "/p.json", isDirty: true, isDemo: false }),
    ).toBe("modified");
  });

  it("saved, wenn sauber mit Pfad", () => {
    expect(
      getWorkspaceStatus({ hasProject: true, path: "/p.json", isDirty: false, isDemo: false }),
    ).toBe("saved");
  });
});
