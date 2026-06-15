/**
 * GUM/Monte-Carlo Welle 1 (passiv): Methodenauswahl + Messmodell-Editor.
 *
 * Erfasst und speichert das GUM-Datenmodell, ohne zu rechnen. Die aktive
 * Auswertung bleibt Top-down (siehe docs/11-roadmap-gum-modul.md).
 */
export { MethodAndModelSection } from "./components/MethodAndModelSection";
export { MethodKindSelect } from "./components/MethodKindSelect";
export { MeasurementModelEditor } from "./components/MeasurementModelEditor";
export { GumPreparedBadge } from "./components/GumPreparedBadge";
export { GufEvaluatePanel } from "./components/GufEvaluatePanel";
export { useEvaluateGum } from "./hooks/use-evaluate-gum";
export {
  METHOD_KINDS,
  isGumMethod,
  isGufMethod,
  isPassiveGumMethod,
  usesMonteCarlo,
  createEmptyMeasurementModel,
  createInputQuantity,
  createCorrelation,
  clampCorrelation,
  DISTRIBUTION_FALLBACK,
  MONTE_CARLO_FALLBACK,
} from "./measurement-model";
