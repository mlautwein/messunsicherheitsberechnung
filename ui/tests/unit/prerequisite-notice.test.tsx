import { describe, it, expect, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import {
  PrerequisiteNotice,
  NoProjectNotice,
  NoResultNotice,
} from "@/components/PrerequisiteNotice";
import { useSettingsStore } from "@/stores/settings-store";
import { de } from "@/shared/i18n/messages.de";

describe("PrerequisiteNotice (kontextuelle Leerzustände, docs/17 §3.2/§3.5)", () => {
  beforeEach(() => {
    useSettingsStore.setState({ language: "de" });
  });

  it("zeigt Was/Warum/Nächster Schritt/CTA", () => {
    render(
      <PrerequisiteNotice
        testId="pn"
        title="Was fehlt"
        reason="Warum es fehlt"
        hint="Nächster Schritt"
        action={<button type="button">CTA</button>}
      />,
    );
    const notice = screen.getByTestId("pn");
    expect(notice).toHaveTextContent("Was fehlt");
    expect(notice).toHaveTextContent("Warum es fehlt");
    expect(notice).toHaveTextContent("Nächster Schritt");
    expect(screen.getByRole("button", { name: "CTA" })).toBeInTheDocument();
  });

  it("NoProjectNotice erklärt das Warum und verlinkt zur Projektseite", () => {
    render(
      <MemoryRouter>
        <NoProjectNotice />
      </MemoryRouter>,
    );
    expect(screen.getByText(de.calculation.noProjectTitle)).toBeInTheDocument();
    expect(screen.getByText(de.prerequisite.noProjectReason)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: de.calculation.toProject })).toHaveAttribute(
      "href",
      "/projekt",
    );
  });

  it("NoResultNotice erklärt das Warum und verlinkt zur Berechnung", () => {
    render(
      <MemoryRouter>
        <NoResultNotice />
      </MemoryRouter>,
    );
    expect(screen.getByText(de.prerequisite.noResultTitle)).toBeInTheDocument();
    expect(screen.getByText(de.prerequisite.noResultReason)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: de.prerequisite.toCalculation })).toHaveAttribute(
      "href",
      "/berechnung",
    );
  });
});
