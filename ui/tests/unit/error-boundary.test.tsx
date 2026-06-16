import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { ErrorBoundary } from "@/app/ErrorBoundary";
import { de } from "@/shared/i18n/messages.de";

function Boom(): never {
  throw new Error("boom");
}

/**
 * Globaler Fehlerfänger (docs/22, C1): ein Render-Fehler darf nicht die ganze
 * App leeren, sondern muss einen freundlichen Fallback mit Neu-laden zeigen.
 */
describe("ErrorBoundary", () => {
  it("fängt Render-Fehler und zeigt den Fallback statt Weißbildschirm", () => {
    const spy = vi.spyOn(console, "error").mockImplementation(() => {});
    render(
      <ErrorBoundary>
        <Boom />
      </ErrorBoundary>,
    );
    expect(screen.getByRole("alert")).toBeInTheDocument();
    expect(screen.getByText(de.errorBoundary.title)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: de.errorBoundary.reload })).toBeInTheDocument();
    spy.mockRestore();
  });

  it("rendert Kinder normal, wenn kein Fehler auftritt", () => {
    render(
      <ErrorBoundary>
        <p>alles gut</p>
      </ErrorBoundary>,
    );
    expect(screen.getByText("alles gut")).toBeInTheDocument();
    expect(screen.queryByRole("alert")).toBeNull();
  });
});
