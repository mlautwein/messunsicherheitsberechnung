import { describe, it, expect, beforeEach } from "vitest";
import { render } from "@testing-library/react";
import { UnsavedChangesGuard } from "@/app/UnsavedChangesGuard";
import { useProjectStore } from "@/stores/project-store";

/**
 * P0 Datenverlust-Stopp (Web-/Browser-Mindestschutz): die beforeunload-Warnung
 * darf nur bei ungespeicherten Aenderungen greifen. Der Tauri-CloseRequested-Pfad
 * benoetigt die Desktop-Runtime und wird hier nicht abgedeckt (siehe Limitierungen).
 */
function fireBeforeUnload(): Event {
  const event = new Event("beforeunload", { cancelable: true });
  // returnValue defensiv als beschreibbar bereitstellen (happy-dom-unabhaengig).
  Object.defineProperty(event, "returnValue", { writable: true, value: "unset" });
  window.dispatchEvent(event);
  return event;
}

describe("UnsavedChangesGuard – beforeunload", () => {
  beforeEach(() => {
    useProjectStore.getState().clear();
  });

  it("warnt nicht, wenn das Projekt sauber ist", () => {
    render(<UnsavedChangesGuard />);
    const event = fireBeforeUnload();
    expect(event.defaultPrevented).toBe(false);
  });

  it("verhindert das Entladen bei ungespeicherten Aenderungen", () => {
    render(<UnsavedChangesGuard />);
    useProjectStore.setState({ isDirty: true });

    const event = fireBeforeUnload();

    expect(event.defaultPrevented).toBe(true);
    expect(event.returnValue).toBe("");
  });

  it("entfernt den Listener beim Unmount (keine Warnung danach)", () => {
    const { unmount } = render(<UnsavedChangesGuard />);
    useProjectStore.setState({ isDirty: true });
    unmount();

    const event = fireBeforeUnload();

    expect(event.defaultPrevented).toBe(false);
  });
});
