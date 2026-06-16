import { describe, it, expect, beforeEach, vi } from "vitest";
import { useState, type ReactElement } from "react";
import { render, screen, fireEvent } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { MeasurementModel, MethodKind, MonteCarloSettings, UncertaintyProject } from "@/schemas";
import {
  clampCorrelation,
  createCorrelation,
  createEmptyMeasurementModel,
  createInputQuantity,
  isGumMethod,
  usesMonteCarlo,
  METHOD_KINDS,
} from "@/features/gum";
import { MethodKindSelect } from "@/features/gum/components/MethodKindSelect";
import { MeasurementModelEditor } from "@/features/gum/components/MeasurementModelEditor";
import { de } from "@/shared/i18n/messages.de";

/** Render mit QueryClient — fuer Komponenten, die useMutation nutzen (GUF-Panel). */
function renderWithQuery(ui: ReactElement) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  return render(<QueryClientProvider client={client}>{ui}</QueryClientProvider>);
}

const MC_DEFAULT: MonteCarloSettings = {
  runs: 1_000_000,
  seed: 12345,
  coverageProbability: 0.95,
  intervalType: "Shortest",
  convergenceTolerance: null,
  maxRuns: 10_000_000,
};

// ---------------------------------------------------------------------------
// Helpers (rein, ohne Berechnung)
// ---------------------------------------------------------------------------
describe("measurement-model Helfer", () => {
  it("createEmptyMeasurementModel ist unkorreliert und ohne MC-Settings", () => {
    const model = createEmptyMeasurementModel("mg/L");
    expect(model.outputUnit).toBe("mg/L");
    expect(model.inputQuantities).toEqual([]);
    expect(model.correlations).toEqual([]);
    expect(model.monteCarloSettings).toBeNull();
    expect(model.id).toMatch(/^mm-/);
  });

  it("createInputQuantity setzt neutrale Defaults und optionale Felder auf null", () => {
    const q = createInputQuantity("mg");
    expect(q.unit).toBe("mg");
    expect(q.uncertaintyType).toBe("TypeB");
    expect(q.divisor).toBeNull();
    expect(q.degreesOfFreedom).toBeNull();
    expect(q.sensitivityCoefficient).toBeNull();
    expect(q.id).toMatch(/^x-/);
  });

  it("clampCorrelation begrenzt auf [-1, +1] und faengt NaN ab", () => {
    expect(clampCorrelation(2)).toBe(1);
    expect(clampCorrelation(-3)).toBe(-1);
    expect(clampCorrelation(0.4)).toBe(0.4);
    expect(clampCorrelation(Number.NaN)).toBe(0);
  });

  it("isGumMethod / usesMonteCarlo klassifizieren die Methoden korrekt", () => {
    expect(isGumMethod("TopDown")).toBe(false);
    expect(isGumMethod("GumGuf")).toBe(true);
    expect(isGumMethod("Hybrid")).toBe(true);
    expect(usesMonteCarlo("GumGuf")).toBe(false);
    expect(usesMonteCarlo("GumMonteCarlo")).toBe(true);
    expect(usesMonteCarlo("Hybrid")).toBe(true);
  });

  it("createCorrelation startet mit Koeffizient 0", () => {
    expect(createCorrelation("a", "b")).toEqual({ leftInputId: "a", rightInputId: "b", coefficient: 0 });
  });
});

// ---------------------------------------------------------------------------
// MethodKindSelect
// ---------------------------------------------------------------------------
describe("MethodKindSelect", () => {
  it("bietet alle vier Methoden an und meldet die Auswahl", () => {
    const onChange = vi.fn();
    render(<MethodKindSelect value="TopDown" onChange={onChange} />);
    const select = screen.getByLabelText(de.gum.methodSection.label) as HTMLSelectElement;
    expect(select.querySelectorAll("option")).toHaveLength(METHOD_KINDS.length);
    fireEvent.change(select, { target: { value: "GumMonteCarlo" } });
    expect(onChange).toHaveBeenCalledWith("GumMonteCarlo");
  });
});

// ---------------------------------------------------------------------------
// MeasurementModelEditor (kontrolliert ueber Harness)
// ---------------------------------------------------------------------------
function EditorHarness({ methodKind = "GumGuf" as MethodKind }: { methodKind?: MethodKind }) {
  const [model, setModel] = useState<MeasurementModel>(() => createEmptyMeasurementModel("mg/L"));
  return (
    <MeasurementModelEditor
      model={model}
      methodKind={methodKind}
      distributions={["Normal", "Rectangular", "Triangular"]}
      defaultMonteCarlo={MC_DEFAULT}
      fieldHelp={(_key, fallback) => fallback}
      onChange={setModel}
    />
  );
}

describe("MeasurementModelEditor (passiv)", () => {
  it("erfasst die Messgleichung", () => {
    render(<EditorHarness />);
    const equation = screen.getByLabelText(de.gum.model.equation);
    fireEvent.change(equation, { target: { value: "rho = m / V" } });
    expect((equation as HTMLTextAreaElement).value).toBe("rho = m / V");
  });

  it("fuegt Eingangsgroessen hinzu und entfernt sie wieder", () => {
    render(<EditorHarness />);
    expect(screen.getByText(de.gum.inputs.empty)).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: de.gum.inputs.add }));
    const symbolFields = screen.getAllByLabelText(de.gum.inputs.columns.symbol);
    expect(symbolFields).toHaveLength(1);

    fireEvent.change(symbolFields[0], { target: { value: "m" } });
    expect((symbolFields[0] as HTMLInputElement).value).toBe("m");

    // Entfernen ueber den (symbol-spezifischen) Aria-Label-Button.
    fireEvent.click(screen.getByRole("button", { name: `${de.gum.inputs.remove} m` }));
    expect(screen.getByText(de.gum.inputs.empty)).toBeInTheDocument();
  });

  it("verlangt zwei Eingangsgroessen, bevor Korrelationen erfassbar sind", () => {
    render(<EditorHarness />);
    expect(screen.getByText(de.gum.correlations.needTwo)).toBeInTheDocument();
    const addCorrelation = screen.getByRole("button", { name: de.gum.correlations.add });
    expect(addCorrelation).toBeDisabled();

    fireEvent.click(screen.getByRole("button", { name: de.gum.inputs.add }));
    fireEvent.click(screen.getByRole("button", { name: de.gum.inputs.add }));
    expect(screen.getByRole("button", { name: de.gum.correlations.add })).toBeEnabled();
    expect(screen.getByText(de.gum.correlations.empty)).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: de.gum.correlations.add }));
    expect(screen.getByLabelText(de.gum.correlations.coefficient)).toBeInTheDocument();
  });

  it("zeigt Monte-Carlo-Einstellungen nur fuer MC/Hybrid und erfasst sie auf Wunsch", () => {
    const { rerender } = render(<EditorHarness methodKind="GumGuf" />);
    // GUF: keine MC-Sektion.
    expect(screen.queryByText(de.gum.monteCarlo.title)).not.toBeInTheDocument();

    rerender(<EditorHarness methodKind="GumMonteCarlo" />);
    expect(screen.getByText(de.gum.monteCarlo.title)).toBeInTheDocument();
    // Standardmaessig deaktiviert -> keine Felder.
    expect(screen.queryByLabelText(de.gum.monteCarlo.runs)).not.toBeInTheDocument();

    fireEvent.click(screen.getByLabelText(de.gum.monteCarlo.enable));
    const runs = screen.getByLabelText(de.gum.monteCarlo.runs) as HTMLInputElement;
    expect(runs.value).toBe(String(MC_DEFAULT.runs));
  });
});

// ---------------------------------------------------------------------------
// MethodAndModelSection: passive Integration (Hooks gemockt, kein Netz)
// ---------------------------------------------------------------------------
vi.mock("@/shared/hooks/use-describe-profile", () => ({
  DEFAULT_PROFILE_ID: "iso-11352-2025",
  useDescribeProfile: () => ({ data: undefined }),
}));
vi.mock("@/shared/hooks/use-profile-field-help", () => ({
  useProfileFieldHelp: () => ({
    fieldHelp: (_k: string, fallback: string) => fallback,
    warningHelp: (_k: string, fallback: string) => fallback,
    hasProfileMetadata: false,
  }),
}));

// Nach den Mocks importieren, damit sie greifen.
import { MethodAndModelSection } from "@/features/gum/components/MethodAndModelSection";
import { useProjectStore } from "@/stores/project-store";

function baseProject(methodKind: MethodKind = "TopDown"): UncertaintyProject {
  return {
    name: "P",
    calculationProfileId: "iso-11352-2025",
    methodKind,
    analyst: "",
    method: { methodName: "M", parameter: "p", matrix: "w", unit: "mg/L", uncertaintyMode: "Auto", concentrationRanges: [] },
    precisionData: { mode: "Replicates", replicates: [], coversWholeAnalyticalProcess: true, unit: "mg/L" },
    biasData: { mode: "None", correctionMode: "NoCorrection", references: [], unit: "mg/L" },
    additionalComponents: [],
    resultContext: { measuredValue: 0, unit: "mg/L", decimalPlaces: 4 },
  };
}

describe("MethodAndModelSection (passiv)", () => {
  beforeEach(() => {
    useProjectStore.getState().clear();
  });

  it("zeigt bei TopDown weder Badge, Hinweis noch Messmodell-Editor", () => {
    useProjectStore.getState().setProject(baseProject("TopDown"));
    render(<MethodAndModelSection />);
    expect(screen.queryByText(de.gum.preparedBadge)).not.toBeInTheDocument();
    expect(screen.queryByText(de.gum.calcNotice.title)).not.toBeInTheDocument();
    expect(screen.queryByText(de.gum.model.title)).not.toBeInTheDocument();
  });

  it("bereitet beim Wechsel auf eine passive GUM-Methode (Monte-Carlo) ein Messmodell vor und zeigt den 'noch nicht aktiv'-Hinweis", () => {
    // Monte-Carlo bleibt in Welle 2 passiv: Vorbereitungs-Badge + Hinweis bleiben.
    useProjectStore.getState().setProject(baseProject("TopDown"));
    render(<MethodAndModelSection />);

    fireEvent.change(screen.getByLabelText(de.gum.methodSection.label), {
      target: { value: "GumMonteCarlo" },
    });

    // Datenmodell wurde additiv vorbereitet ...
    const project = useProjectStore.getState().project;
    expect(project?.methodKind).toBe("GumMonteCarlo");
    expect(project?.measurementModel).toBeTruthy();
    expect(useProjectStore.getState().isDirty).toBe(true);

    // ... und die UI macht transparent, dass die Berechnung noch nicht aktiv ist.
    expect(screen.getByText(de.gum.preparedBadge)).toBeInTheDocument();
    expect(screen.getByText(de.gum.calcNotice.title)).toBeInTheDocument();
    expect(screen.getByText(de.gum.model.title)).toBeInTheDocument();
  });

  it("zeigt bei GumGuf KEINEN 'noch nicht aktiv'-Hinweis mehr (GUF ist aktiv)", () => {
    useProjectStore.getState().setProject(baseProject("TopDown"));
    renderWithQuery(<MethodAndModelSection />);

    fireEvent.change(screen.getByLabelText(de.gum.methodSection.label), {
      target: { value: "GumGuf" },
    });

    expect(useProjectStore.getState().project?.methodKind).toBe("GumGuf");
    // GUF ist aktiv: kein Vorbereitungs-Badge, kein "Top-down"-Hinweis,
    // stattdessen das GUF-Auswertungspanel.
    expect(screen.queryByText(de.gum.preparedBadge)).not.toBeInTheDocument();
    expect(screen.queryByText(de.gum.calcNotice.title)).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: de.gum.guf.evaluate })).toBeInTheDocument();
  });
});

// ---------------------------------------------------------------------------
// Projekt-Integration: Persistenz/Dirty/Roundtrip
// ---------------------------------------------------------------------------
describe("Messmodell im Projekt-Store", () => {
  beforeEach(() => {
    useProjectStore.getState().clear();
  });

  it("patchProject speichert das Messmodell und markiert dirty", () => {
    useProjectStore.getState().setProject(baseProject("TopDown"));
    expect(useProjectStore.getState().isDirty).toBe(false);

    const model = createEmptyMeasurementModel("mg/L");
    model.inputQuantities = [{ ...createInputQuantity("mg"), symbol: "m" }];
    useProjectStore.getState().patchProject({ methodKind: "GumGuf", measurementModel: model });

    const project = useProjectStore.getState().project!;
    expect(project.methodKind).toBe("GumGuf");
    expect(project.measurementModel?.inputQuantities[0].symbol).toBe("m");
    expect(useProjectStore.getState().isDirty).toBe(true);
  });

  it("ueberlebt einen JSON-Speichern/Laden-Roundtrip ohne Drift", () => {
    const model = createEmptyMeasurementModel("mg/L");
    model.equation = "rho = m / V";
    model.inputQuantities = [{ ...createInputQuantity("mg"), symbol: "m", estimate: 100.5 }];
    model.correlations = [];
    model.monteCarloSettings = { ...MC_DEFAULT };
    const project = { ...baseProject("GumGuf"), measurementModel: model };

    const roundtripped = JSON.parse(JSON.stringify(project)) as UncertaintyProject;
    expect(roundtripped.measurementModel?.equation).toBe("rho = m / V");
    expect(roundtripped.measurementModel?.inputQuantities[0].estimate).toBe(100.5);
    expect(roundtripped.measurementModel?.monteCarloSettings?.seed).toBe(MC_DEFAULT.seed);
  });

  it("ein TopDown-Projekt ohne Messmodell bleibt unveraendert (kein measurementModel)", () => {
    const project = baseProject("TopDown");
    expect("measurementModel" in project).toBe(false);
    const roundtripped = JSON.parse(JSON.stringify(project)) as UncertaintyProject;
    expect(roundtripped.measurementModel).toBeUndefined();
  });
});
