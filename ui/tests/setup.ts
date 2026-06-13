import "@testing-library/jest-dom/vitest";
import { afterAll, afterEach, beforeAll } from "vitest";
import { cleanup } from "@testing-library/react";
import { server } from "./mocks/server";

// MSW-Lebenszyklus (gilt fuer DOM- und node-Umgebung).
beforeAll(() => server.listen({ onUnhandledRequest: "error" }));
afterEach(() => {
  server.resetHandlers();
  // cleanup() braucht ein document; in node-Umgebung uebersprungen.
  if (typeof document !== "undefined") cleanup();
});
afterAll(() => server.close());

// Deterministisches Layout in Tests: die Stufe M/L (>=1280 px) gilt als
// aktiv, damit die ResultRail wie zuvor inline rendert. Der Mini-/Overlay-
// Modus wird in eigenen Tests gezielt über diesen Stub umgeschaltet.
if (typeof window !== "undefined") {
  window.matchMedia = (query: string) =>
    ({
      matches: query.includes("min-width: 1280px"),
      media: query,
      onchange: null,
      addEventListener: () => {},
      removeEventListener: () => {},
      addListener: () => {},
      removeListener: () => {},
      dispatchEvent: () => false,
    }) as unknown as MediaQueryList;
}

if (typeof globalThis.ResizeObserver === "undefined") {
  globalThis.ResizeObserver = class {
    observe() {}
    unobserve() {}
    disconnect() {}
  };
}
