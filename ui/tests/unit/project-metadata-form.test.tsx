import { useState } from "react";
import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { ProjectMetadataForm } from "@/components/ProjectMetadataForm";
import { calculateRequestFixture } from "../fixtures";
import type { ProjectUiMetadata } from "@/stores/project-store";
import type { UncertaintyProject } from "@/schemas";

const project = (calculateRequestFixture as { project: UncertaintyProject }).project;

function Harness() {
  const [value, setValue] = useState<UncertaintyProject>(structuredClone(project));
  const [uiMetadata, setUiMetadata] = useState<ProjectUiMetadata>({
    description: "",
    remarks: "",
  });

  return (
    <ProjectMetadataForm
      project={value}
      uiMetadata={uiMetadata}
      onProjectChange={(patch) => setValue((current) => ({ ...current, ...patch }))}
      onUiMetadataChange={(patch) => setUiMetadata((current) => ({ ...current, ...patch }))}
    />
  );
}

describe("ProjectMetadataForm", () => {
  it("bearbeitet Projekt-Stammdaten ohne fachliche Berechnung", () => {
    render(<Harness />);

    fireEvent.change(screen.getByLabelText("Projektname"), { target: { value: "Neues Projekt" } });
    fireEvent.change(screen.getByLabelText("Analyt"), { target: { value: "Nitrat" } });
    fireEvent.change(screen.getByLabelText("Matrix"), { target: { value: "Abwasser" } });
    fireEvent.change(screen.getByLabelText("Verfahren"), { target: { value: "Hausmethode A" } });
    fireEvent.change(screen.getByLabelText("Autor"), { target: { value: "ML" } });
    fireEvent.change(screen.getByLabelText("Beschreibung"), { target: { value: "Validierungsprojekt" } });
    fireEvent.change(screen.getByLabelText("Bemerkungen"), { target: { value: "Nur Struktur." } });

    expect(screen.getByLabelText("Projektname")).toHaveValue("Neues Projekt");
    expect(screen.getByLabelText("Analyt")).toHaveValue("Nitrat");
    expect(screen.getByLabelText("Matrix")).toHaveValue("Abwasser");
    expect(screen.getByLabelText("Verfahren")).toHaveValue("Hausmethode A");
    expect(screen.getByLabelText("Autor")).toHaveValue("ML");
    expect(screen.getByLabelText("Beschreibung")).toHaveValue("Validierungsprojekt");
    expect(screen.getByLabelText("Bemerkungen")).toHaveValue("Nur Struktur.");
    expect(screen.queryByText(/Mittelwert|Bias =|Unsicherheit =/i)).not.toBeInTheDocument();
  });

  it("synchronisiert Einheit in vorhandene Eingabebereiche", () => {
    const onProjectChange = vi.fn();

    render(
      <ProjectMetadataForm
        project={project}
        uiMetadata={{ description: "", remarks: "" }}
        onProjectChange={onProjectChange}
        onUiMetadataChange={vi.fn()}
      />,
    );

    fireEvent.change(screen.getByLabelText("Einheit"), { target: { value: "ug/L" } });

    const patch = onProjectChange.mock.lastCall?.[0] as Partial<UncertaintyProject>;
    expect(patch.method?.unit).toBe("ug/L");
    expect(patch.precisionData?.unit).toBe("ug/L");
    expect(patch.biasData?.unit).toBe("ug/L");
    expect(patch.resultContext?.unit).toBe("ug/L");
  });
});
