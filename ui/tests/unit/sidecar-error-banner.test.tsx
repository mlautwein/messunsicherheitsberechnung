import { describe, expect, it, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { SidecarErrorBanner } from "@/components/SidecarErrorBanner";
import { useEngineSidecarStore } from "@/stores/engine-sidecar-store";

describe("SidecarErrorBanner", () => {
  beforeEach(() => {
    useEngineSidecarStore.getState().clear();
  });

  it("zeigt Sidecar-Startfehler mit Diagnose und Retry", async () => {
    useEngineSidecarStore.getState().setError({
      message: "Engine-Sidecar wurde nicht rechtzeitig bereit.",
      requestedPort: 5217,
      port: 5221,
      sidecarPath: "/tmp/engine-host",
      formulaDirectory: "/tmp/formulas",
    });

    render(
      <MemoryRouter>
        <SidecarErrorBanner />
      </MemoryRouter>,
    );

    expect(screen.getByRole("alert")).toBeInTheDocument();
    expect(screen.getByText("Engine-Sidecar konnte nicht gestartet werden")).toBeInTheDocument();
    expect(screen.getByText("Engine-Sidecar wurde nicht rechtzeitig bereit.")).toBeInTheDocument();
    expect(screen.getByText("5217 -> 5221")).toBeInTheDocument();
    expect(screen.getByText("/tmp/engine-host")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Einstellungen" })).toHaveAttribute("href", "/einstellungen");

    await userEvent.click(screen.getByRole("button", { name: /Erneut versuchen/i }));
    expect(useEngineSidecarStore.getState().retryNonce).toBe(1);
  });
});
