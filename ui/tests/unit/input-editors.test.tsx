import { useState } from "react";
import { describe, expect, it } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { PrecisionDataEditor } from "@/components/PrecisionDataEditor";
import { BiasDataEditor } from "@/components/BiasDataEditor";
import type { BiasDataSet, PrecisionDataSet } from "@/schemas";

function PrecisionHarness({ initial }: { initial: PrecisionDataSet }) {
  const [value, setValue] = useState(initial);
  return <PrecisionDataEditor value={value} onChange={setValue} />;
}

function BiasHarness({ initial }: { initial: BiasDataSet }) {
  const [value, setValue] = useState(initial);
  return <BiasDataEditor value={value} onChange={setValue} />;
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

    fireEvent.click(screen.getByRole("button", { name: /Replikat hinzufuegen/ }));
    const third = screen.getByLabelText("Replikat 3");
    fireEvent.change(third, { target: { value: "9,8" } });
    fireEvent.blur(third);

    expect(screen.getByText("n = 3")).toBeInTheDocument();
    expect(screen.queryByText(/Mittelwert/i)).not.toBeInTheDocument();
  });

  it("uebernimmt Excel-Paste fuer Replikate", () => {
    render(<PrecisionHarness initial={{ mode: "Replicates", replicates: [10], unit: "mg/L" }} />);

    const first = screen.getByLabelText("Replikat 1");
    fireEvent.paste(first, {
      clipboardData: { getData: () => "10,1\n10,2\n10,3" },
    });

    expect(screen.getByText("n = 3")).toBeInTheDocument();
  });

  it("bearbeitet gepoolte Gruppen mit n pro Gruppe", () => {
    render(<PrecisionHarness initial={{ mode: "PooledGroups", groups: [], unit: "mg/L" }} />);

    fireEvent.click(screen.getByRole("button", { name: /Gruppe hinzufuegen/ }));
    const name = screen.getByLabelText("Praezisionsgruppe 1");
    const values = screen.getByLabelText("Praezisionsgruppe 1 Werte");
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

    fireEvent.click(screen.getByRole("radio", { name: "CorrectedResult" }));
    fireEvent.click(screen.getByRole("button", { name: /Referenz hinzufuegen/ }));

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
    expect(screen.getByRole("radio", { name: "CorrectedResult" })).toHaveAttribute(
      "aria-checked",
      "true",
    );
    expect(screen.queryByText(/Bias =/i)).not.toBeInTheDocument();
  });
});
