import { describe, expect, it, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import { EngineStatusBadge } from "@/components/EngineStatusBadge";
import { strings } from "@/shared/i18n/strings";

// Reiner Komponententest: die Datenquelle (Health-Hook) wird gemockt, damit der
// Test nur die Anzeige-Logik prueft (kein Netzwerk im DOM-Env). Der echte
// Transport wird separat in engine-client.test.ts (node-Env, MSW) geprueft.
vi.mock("@/shared/hooks/use-engine-health", () => ({ useEngineHealth: vi.fn() }));
import { useEngineHealth } from "@/shared/hooks/use-engine-health";

const mocked = vi.mocked(useEngineHealth);

function mockState(state: Partial<ReturnType<typeof useEngineHealth>>) {
  mocked.mockReturnValue(state as ReturnType<typeof useEngineHealth>);
}

describe("EngineStatusBadge", () => {
  beforeEach(() => mocked.mockReset());

  it("zeigt 'verbunden' bei health ok", () => {
    mockState({ data: { status: "ok", uptimeMs: 1 }, isLoading: false, isError: false });
    render(<EngineStatusBadge />);
    expect(screen.getByText(strings.shell.engineOnline)).toBeInTheDocument();
  });

  it("zeigt 'nicht erreichbar' bei Fehler", () => {
    mockState({ data: undefined, isLoading: false, isError: true });
    render(<EngineStatusBadge />);
    expect(screen.getByText(strings.shell.engineOffline)).toBeInTheDocument();
  });

  it("zeigt 'wird geprueft' im Ladezustand", () => {
    mockState({ data: undefined, isLoading: true, isError: false });
    render(<EngineStatusBadge />);
    expect(screen.getByText(strings.shell.engineChecking)).toBeInTheDocument();
  });
});
