import type { ReactNode } from "react";
import type { UncertaintyProject } from "@/schemas";
import { Input } from "@/components/ui/input";
import { cn } from "@/shared/lib/utils";
import type { ProjectUiMetadata } from "@/stores/project-store";

interface ProjectMetadataFormProps {
  project: UncertaintyProject;
  uiMetadata: ProjectUiMetadata;
  onProjectChange: (patch: Partial<UncertaintyProject>) => void;
  onUiMetadataChange: (patch: Partial<ProjectUiMetadata>) => void;
}

export function ProjectMetadataForm({
  project,
  uiMetadata,
  onProjectChange,
  onUiMetadataChange,
}: ProjectMetadataFormProps) {
  const patchMethod = (patch: Partial<UncertaintyProject["method"]>) =>
    onProjectChange({ method: { ...project.method, ...patch } });

  const patchUnit = (unit: string) =>
    onProjectChange({
      method: {
        ...project.method,
        unit,
        calibrationRange: project.method.calibrationRange
          ? { ...project.method.calibrationRange, unit }
          : project.method.calibrationRange,
        concentrationRanges: (project.method.concentrationRanges ?? []).map((range) => ({
          ...range,
          unit,
        })),
      },
      resultContext: { ...project.resultContext, unit },
      precisionData: { ...project.precisionData, unit },
      biasData: {
        ...project.biasData,
        unit,
        references: (project.biasData.references ?? []).map((reference) => ({ ...reference, unit })),
      },
    });

  return (
    <section className="space-y-4 rounded-md border border-border bg-card p-4">
      <div>
        <h2 className="text-sm font-semibold">Projekt-Stammdaten</h2>
        <p className="text-xs text-muted-foreground">
          Strukturierte Projektdaten fuer die Engine. Fachliche Ergebnisse entstehen erst nach der Berechnung.
        </p>
      </div>

      <div className="grid gap-3 md:grid-cols-2">
        <Field label="Projektname">
          <Input
            aria-label="Projektname"
            value={project.name ?? ""}
            onChange={(event) => onProjectChange({ name: event.target.value })}
          />
        </Field>

        <Field label="Profil-ID">
          <Input
            aria-label="Profil-ID"
            value={project.calculationProfileId}
            onChange={(event) => onProjectChange({ calculationProfileId: event.target.value })}
          />
        </Field>

        <Field label="Analyt">
          <Input
            aria-label="Analyt"
            value={project.method.parameter}
            onChange={(event) => patchMethod({ parameter: event.target.value })}
          />
        </Field>

        <Field label="Matrix">
          <Input
            aria-label="Matrix"
            value={project.method.matrix}
            onChange={(event) => patchMethod({ matrix: event.target.value })}
          />
        </Field>

        <Field label="Einheit">
          <Input
            aria-label="Einheit"
            value={project.method.unit}
            onChange={(event) => patchUnit(event.target.value)}
          />
        </Field>

        <Field label="Verfahren">
          <Input
            aria-label="Verfahren"
            value={project.method.methodName}
            onChange={(event) => patchMethod({ methodName: event.target.value })}
          />
        </Field>

        <Field label="Autor">
          <Input
            aria-label="Autor"
            value={project.analyst ?? ""}
            onChange={(event) => onProjectChange({ analyst: event.target.value })}
          />
        </Field>
      </div>

      <div className="grid gap-3 md:grid-cols-2">
        <TextAreaField
          label="Beschreibung"
          value={uiMetadata.description}
          onChange={(description) => onUiMetadataChange({ description })}
        />
        <TextAreaField
          label="Bemerkungen"
          value={uiMetadata.remarks}
          onChange={(remarks) => onUiMetadataChange({ remarks })}
        />
      </div>
    </section>
  );
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="space-y-1 text-sm">
      <span className="font-medium">{label}</span>
      {children}
    </label>
  );
}

function TextAreaField({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <label className="space-y-1 text-sm">
      <span className="font-medium">{label}</span>
      <textarea
        aria-label={label}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className={cn(
          "min-h-24 w-full resize-y rounded-md border border-input bg-background px-3 py-2 text-sm shadow-sm transition-colors",
          "placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
        )}
      />
    </label>
  );
}
