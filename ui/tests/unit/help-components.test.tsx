import { describe, it, expect, beforeEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { InfoTip } from "@/components/InfoTip";
import { HelpBox } from "@/components/HelpBox";
import { WarningPanel } from "@/components/WarningPanel";
import { de } from "@/shared/i18n/messages.de";
import { useUiStore } from "@/stores/ui-store";

describe("InfoTip (Kontexthilfe, docs/17 §3.4)", () => {
  it("öffnet den Popover per Tastatur und schließt mit Escape mit Fokus-Rückgabe", async () => {
    const user = userEvent.setup();
    render(<InfoTip label="Was bedeutet k?">Der Erweiterungsfaktor k skaliert die Unsicherheit.</InfoTip>);

    const trigger = screen.getByRole("button", { name: "Was bedeutet k?" });
    expect(trigger).toHaveAttribute("aria-expanded", "false");

    await user.tab();
    expect(trigger).toHaveFocus();
    await user.keyboard("{Enter}");
    expect(trigger).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByRole("tooltip")).toHaveTextContent("Erweiterungsfaktor");
    // aria-describedby verweist auf den Popover.
    expect(trigger).toHaveAttribute("aria-describedby", screen.getByRole("tooltip").id);

    await user.keyboard("{Escape}");
    expect(screen.queryByRole("tooltip")).not.toBeInTheDocument();
    expect(trigger).toHaveFocus();
  });
});

describe("HelpBox (Was muss ich hier eintragen?)", () => {
  beforeEach(() => {
    useUiStore.setState({ helpBoxCollapsed: {} });
  });

  it("startet eingeklappt und merkt sich das Auf-/Einklappen je Bereich", () => {
    render(<HelpBox id="precision" title="Was muss ich hier eintragen?" body="Replikate erfassen." />);

    // Standard: eingeklappt — nur die kurze Preview steht im Header.
    expect(screen.getByText("Replikate erfassen.")).toBeInTheDocument();
    expect(document.querySelector("#precision-help-content")).not.toBeInTheDocument();

    // Aufklappen zeigt den Text und merkt sich die Entscheidung je Bereich.
    fireEvent.click(screen.getByRole("button", { name: /Was muss ich hier eintragen/ }));
    expect(screen.getByText("Replikate erfassen.")).toBeInTheDocument();
    expect(useUiStore.getState().helpBoxCollapsed.precision).toBe(false);

    // Erneutes Klicken klappt wieder ein.
    fireEvent.click(screen.getByRole("button", { name: /Was muss ich hier eintragen/ }));
    expect(screen.getByText("Replikate erfassen.")).toBeInTheDocument();
    expect(document.querySelector("#precision-help-content")).not.toBeInTheDocument();
    expect(useUiStore.getState().helpBoxCollapsed.precision).toBe(true);
  });

  it("rendert strukturierte Abschnitte und Glossar-Einträge", () => {
    render(
      <HelpBox
        id="calculation"
        title="Berechnung"
        defaultCollapsed={false}
        body={{
          intro: "Die Engine berechnet.",
          sections: [
            {
              title: "Typische Fehler vermeiden",
              items: ["Keine Engine-Warnungen überschreiben."],
            },
          ],
          glossary: {
            title: "Glossar",
            entries: [
              {
                term: "k-Faktor",
                definition: "Erweiterungsfaktor für die berichtete Unsicherheit.",
              },
            ],
          },
        }}
      />,
    );

    expect(screen.getByText("Die Engine berechnet.")).toBeInTheDocument();
    expect(screen.getByText("Typische Fehler vermeiden")).toBeInTheDocument();
    expect(screen.getByText("Keine Engine-Warnungen überschreiben.")).toBeInTheDocument();
    expect(screen.getByText("k-Faktor")).toBeInTheDocument();
  });

  it("startet eingeklappt, wenn der Bereich bereits eingeklappt wurde", () => {
    useUiStore.setState({ helpBoxCollapsed: { bias: true } });
    render(<HelpBox id="bias" title="Hilfe" body="Referenzen erfassen." />);
    expect(screen.getByText("Referenzen erfassen.")).toBeInTheDocument();
    expect(document.querySelector("#bias-help-content")).not.toBeInTheDocument();
  });

  it("rendert strukturierte Abschnitte und Glossar-Einträge", () => {
    render(
      <HelpBox
        id="glossary-test"
        title={de.help.glossary.title}
        body={de.help.glossary.body}
        defaultCollapsed={false}
      />,
    );

    expect(screen.getByText("Standardunsicherheit")).toBeInTheDocument();
    expect(screen.getByText("k-Faktor")).toBeInTheDocument();
    expect(screen.getByText(/Unsicherheitsbeitrag als Standardabweichung/)).toBeInTheDocument();
  });

  it("unterstützt einen eingeklappten Default ohne Nutzerzustand", () => {
    render(
      <HelpBox id="mode-help" title="Wann Replicates?" body="Einzelwerte erfassen." defaultCollapsed />,
    );

    expect(screen.getByText("Einzelwerte erfassen.")).toBeInTheDocument();
    expect(document.querySelector("#mode-help-help-content")).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /Wann Replicates/ }));
    expect(screen.getByText("Einzelwerte erfassen.")).toBeInTheDocument();
  });
});

describe("WarningPanel UI-Empfehlungen", () => {
  it("zeigt Engine-Text unverändert und Empfehlung nur zusätzlich", () => {
    render(
      <WarningPanel
        warnings={[
          {
            code: "precision.too-few-values",
            severity: "Warning",
            message: "ORIGINAL ENGINE WARNING 123",
          },
        ]}
      />,
    );

    expect(screen.getByText("precision.too-few-values")).toBeInTheDocument();
    expect(screen.getByText("ORIGINAL ENGINE WARNING 123")).toBeInTheDocument();
    expect(screen.getByText(/Empfehlung:/)).toBeInTheDocument();
    expect(screen.getByText(/Präzisionsseite öffnen/)).toBeInTheDocument();
  });
});
