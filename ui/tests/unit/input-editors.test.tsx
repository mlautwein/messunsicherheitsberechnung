import { useState } from "react";
import { describe, expect, it } from "vitest";
import { render, screen, fireEvent, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { AdditionalComponentsEditor } from "@/components/AdditionalComponentsEditor";
import { PrecisionDataEditor } from "@/components/PrecisionDataEditor";
import { BiasDataEditor } from "@/components/BiasDataEditor";
import type { AdditionalComponent, BiasDataSet, PrecisionDataSet } from "@/schemas";

function PrecisionHarness({ initial }: { initial: PrecisionDataSet }) {
  const [value, setValue] = useState(initial);
  return <PrecisionDataEditor value={value} onChange={setValue} />;
}

function BiasHarness({ initial }: { initial: BiasDataSet }) {
  const [value, setValue] = useState(initial);
  return <BiasDataEditor value={value} onChange={setValue} />;
}

function AdditionalComponentsHarness({ initial }: { initial: AdditionalComponent[] }) {
  const [value, setValue] = useState(initial);
  return (
    <>
      <AdditionalComponentsEditor value={value} defaultUnit="mg/L" onChange={setValue} />
      <output aria-label="Zusatzkomponenten JSON">{JSON.stringify(value)}</output>
    </>
  );
}

describe("PrecisionDataEditor", () => {
  it("bearbeitet Replikate und zeigt nur n", () => {
    render(
      <PrecisionHarness
        initial={{
          mode: "Replicates",
          replicates: [10, 10.2],
          unit: "mg/L",
          coversWholeAnalyticalProcess: true,
        }}
      />,
    );

    expect(screen.getByText("n = 2")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /Wiederholmessung hinzufügen/ }));
    const third = screen.getByLabelText("Wiederholmessung 3");
    fireEvent.change(third, { target: { value: "9,8" } });
    fireEvent.blur(third);

    expect(screen.getByText("n = 3")).toBeInTheDocument();
    expect(screen.queryByText(/Mittelwert/i)).not.toBeInTheDocument();
  });

  it("uebernimmt Excel-Paste fuer Replikate", () => {
    render(<PrecisionHarness initial={{ mode: "Replicates", replicates: [10], unit: "mg/L" }} />);

    const first = screen.getByLabelText("Wiederholmessung 1");
    fireEvent.paste(first, {
      clipboardData: { getData: () => "10,1\n10,2\n10,3" },
    });

    expect(screen.getByText("n = 3")).toBeInTheDocument();
  });

  it("bearbeitet gepoolte Gruppen mit n pro Gruppe", () => {
    render(<PrecisionHarness initial={{ mode: "PooledGroups", groups: [], unit: "mg/L" }} />);

    fireEvent.click(screen.getByRole("button", { name: /Gruppe hinzufügen/ }));
    const name = screen.getByLabelText("Präzisionsgruppe 1");
    const values = screen.getByLabelText("Präzisionsgruppe 1 Werte");
    fireEvent.change(name, { target: { value: "Serie 1" } });
    fireEvent.blur(name);
    fireEvent.change(values, { target: { value: "5,0; 5,2; 4,8" } });
    fireEvent.blur(values);

    expect(screen.getByText("n = 3")).toBeInTheDocument();
    expect(screen.getByText("3")).toBeInTheDocument();
  });
});

describe("BiasDataEditor", () => {
  it("bearbeitet Referenzwerte, beobachtete Werte, u_ref und Korrekturmodus", () => {
    render(
      <BiasHarness
        initial={{
          mode: "SingleReference",
          correctionMode: "NoCorrection",
          references: [],
          unit: "mg/L",
        }}
      />,
    );

    fireEvent.click(screen.getByRole("radio", { name: "Korrigiertes Ergebnis" }));
    fireEvent.click(screen.getByRole("button", { name: /Referenz hinzufügen/ }));

    const observed = screen.getByLabelText("Referenz 1 beobachtete Werte");
    const refValue = screen.getByLabelText("Referenz 1 Referenzwert");
    const refUncertainty = screen.getByLabelText("Referenz 1 u_ref");
    fireEvent.change(screen.getByLabelText("Referenz 1 Name"), { target: { value: "CRM" } });
    fireEvent.blur(screen.getByLabelText("Referenz 1 Name"));
    fireEvent.change(observed, { target: { value: "10,2; 10,1; 10,3" } });
    fireEvent.blur(observed);
    fireEvent.change(refValue, { target: { value: "10,0" } });
    fireEvent.blur(refValue);
    fireEvent.change(refUncertainty, { target: { value: "0,05" } });
    fireEvent.blur(refUncertainty);

    expect(screen.getByText("n beobachtete Werte = 3")).toBeInTheDocument();
    expect(screen.getByRole("radio", { name: "Korrigiertes Ergebnis" })).toHaveAttribute(
      "aria-checked",
      "true",
    );
    expect(screen.queryByText(/Bias =/i)).not.toBeInTheDocument();
  });
});

describe("AdditionalComponentsEditor", () => {
  it("unterstuetzt eine leere Komponentenliste", () => {
    render(<AdditionalComponentsHarness initial={[]} />);

    expect(screen.getByText("0 Komponenten")).toBeInTheDocument();
    expect(screen.getByText("Noch keine Zusatzkomponenten.")).toBeInTheDocument();
  });

  it("legt Komponenten mit allen Vertragsfeldern an und bearbeitet sie", () => {
    render(<AdditionalComponentsHarness initial={[]} />);

    fireEvent.click(screen.getByRole("button", { name: /Komponente hinzufügen/ }));
    fireEvent.change(screen.getByLabelText("Zusatzkomponente 1 Name"), {
      target: { value: "Probenvorbereitung" },
    });
    fireEvent.blur(screen.getByLabelText("Zusatzkomponente 1 Name"));
    fireEvent.change(screen.getByLabelText("Zusatzkomponente 1 Standardunsicherheit"), {
      target: { value: "0,03" },
    });
    fireEvent.blur(screen.getByLabelText("Zusatzkomponente 1 Standardunsicherheit"));
    fireEvent.change(screen.getByLabelText("Zusatzkomponente 1 Einheit"), {
      target: { value: "mg/L" },
    });
    fireEvent.blur(screen.getByLabelText("Zusatzkomponente 1 Einheit"));
    fireEvent.change(screen.getByLabelText("Zusatzkomponente 1 Verteilung"), {
      target: { value: "normal" },
    });
    fireEvent.blur(screen.getByLabelText("Zusatzkomponente 1 Verteilung"));
    fireEvent.change(screen.getByLabelText("Zusatzkomponente 1 Quelle"), {
      target: { value: "SOP-42" },
    });
    fireEvent.blur(screen.getByLabelText("Zusatzkomponente 1 Quelle"));

    const state = JSON.parse(screen.getByLabelText("Zusatzkomponenten JSON").textContent ?? "[]");
    expect(state).toEqual([
      {
        name: "Probenvorbereitung",
        standardUncertainty: 0.03,
        unit: "mg/L",
        distribution: "normal",
        source: "SOP-42",
      },
    ]);
    expect(screen.queryByText(/kombinierte/i)).not.toBeInTheDocument();
  });

  it("setzt Fokus nach Hinzufügen per Tastatur in die neue erste Zelle", async () => {
    const user = userEvent.setup();
    render(<AdditionalComponentsHarness initial={[]} />);

    const table = screen.getByRole("table", { name: "Komponenten" });
    expect(within(table).getByRole("columnheader", { name: "Name" })).toBeInTheDocument();
    expect(within(table).getByRole("columnheader", { name: "Standardunsicherheit" })).toBeInTheDocument();

    const add = screen.getByRole("button", { name: /Komponente hinzufügen/ });
    add.focus();
    await user.keyboard("{Enter}");

    expect(screen.getByLabelText("Zusatzkomponente 1 Name")).toHaveFocus();
  });

  it("behaelt additive GUM-Vorphase-Felder beim Bearbeiten", () => {
    render(
      <AdditionalComponentsHarness
        initial={[
          {
            name: "Kalibrierschein",
            standardUncertainty: 0.02,
            unit: "mg/L",
            distribution: "rectangular",
            divisor: 1.7320508075688772,
            degreesOfFreedom: 20,
            source: "SOP-42",
          },
        ]}
      />,
    );

    fireEvent.change(screen.getByLabelText("Zusatzkomponente 1 Quelle"), {
      target: { value: "SOP-43" },
    });
    fireEvent.blur(screen.getByLabelText("Zusatzkomponente 1 Quelle"));

    const state = JSON.parse(screen.getByLabelText("Zusatzkomponenten JSON").textContent ?? "[]");
    expect(state[0]).toMatchObject({
      distribution: "rectangular",
      divisor: 1.7320508075688772,
      degreesOfFreedom: 20,
      source: "SOP-43",
    });
  });

  it("loescht Komponenten und behaelt die Reihenfolge der restlichen Eintraege", () => {
    render(
      <AdditionalComponentsHarness
        initial={[
          { name: "A", standardUncertainty: 0.01, unit: "mg/L", distribution: "", source: "" },
          { name: "B", standardUncertainty: 0.02, unit: "mg/L", distribution: "", source: "" },
        ]}
      />,
    );

    fireEvent.click(screen.getByLabelText("Zeile 1 löschen"));

    const state = JSON.parse(screen.getByLabelText("Zusatzkomponenten JSON").textContent ?? "[]");
    expect(state).toEqual([
      { name: "B", standardUncertainty: 0.02, unit: "mg/L", distribution: "", source: "" },
    ]);
  });

  it("setzt Fokus nach Löschen auf die nächste bearbeitbare Zelle", async () => {
    const user = userEvent.setup();
    render(
      <AdditionalComponentsHarness
        initial={[
          { name: "A", standardUncertainty: 0.01, unit: "mg/L", distribution: "", source: "" },
          { name: "B", standardUncertainty: 0.02, unit: "mg/L", distribution: "", source: "" },
        ]}
      />,
    );

    await user.click(screen.getByLabelText("Zeile 1 löschen"));

    const nextName = screen.getByLabelText("Zusatzkomponente 1 Name");
    expect(nextName).toHaveFocus();
    expect(nextName).toHaveValue("B");
  });
});
