import { Plus, Trash2 } from "lucide-react";
import type {
  Correlation,
  InputQuantity,
  MeasurementModel,
  MethodKind,
  MonteCarloSettings,
  UncertaintyType,
} from "@/schemas";
import { Button } from "@/components/ui/button";
import { HelpBox } from "@/components/HelpBox";
import { InfoTip } from "@/components/InfoTip";
import { useT, type Messages } from "@/shared/i18n";
import {
  clampCorrelation,
  createCorrelation,
  createInputQuantity,
  usesMonteCarlo,
} from "../measurement-model";
import { Field, NumberField, OptionalNumberField, SelectField, TextField } from "./gum-fields";

interface MeasurementModelEditorProps {
  model: MeasurementModel;
  methodKind: MethodKind;
  /** Verteilungskatalog (Engine-Metadaten bevorzugt, sonst Fallback). */
  distributions: readonly string[];
  /** MC-Startwerte (Engine-Metadaten bevorzugt, sonst Fallback). */
  defaultMonteCarlo: MonteCarloSettings;
  /** Feldhilfe-Resolver (Engine-Text, sonst statischer Fallback). */
  fieldHelp: (key: string, fallback: string) => string;
  onChange: (model: MeasurementModel) => void;
}

/**
 * Passiver GUM-Messmodell-Editor (Welle 1). Erfasst Gleichung, Ergebnisgröße,
 * Eingangsgrößen, Korrelationen und Monte-Carlo-Einstellungen — OHNE jede
 * Berechnung, ohne Parsen der Gleichung, ohne Methodenumschaltung.
 */
export function MeasurementModelEditor({
  model,
  methodKind,
  distributions,
  defaultMonteCarlo,
  fieldHelp,
  onChange,
}: MeasurementModelEditorProps) {
  const t = useT();
  const patch = (p: Partial<MeasurementModel>) => onChange({ ...model, ...p });

  return (
    <section className="space-y-4 rounded-md border border-border bg-card p-4">
      <div>
        <h3 className="inline-flex items-center gap-1.5 text-sm font-semibold">
          {t.gum.model.title}
          <InfoTip label={t.gum.help.title}>
            {fieldHelp("measurementModel", t.gum.help.body)}
          </InfoTip>
        </h3>
        <p className="text-xs text-muted-foreground">{t.gum.model.hint}</p>
      </div>

      <HelpBox id="gum-model" title={t.gum.help.title} body={t.gum.help.body} />

      <div className="grid gap-3 md:grid-cols-2">
        <TextField
          label={t.gum.model.name}
          value={model.name}
          onChange={(name) => patch({ name })}
        />
        <TextField
          label={t.gum.model.quantitySymbol}
          value={model.quantitySymbol}
          onChange={(quantitySymbol) => patch({ quantitySymbol })}
        />
        <TextField
          label={t.gum.model.quantityName}
          value={model.quantityName}
          onChange={(quantityName) => patch({ quantityName })}
        />
        <TextField
          label={t.gum.model.outputUnit}
          value={model.outputUnit}
          onChange={(outputUnit) => patch({ outputUnit })}
        />
      </div>

      <Field label={t.gum.model.equation}>
        <textarea
          aria-label={t.gum.model.equation}
          value={model.equation}
          placeholder={t.gum.model.equationPlaceholder}
          onChange={(event) => patch({ equation: event.target.value })}
          className="min-h-16 w-full resize-y rounded-md border border-input bg-background px-3 py-2 font-mono text-sm shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        />
        <span className="text-xs text-muted-foreground">{t.gum.model.equationNote}</span>
      </Field>

      <InputQuantitiesEditor
        t={t}
        model={model}
        distributions={distributions}
        onChange={patch}
      />

      <CorrelationsEditor t={t} model={model} onChange={patch} />

      {usesMonteCarlo(methodKind) ? (
        <MonteCarloEditor
          t={t}
          settings={model.monteCarloSettings ?? null}
          defaults={defaultMonteCarlo}
          onChange={(monteCarloSettings) => patch({ monteCarloSettings })}
        />
      ) : null}
    </section>
  );
}

function InputQuantitiesEditor({
  t,
  model,
  distributions,
  onChange,
}: {
  t: Messages;
  model: MeasurementModel;
  distributions: readonly string[];
  onChange: (p: Partial<MeasurementModel>) => void;
}) {
  const typeOptions: ReadonlyArray<{ value: UncertaintyType; label: string }> = [
    { value: "TypeA", label: t.gum.uncertaintyType.TypeA },
    { value: "TypeB", label: t.gum.uncertaintyType.TypeB },
    { value: "Hybrid", label: t.gum.uncertaintyType.Hybrid },
  ];
  const distOptions = distributions.map((d) => ({ value: d, label: d }));

  const update = (id: string, p: Partial<InputQuantity>) =>
    onChange({
      inputQuantities: model.inputQuantities.map((q) => (q.id === id ? { ...q, ...p } : q)),
    });
  const add = () =>
    onChange({ inputQuantities: [...model.inputQuantities, createInputQuantity(model.outputUnit)] });
  const remove = (id: string) =>
    onChange({
      inputQuantities: model.inputQuantities.filter((q) => q.id !== id),
      // Hängende Korrelationen zu entfernten Größen mit aufräumen.
      correlations: model.correlations.filter(
        (c) => c.leftInputId !== id && c.rightInputId !== id,
      ),
    });

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <h4 className="inline-flex items-center gap-1.5 text-sm font-semibold">
          {t.gum.inputs.title}
          <InfoTip label={t.gum.inputs.title}>{t.gum.inputs.hint}</InfoTip>
        </h4>
        <Button type="button" variant="outline" size="sm" onClick={add}>
          <Plus className="size-4" />
          {t.gum.inputs.add}
        </Button>
      </div>

      {model.inputQuantities.length === 0 ? (
        <p className="text-sm text-muted-foreground">{t.gum.inputs.empty}</p>
      ) : (
        <ul className="space-y-3">
          {model.inputQuantities.map((q, index) => (
            <li
              key={q.id}
              className="space-y-3 rounded-md border border-border/70 bg-background p-3"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-muted-foreground">
                  X{index + 1}
                  {q.symbol ? ` · ${q.symbol}` : ""}
                </span>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => remove(q.id)}
                  aria-label={`${t.gum.inputs.remove} ${q.symbol || index + 1}`}
                >
                  <Trash2 className="size-4" />
                </Button>
              </div>
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                <TextField
                  label={t.gum.inputs.columns.symbol}
                  value={q.symbol}
                  onChange={(symbol) => update(q.id, { symbol })}
                />
                <TextField
                  label={t.gum.inputs.columns.name}
                  value={q.name}
                  onChange={(name) => update(q.id, { name })}
                />
                <TextField
                  label={t.gum.inputs.columns.unit}
                  value={q.unit}
                  onChange={(unit) => update(q.id, { unit })}
                />
                <NumberField
                  label={t.gum.inputs.columns.estimate}
                  value={q.estimate}
                  onChange={(estimate) => update(q.id, { estimate })}
                />
                <NumberField
                  label={t.gum.inputs.columns.standardUncertainty}
                  value={q.standardUncertainty}
                  onChange={(standardUncertainty) => update(q.id, { standardUncertainty })}
                />
                <SelectField
                  label={t.gum.inputs.columns.type}
                  value={q.uncertaintyType}
                  options={typeOptions}
                  onChange={(value) => update(q.id, { uncertaintyType: value as UncertaintyType })}
                />
                <SelectField
                  label={t.gum.inputs.columns.distribution}
                  value={q.distribution}
                  options={distOptions}
                  onChange={(distribution) => update(q.id, { distribution })}
                />
                <OptionalNumberField
                  label={`${t.gum.inputs.columns.degreesOfFreedom} (${t.gum.optional})`}
                  value={q.degreesOfFreedom}
                  onChange={(degreesOfFreedom) => update(q.id, { degreesOfFreedom })}
                />
                <OptionalNumberField
                  label={`${t.gum.inputs.columns.sensitivity} (${t.gum.optional})`}
                  value={q.sensitivityCoefficient}
                  onChange={(sensitivityCoefficient) => update(q.id, { sensitivityCoefficient })}
                />
                <TextField
                  label={`${t.gum.inputs.columns.source} (${t.gum.optional})`}
                  value={q.source ?? ""}
                  onChange={(source) => update(q.id, { source })}
                />
                <TextField
                  className="sm:col-span-2 lg:col-span-3"
                  label={`${t.gum.inputs.columns.description} (${t.gum.optional})`}
                  value={q.description ?? ""}
                  onChange={(description) => update(q.id, { description })}
                />
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function CorrelationsEditor({
  t,
  model,
  onChange,
}: {
  t: Messages;
  model: MeasurementModel;
  onChange: (p: Partial<MeasurementModel>) => void;
}) {
  const inputs = model.inputQuantities;
  const canCorrelate = inputs.length >= 2;
  const inputOptions = inputs.map((q, index) => ({
    value: q.id,
    label: q.symbol || `X${index + 1}`,
  }));

  const update = (index: number, p: Partial<Correlation>) =>
    onChange({
      correlations: model.correlations.map((c, i) => (i === index ? { ...c, ...p } : c)),
    });
  const add = () =>
    onChange({
      correlations: [...model.correlations, createCorrelation(inputs[0].id, inputs[1].id)],
    });
  const remove = (index: number) =>
    onChange({ correlations: model.correlations.filter((_, i) => i !== index) });

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <h4 className="inline-flex items-center gap-1.5 text-sm font-semibold">
          {t.gum.correlations.title}
          <InfoTip label={t.gum.correlations.title}>{t.gum.correlations.hint}</InfoTip>
        </h4>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={add}
          disabled={!canCorrelate}
        >
          <Plus className="size-4" />
          {t.gum.correlations.add}
        </Button>
      </div>

      {!canCorrelate ? (
        <p className="text-sm text-muted-foreground">{t.gum.correlations.needTwo}</p>
      ) : model.correlations.length === 0 ? (
        <p className="text-sm text-muted-foreground">{t.gum.correlations.empty}</p>
      ) : (
        <ul className="space-y-3">
          {model.correlations.map((c, index) => (
            <li
              key={index}
              className="grid items-end gap-3 rounded-md border border-border/70 bg-background p-3 sm:grid-cols-[1fr_1fr_1fr_auto]"
            >
              <SelectField
                label={t.gum.correlations.left}
                value={c.leftInputId}
                options={inputOptions}
                onChange={(leftInputId) => update(index, { leftInputId })}
              />
              <SelectField
                label={t.gum.correlations.right}
                value={c.rightInputId}
                options={inputOptions}
                onChange={(rightInputId) => update(index, { rightInputId })}
              />
              <NumberField
                label={t.gum.correlations.coefficient}
                value={c.coefficient}
                onChange={(value) => update(index, { coefficient: clampCorrelation(value) })}
              />
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => remove(index)}
                aria-label={t.gum.correlations.remove}
              >
                <Trash2 className="size-4" />
              </Button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function MonteCarloEditor({
  t,
  settings,
  defaults,
  onChange,
}: {
  t: Messages;
  settings: MonteCarloSettings | null;
  defaults: MonteCarloSettings;
  onChange: (settings: MonteCarloSettings | null) => void;
}) {
  const enabled = settings != null;
  const intervalOptions = [
    { value: "Symmetric", label: t.gum.intervalType.Symmetric },
    { value: "Shortest", label: t.gum.intervalType.Shortest },
  ];
  const patch = (p: Partial<MonteCarloSettings>) =>
    onChange({ ...(settings ?? defaults), ...p });

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <h4 className="inline-flex items-center gap-1.5 text-sm font-semibold">
          {t.gum.monteCarlo.title}
          <InfoTip label={t.gum.monteCarlo.title}>{t.gum.monteCarlo.hint}</InfoTip>
        </h4>
      </div>

      <label className="flex items-center gap-2 text-sm">
        <input
          type="checkbox"
          checked={enabled}
          aria-label={t.gum.monteCarlo.enable}
          onChange={(event) => onChange(event.target.checked ? { ...defaults } : null)}
        />
        <span>{t.gum.monteCarlo.enable}</span>
      </label>

      {enabled && settings ? (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <NumberField
            label={t.gum.monteCarlo.runs}
            value={settings.runs}
            onChange={(runs) => patch({ runs })}
          />
          <NumberField
            label={t.gum.monteCarlo.seed}
            value={settings.seed}
            onChange={(seed) => patch({ seed })}
          />
          <NumberField
            label={t.gum.monteCarlo.coverageProbability}
            value={settings.coverageProbability}
            onChange={(coverageProbability) => patch({ coverageProbability })}
          />
          <SelectField
            label={t.gum.monteCarlo.intervalType}
            value={settings.intervalType}
            options={intervalOptions}
            onChange={(value) => patch({ intervalType: value as MonteCarloSettings["intervalType"] })}
          />
          <OptionalNumberField
            label={`${t.gum.monteCarlo.convergenceTolerance} (${t.gum.optional})`}
            value={settings.convergenceTolerance}
            onChange={(convergenceTolerance) => patch({ convergenceTolerance })}
          />
          <OptionalNumberField
            label={`${t.gum.monteCarlo.maxRuns} (${t.gum.optional})`}
            value={settings.maxRuns}
            onChange={(maxRuns) => patch({ maxRuns })}
          />
        </div>
      ) : null}
    </div>
  );
}
