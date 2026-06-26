import { describe, expect, it, beforeEach, vi } from "vitest";
import type { ReactNode } from "react";
import { render, screen, fireEvent, waitFor, renderHook } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { describeProfileResponseFixture } from "../fixtures";
import type { DescribeProfileResponse } from "@/schemas";

// describeProfile mocken, um „mit Endpunkt" (resolve) und „ohne Endpunkt"
// (reject = aeltere Engine) gezielt zu steuern. Alle anderen API-Exporte real.
const { describeMock } = vi.hoisted(() => ({ describeMock: vi.fn() }));
vi.mock("@/api", async (orig) => {
  const actual = await orig<typeof import("@/api")>();
  return { ...actual, describeProfile: describeMock };
});

import { useProfileFieldHelp } from "@/shared/hooks/use-profile-field-help";
import { ProfileFieldHint } from "@/components/ProfileFieldHint";
import { ActiveProfileCard } from "@/components/ActiveProfileCard";
import { de } from "@/shared/i18n/messages.de";
import { useProjectStore } from "@/stores/project-store";

const meta = (describeProfileResponseFixture as { result: DescribeProfileResponse }).result;

function wrapper({ children }: { children: ReactNode }) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
}

beforeEach(() => {
  describeMock.mockReset();
  useProjectStore.getState().clear();
});

describe("Profil-Metadaten ergaenzen die UI-Hilfe (mit Endpunkt)", () => {
  it("useProfileFieldHelp liefert Engine-Text fuer bekannte Schluessel, sonst Fallback", async () => {
    describeMock.mockResolvedValue(meta);
    const { result } = renderHook(() => useProfileFieldHelp(), { wrapper });

    await waitFor(() => expect(result.current.hasProfileMetadata).toBe(true));

    expect(result.current.fieldHelp("method.unit", "STATIC")).toBe(meta.fieldDescriptions["method.unit"]);
    expect(result.current.warningHelp("precision.too-few-values", "STATIC")).toBe(
      meta.warningCodeDescriptions["precision.too-few-values"],
    );
    // Unbekannter Schluessel → statischer Fallback.
    expect(result.current.fieldHelp("does.not.exist", "STATIC")).toBe("STATIC");
  });

  it("ProfileFieldHint zeigt den Engine-Hilfetext im Popover", async () => {
    describeMock.mockResolvedValue(meta);
    render(<ProfileFieldHint fieldKey="method.unit" label="Einheit" fallback="STATIC FALLBACK" />, {
      wrapper,
    });

    fireEvent.click(screen.getByRole("button", { name: "Einheit" }));

    // Der Popover bleibt offen; sobald die Metadaten ankommen, ersetzt der
    // Engine-Text den Fallback.
    await waitFor(() =>
      expect(screen.getByRole("tooltip")).toHaveTextContent(meta.fieldDescriptions["method.unit"]),
    );
    expect(screen.queryByText("STATIC FALLBACK")).not.toBeInTheDocument();
  });

  it("ActiveProfileCard zeigt die beschreibenden Profil-Metadaten", async () => {
    describeMock.mockResolvedValue(meta);
    render(<ActiveProfileCard />, { wrapper });

    await waitFor(() => expect(screen.getByText(meta.profileName)).toBeInTheDocument());
    expect(screen.getByText(meta.version)).toBeInTheDocument();
    expect(screen.getByText("Top-down")).toBeInTheDocument();
    expect(screen.getByText(/Einzelwerte/)).toBeInTheDocument();
    expect(screen.getByText(String(meta.formulaMetadata.length))).toBeInTheDocument();
  });
});

describe("Statischer Fallback ohne Endpunkt (aeltere Engine)", () => {
  it("ProfileFieldHint zeigt den statischen Fallback, wenn der Endpunkt fehlt", async () => {
    describeMock.mockRejectedValue(new Error("404 not found"));
    render(<ProfileFieldHint fieldKey="method.unit" label="Einheit" fallback="STATIC FALLBACK" />, {
      wrapper,
    });

    await waitFor(() => expect(describeMock).toHaveBeenCalled());
    fireEvent.click(screen.getByRole("button", { name: "Einheit" }));

    expect(screen.getByRole("tooltip")).toHaveTextContent("STATIC FALLBACK");
  });

  it("ActiveProfileCard weist auf fehlende Metadaten hin und bleibt nutzbar", async () => {
    describeMock.mockRejectedValue(new Error("404 not found"));
    render(<ActiveProfileCard />, { wrapper });

    await waitFor(() =>
      expect(screen.getByText(de.settings.activeProfileUnavailable)).toBeInTheDocument(),
    );
  });

  it("useProfileFieldHelp liefert ausschliesslich Fallbacks ohne Metadaten", async () => {
    describeMock.mockRejectedValue(new Error("404 not found"));
    const { result } = renderHook(() => useProfileFieldHelp(), { wrapper });

    await waitFor(() => expect(describeMock).toHaveBeenCalled());
    expect(result.current.hasProfileMetadata).toBe(false);
    expect(result.current.fieldHelp("method.unit", "STATIC")).toBe("STATIC");
  });
});
