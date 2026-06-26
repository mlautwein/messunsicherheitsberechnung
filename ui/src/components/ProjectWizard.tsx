import { type ReactNode, useEffect, useMemo, useRef, useState } from "react";
import { CheckCircle2, ChevronLeft, ChevronRight, X } from "lucide-react";
import { useNavigate } from "react-router-dom";
import type {
  BiasDataMode,
  BiasDataSet,
  PrecisionDataMode,
  PrecisionDataSet,
  UncertaintyProject,
} from "@/schemas";
import { routes } from "@/app/routes";
import { BiasDataEditor } from "@/components/BiasDataEditor";
import { InfoTip } from "@/components/InfoTip";
import { PrecisionDataEditor } from "@/components/PrecisionDataEditor";
import { ProjectMetadataForm } from "@/components/ProjectMetadataForm";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  PROJECT_TEMPLATES,
  createProjectFromTemplate,
  type ProjectTemplateId,
} from "@/features/project/project-templates";
import { useProjectStore } from "@/stores/project-store";
import { getMissingMasterDataFields } from "@/features/project/project-status";
import { tokenLabel, useT } from "@/shared/i18n";
import { cn } from "@/shared/lib/utils";

const STEP_KEYS = ["info", "precisionMode", "biasMode", "data", "summary", "calculation"] as const;

const precisionModes: PrecisionDataMode[] = ["Replicates", "PooledGroups", "Ranges"];
const biasModes: BiasDataMode[] = [
  "None",
  "SingleReference",
  "MultipleReferences",
  "Recovery",
  "ExternalQualityControl",
];

export function ProjectWizard() {
  const t = useT();
  const navigate = useNavigate();
  const project = useProjectStore((s) => s.project);
  const uiMetadata = useProjectStore((s) => s.uiMetadata);
  const createProject = useProjectStore((s) => s.createProject);
  const patchProject = useProjectStore((s) => s.patchProject);
  const patchUiMetadata = useProjectStore((s) => s.patchUiMetadata);

  const [stepIndex, setStepIndex] = useState(0);
  const [selectedTemplateId, setSelectedTemplateId] = useState<ProjectTemplateId>("empty");
  const stepContentRef = useRef<HTMLDivElement>(null);
  const previousStepIndex = useRef(stepIndex);

  useEffect(() => {
    if (!project) {
      const draft = createProjectFromTemplate("empty");
      createProject(draft.project, draft.uiMetadata);
    }
  }, [createProject, project]);

  useEffect(() => {
    if (previousStepIndex.current === stepIndex) return;
    previousStepIndex.current = stepIndex;
    stepContentRef.current?.focus();
  }, [stepIndex]);

  const missingFields = useMemo(
    () => (project ? getMissingMasterDataFields(project) : []),
    [project],
  );
  const canGoNext = stepIndex !== 0 || missingFields.length === 0;

  if (!project) return null;

  const applyTemplate = (templateId: ProjectTemplateId) => {
    const draft = createProjectFromTemplate(templateId);
    createProject(draft.project, draft.uiMetadata);
    setSelectedTemplateId(templateId);
  };

  const setPrecisionMode = (mode: PrecisionDataMode) =>
    patchProject({ precisionData: normalizePrecisionForMode(project.precisionData, mode) });

  const setBiasMode = (mode: BiasDataMode) =>
    patchProject({ biasData: normalizeBiasForMode(project.biasData, mode) });

  const goBack = () => setStepIndex((current) => Math.max(0, current - 1));
  const goNext = () => {
    if (!canGoNext) return;
    setStepIndex((current) => Math.min(STEP_KEYS.length - 1, current + 1));
  };

  return (
    <div className="space-y-5">
      <StepProgress current={stepIndex} />

      <div
        ref={stepContentRef}
        tabIndex={-1}
        aria-live="polite"
        aria-label={`${t.wizard.step(stepIndex + 1)}: ${t.wizard.stepNames[STEP_KEYS[stepIndex]]}`}
        className="space-y-5 outline-none"
      >
        {stepIndex === 0 ? (
          <div className="space-y-4">
          <section className="space-y-3 rounded-md border border-border bg-card p-4">
            <div>
              <h2 className="text-sm font-semibold">{t.wizard.templateTitle}</h2>
              <p className="text-xs text-muted-foreground">{t.wizard.templateHint}</p>
            </div>
            <div className="grid gap-2 md:grid-cols-2">
              {PROJECT_TEMPLATES.map((template) => (
                <TemplateButton
                  key={template.id}
                  template={template}
                  selected={selectedTemplateId === template.id}
                  onClick={() => applyTemplate(template.id)}
                />
              ))}
            </div>
          </section>

          <ProjectMetadataForm
            project={project}
            uiMetadata={uiMetadata}
            onProjectChange={patchProject}
            onUiMetadataChange={patchUiMetadata}
          />

          {missingFields.length > 0 ? (
            <div className="rounded-md border border-warning/40 bg-warning/10 p-3 text-sm">
              <p className="font-medium">{t.wizard.missingFieldsTitle}</p>
              <p className="text-xs text-muted-foreground">
                {missingFields.map((field) => t.fields[field] ?? field).join(", ")}
              </p>
            </div>
          ) : null}
          </div>
        ) : null}

        {stepIndex === 1 ? (
          <ModeStep
            title={t.wizard.precisionModeTitle}
            label={t.wizard.precisionModeLabel}
            modes={precisionModes}
            value={project.precisionData.mode}
            onChange={setPrecisionMode}
            getInfo={(mode) => {
              const help = t.help.precision.modes[mode];
              return {
                label: help.title,
                body: (
                  <ModeHelpSnippet
                    intro={help.body.intro}
                    items={help.body.sections[0]?.items ?? []}
                  />
                ),
              };
            }}
          />
        ) : null}

        {stepIndex === 2 ? (
          <ModeStep
            title={t.wizard.biasModeTitle}
            label={t.wizard.biasModeLabel}
            modes={biasModes}
            value={project.biasData.mode}
            onChange={setBiasMode}
            getInfo={(mode) => {
              const help = t.help.bias.modes[mode];
              return {
                label: help.title,
                body: (
                  <ModeHelpSnippet
                    intro={help.body.intro}
                    items={help.body.sections[0]?.items ?? []}
                  />
                ),
              };
            }}
          />
        ) : null}

        {stepIndex === 3 ? (
          <div className="space-y-5">
            <PrecisionDataEditor
              value={project.precisionData}
              onChange={(precisionData) => patchProject({ precisionData })}
            />
            <BiasDataEditor value={project.biasData} onChange={(biasData) => patchProject({ biasData })} />
          </div>
        ) : null}

        {stepIndex === 4 ? <ProjectSummary project={project} description={uiMetadata.description} /> : null}

        {stepIndex === 5 ? (
          <section className="space-y-3 rounded-md border border-border bg-card p-4">
            <Badge variant="info">{t.wizard.step(6)}</Badge>
            <h2 className="text-sm font-semibold">{t.wizard.finishTitle}</h2>
            <p className="text-sm text-muted-foreground">{t.wizard.finishHint}</p>
            <Button type="button" onClick={() => navigate(routes.berechnung)}>
              {t.wizard.finishAction}
              <ChevronRight className="size-4" />
            </Button>
          </section>
        ) : null}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
        <Button type="button" variant="ghost" onClick={() => navigate(routes.projekt)}>
          <X className="size-4" />
          {t.common.cancel}
        </Button>

        <div className="flex gap-2">
          <Button type="button" variant="outline" onClick={goBack} disabled={stepIndex === 0}>
            <ChevronLeft className="size-4" />
            {t.common.back}
          </Button>
          {stepIndex < STEP_KEYS.length - 1 ? (
            <Button type="button" onClick={goNext} disabled={!canGoNext}>
              {t.common.next}
              <ChevronRight className="size-4" />
            </Button>
          ) : null}
        </div>
      </div>
    </div>
  );
}

function TemplateButton({
  template,
  selected,
  onClick,
}: {
  template: (typeof PROJECT_TEMPLATES)[number];
  selected: boolean;
  onClick: () => void;
}) {
  const t = useT();
  const text = t.wizard.templates[template.id] ?? {
    name: template.name,
    summary: template.summary,
  };

  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={onClick}
      className={cn(
        "rounded-md border p-3 text-left text-sm transition-colors",
        selected
          ? "border-primary bg-secondary text-secondary-foreground"
          : "border-border bg-background hover:bg-accent",
      )}
    >
      <span className="flex items-center justify-between gap-3">
        <span className="font-medium">{text.name}</span>
        {selected ? <CheckCircle2 className="size-4 text-success" aria-hidden /> : null}
      </span>
      <span className="mt-1 block text-xs text-muted-foreground">{text.summary}</span>
    </button>
  );
}

function StepProgress({ current }: { current: number }) {
  const t = useT();
  return (
    <ol className="grid gap-2 md:grid-cols-3 xl:grid-cols-6" aria-label={t.wizard.progressLabel}>
      {STEP_KEYS.map((stepKey, index) => (
        <li
          key={stepKey}
          className={cn(
            "rounded-md border px-3 py-2 text-xs",
            index === current
              ? "border-primary bg-secondary text-secondary-foreground"
              : index < current
                ? "border-success/40 bg-success/10"
                : "border-border bg-card text-muted-foreground",
          )}
          aria-current={index === current ? "step" : undefined}
        >
          <span className="font-medium">{t.wizard.step(index + 1)}</span>
          <span className="mt-0.5 block">{t.wizard.stepNames[stepKey]}</span>
        </li>
      ))}
    </ol>
  );
}

function ModeStep<T extends string>({
  title,
  label,
  modes,
  value,
  onChange,
  getInfo,
}: {
  title: string;
  label: string;
  modes: T[];
  value: T;
  onChange: (value: T) => void;
  getInfo?: (value: T) => { label: string; body: ReactNode };
}) {
  const t = useT();
  return (
    <section className="space-y-3 rounded-md border border-border bg-card p-4">
      <h2 className="text-sm font-semibold">{title}</h2>
      <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3" role="radiogroup" aria-label={label}>
        {modes.map((mode) => {
          const info = getInfo?.(mode);
          return (
            <div key={mode} className="flex items-center gap-2">
              <Button
                type="button"
                variant={mode === value ? "default" : "outline"}
                role="radio"
                aria-checked={mode === value}
                onClick={() => onChange(mode)}
                className="min-h-10 flex-1 justify-start"
              >
                {tokenLabel(t, mode)}
              </Button>
              {info ? (
                <InfoTip label={info.label} className="shrink-0">
                  {info.body}
                </InfoTip>
              ) : null}
            </div>
          );
        })}
      </div>
    </section>
  );
}

function ModeHelpSnippet({ intro, items }: { intro: string; items: string[] }) {
  return (
    <span className="block space-y-2">
      <span className="block">{intro}</span>
      {items.length > 0 ? (
        <span className="block space-y-1">
          {items.map((item) => (
            <span key={item} className="block">
              {item}
            </span>
          ))}
        </span>
      ) : null}
    </span>
  );
}

function ProjectSummary({
  project,
  description,
}: {
  project: UncertaintyProject;
  description: string;
}) {
  const t = useT();
  return (
    <section className="space-y-4 rounded-md border border-border bg-card p-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-sm font-semibold">{t.wizard.summaryTitle}</h2>
        <Badge variant="secondary">{project.calculationProfileId}</Badge>
      </div>
      <dl className="grid gap-3 text-sm md:grid-cols-2">
        <SummaryRow label={t.project.name} value={project.name ?? "—"} />
        <SummaryRow label={t.wizard.summaryDescription} value={description || "—"} />
        <SummaryRow label={t.wizard.summaryMethod} value={project.method.methodName || "—"} />
        <SummaryRow label={t.wizard.summaryAnalyte} value={project.method.parameter || "—"} />
        <SummaryRow label={t.wizard.summaryMatrix} value={project.method.matrix || "—"} />
        <SummaryRow label={t.project.unit} value={project.method.unit || "—"} />
        <SummaryRow
          label={t.wizard.summaryPrecisionMode}
          value={tokenLabel(t, project.precisionData.mode)}
        />
        <SummaryRow
          label={t.wizard.summaryPrecisionCount}
          value={String(countPrecisionValues(project.precisionData))}
        />
        <SummaryRow label={t.wizard.summaryBiasMode} value={tokenLabel(t, project.biasData.mode)} />
        <SummaryRow
          label={t.wizard.summaryReferenceCount}
          value={String(countReferenceValues(project.biasData))}
        />
      </dl>
    </section>
  );
}

function SummaryRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-md border border-border bg-background p-3">
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className="mt-1 break-words font-medium">{value}</dd>
    </div>
  );
}

function normalizePrecisionForMode(
  data: PrecisionDataSet,
  mode: PrecisionDataMode,
): PrecisionDataSet {
  const base = {
    mode,
    unit: data.unit ?? "",
    coversWholeAnalyticalProcess: data.coversWholeAnalyticalProcess ?? false,
  };
  if (mode === "PooledGroups") return { ...base, groups: data.groups ?? [] };
  if (mode === "Ranges") return { ...base, ranges: data.ranges ?? [] };
  return { ...base, replicates: data.replicates ?? [] };
}

function normalizeBiasForMode(data: BiasDataSet, mode: BiasDataMode): BiasDataSet {
  return {
    mode,
    correctionMode: data.correctionMode ?? "NoCorrection",
    references: mode === "None" ? [] : data.references ?? [],
    unit: data.unit ?? "",
  };
}

function countPrecisionValues(data: PrecisionDataSet): number {
  if (data.mode === "PooledGroups") {
    return (data.groups ?? []).reduce((sum, group) => sum + group.values.length, 0);
  }
  if (data.mode === "Ranges") {
    return (data.ranges ?? []).reduce((sum, range) => sum + range.replicateCount, 0);
  }
  return (data.replicates ?? []).length;
}

function countReferenceValues(data: BiasDataSet): number {
  return (data.references ?? []).reduce((sum, reference) => sum + reference.observedValues.length, 0);
}
