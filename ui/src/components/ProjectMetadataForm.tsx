import type { ReactNode } from "react";
import type { UncertaintyProject } from "@/schemas";
import { InfoTip } from "@/components/InfoTip";
import { Input } from "@/components/ui/input";
import { useT } from "@/shared/i18n";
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
  const t = useT();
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
        <h2 className="inline-flex items-center gap-1.5 text-sm font-semibold">
          {t.editors.metadata.title}
          <InfoTip label={t.help.projectMetadata.title}>{t.help.projectMetadata.body.intro}</InfoTip>
        </h2>
        <p className="text-xs text-muted-foreground">{t.editors.metadata.hint}</p>
      </div>

      <div className="grid gap-3 md:grid-cols-2">
        <Field label={t.fields.name}>
          <Input
            aria-label={t.fields.name}
            value={project.name ?? ""}
            onChange={(event) => onProjectChange({ name: event.target.value })}
          />
        </Field>

        <Field label={t.fields.profileId}>
          <Input
            aria-label={t.fields.profileId}
            value={project.calculationProfileId}
            onChange={(event) => onProjectChange({ calculationProfileId: event.target.value })}
          />
        </Field>

        <Field label={t.fields.parameter}>
          <Input
            aria-label={t.fields.parameter}
            value={project.method.parameter}
            onChange={(event) => patchMethod({ parameter: event.target.value })}
          />
        </Field>

        <Field label={t.fields.matrix}>
          <Input
            aria-label={t.fields.matrix}
            value={project.method.matrix}
            onChange={(event) => patchMethod({ matrix: event.target.value })}
          />
        </Field>

        <Field label={t.fields.unit}>
          <Input
            aria-label={t.fields.unit}
            value={project.method.unit}
            onChange={(event) => patchUnit(event.target.value)}
          />
        </Field>

        <Field label={t.fields.methodName}>
          <Input
            aria-label={t.fields.methodName}
            value={project.method.methodName}
            onChange={(event) => patchMethod({ methodName: event.target.value })}
          />
        </Field>

        <Field label={t.editors.metadata.author}>
          <Input
            aria-label={t.editors.metadata.author}
            value={project.analyst ?? ""}
            onChange={(event) => onProjectChange({ analyst: event.target.value })}
          />
        </Field>
      </div>

      <div className="grid gap-3 md:grid-cols-2">
        <TextAreaField
          label={t.wizard.summaryDescription}
          value={uiMetadata.description}
          onChange={(description) => onUiMetadataChange({ description })}
        />
        <TextAreaField
          label={t.editors.metadata.remarks}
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
