import { memo, useCallback, useEffect, useMemo, useRef, type RefObject } from "react";
import { useShallow } from "zustand/react/shallow";
import { PanelRightClose, PanelRightOpen, Sigma } from "lucide-react";
import { MetricCard } from "@/components/MetricCard";
import { EmptyState } from "@/components/EmptyState";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { LazyBudgetChartWithFallback } from "@/components/charts/lazy";
import { buildBudgetEntries, summarizeBudget } from "@/components/charts/budget-data";
import { useCalculationStore } from "@/stores/calculation-store";
import { useSettingsStore } from "@/stores/settings-store";
import { useUiStore, effectiveCollapsed } from "@/stores/ui-store";
import { useIsWideLayout } from "@/shared/hooks/use-media-query";
import { formatNumber } from "@/shared/lib/number-format";
import { useT } from "@/shared/i18n";

/**
 * Rechte Ergebnis-Rail mit drei Zuständen (docs/17 §2.3):
 *  - ausgeklappt (inline, ≥1280 px),
 *  - eingeklappt: Mini-Leiste mit Kernwert + Warnungszähler (nie ganz weg),
 *  - Overlay auf schmalen Fenstern (<1280 px).
 * Zeigt AUSSCHLIESSLICH Engine-Werte; Zahlen werden nur für die Anzeige
 * lokalisiert (volle Stellen — Ausnahme: die Mini-Leiste kürzt die Anzeige,
 * der vollständige Wert bleibt einen Klick entfernt, docs/17 §2.3).
 */
export function ResultRail() {
  const t = useT();
  const { stored, overlayOpen, setRailCollapsed, setOverlayOpen } = useUiStore(
    useShallow((s) => ({
      stored: s.resultRailCollapsed,
      overlayOpen: s.resultRailOverlayOpen,
      setRailCollapsed: s.setResultRailCollapsed,
      setOverlayOpen: s.setResultRailOverlayOpen,
    })),
  );
  const isWide = useIsWideLayout();
  // Stufe S (<1280 px): initial eingeklappt; Nutzerentscheidung übersteuert.
  const collapsed = effectiveCollapsed(stored, isWide);

  const overlayRef = useRef<HTMLDivElement>(null);
  const miniOpenRef = useRef<HTMLButtonElement>(null);
  const overlayReturnFocusRef = useRef<HTMLElement | null>(null);

  const closeOverlay = useCallback(() => {
    const returnTarget = overlayReturnFocusRef.current ?? miniOpenRef.current;
    setOverlayOpen(false);
    window.setTimeout(() => returnTarget?.focus(), 0);
  }, [setOverlayOpen]);

  // Overlay: Esc schließt, Fokus wandert hinein und zurück (A11y, Teil A2).
  useEffect(() => {
    if (!overlayOpen) return;
    overlayReturnFocusRef.current =
      document.activeElement instanceof HTMLElement ? document.activeElement : miniOpenRef.current;
    overlayRef.current?.focus();
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        closeOverlay();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [closeOverlay, overlayOpen]);

  const expandedInline = isWide && !collapsed;
  const showOverlay = !isWide && overlayOpen;
  const openRail = useCallback(() => {
    if (isWide) setRailCollapsed(false);
    else setOverlayOpen(true);
  }, [isWide, setOverlayOpen, setRailCollapsed]);

  if (expandedInline) {
    return (
      <aside
        id="result-rail-panel"
        aria-label={t.shell.resultRailLabel}
        className="flex h-full w-80 shrink-0 flex-col border-l border-border bg-background"
      >
        <div className="flex items-center justify-between px-4 pt-4">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            {t.shell.resultRailTitle}
          </h2>
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setRailCollapsed(true)}
            aria-controls="result-rail-panel"
            aria-expanded
            aria-label={t.shell.resultRailCollapse}
            title={t.shell.resultRailCollapse}
          >
            <PanelRightClose className="size-4" />
          </Button>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto p-4 pt-2">
          <RailContent />
        </div>
      </aside>
    );
  }

  return (
    <>
      <MiniRail
        openRef={miniOpenRef}
        expanded={!isWide && overlayOpen}
        controlsId={isWide ? "result-rail-panel" : "result-rail-overlay"}
        onOpen={openRail}
      />
      {showOverlay ? (
        <div
          id="result-rail-overlay"
          ref={overlayRef}
          role="dialog"
          aria-modal="true"
          aria-label={t.shell.resultRailLabel}
          tabIndex={-1}
          className="fixed inset-y-14 right-14 z-40 flex w-80 flex-col border border-border bg-background shadow-xl outline-none"
        >
          <div className="flex items-center justify-between px-4 pt-3">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              {t.shell.resultRailTitle}
            </h2>
            <Button
              variant="ghost"
              size="icon"
              onClick={closeOverlay}
              aria-label={t.shell.resultRailClose}
              title={t.shell.resultRailClose}
            >
              <PanelRightClose className="size-4" />
            </Button>
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto p-4 pt-2">
            <RailContent />
          </div>
        </div>
      ) : null}
    </>
  );
}

/** Mini-Leiste: erweiterte Unsicherheit (gekürzt), Warnungszähler, Öffnen. */
const MiniRail = memo(function MiniRail({
  onOpen,
  openRef,
  expanded,
  controlsId,
}: {
  onOpen: () => void;
  openRef: RefObject<HTMLButtonElement | null>;
  expanded: boolean;
  controlsId: string;
}) {
  const t = useT();
  const result = useCalculationStore((s) => s.result);
  const locale = useSettingsStore((s) => s.locale);

  const expandedValue = result?.result.expandedUncertainty;
  const unit = result?.result.unit ?? "";
  // Bewusst gekürzte ANZEIGE nur in der Mini-Leiste; der volle Wert steht in
  // der ausgeklappten Rail und im title-Attribut (docs/17 §2.3).
  const compactValue =
    expandedValue != null ? formatNumber(expandedValue, locale, { maximumFractionDigits: 4 }) : null;
  const fullValue =
    expandedValue != null ? formatNumber(expandedValue, locale, { maximumFractionDigits: 20 }) : null;
  const warningCount = result?.warnings.length ?? 0;

  return (
    <aside
      id="result-rail-mini"
      aria-label={t.shell.resultRailLabel}
      className="flex h-full w-14 shrink-0 flex-col items-center gap-3 border-l border-border bg-background py-3"
    >
      <Button
        ref={openRef}
        variant="ghost"
        size="icon"
        onClick={onOpen}
        aria-controls={controlsId}
        aria-expanded={expanded}
        aria-label={t.shell.resultRailExpand}
        title={t.shell.resultRailExpand}
      >
        <PanelRightOpen className="size-4" />
      </Button>
      {warningCount > 0 ? (
        <Badge variant="warning" aria-label={`${warningCount} ${t.shell.warnings}`}>
          {warningCount}
        </Badge>
      ) : null}
      {compactValue ? (
        <span
          className="font-mono text-xs tabular-nums text-muted-foreground [writing-mode:vertical-rl]"
          title={`${t.calculation.expanded}: ${fullValue} ${unit}`}
        >
          {compactValue} {unit}
        </span>
      ) : (
        <Sigma className="size-4 text-muted-foreground" aria-hidden />
      )}
    </aside>
  );
});

/** Gemeinsamer Inhalt für ausgeklappte Rail und Overlay (inkl. Budget, E5). */
function RailContent() {
  const t = useT();
  const result = useCalculationStore((s) => s.result);
  const locale = useSettingsStore((s) => s.locale);

  const show = useCallback(
    (n: number) => formatNumber(n, locale, { maximumFractionDigits: 20 }),
    [locale],
  );
  const budget = useMemo(
    () => (result ? summarizeBudget(result.contributions ?? []) : null),
    [result],
  );
  const budgetEntries = useMemo(
    () => (result ? buildBudgetEntries(result, t, locale) : []),
    [locale, result, t],
  );

  if (!result) {
    return <EmptyState icon={Sigma} title={t.shell.resultRailEmpty} description={t.shell.resultRailHint} />;
  }
  if (!budget) return null;

  const r = result.result;

  return (
    <div className="flex flex-col gap-3">
      <MetricCard
        label={t.calculation.combined}
        value={show(r.combinedStandardUncertainty)}
        unit={r.unit}
      />
      <MetricCard
        label={t.calculation.expanded}
        value={show(r.expandedUncertainty)}
        unit={r.unit}
        hint={t.calculation.coverage(show(r.coverageFactor))}
        tone="info"
      />
      <MetricCard
        label={t.calculation.relative}
        value={r.relativeUncertaintyPercent == null ? t.common.dash : show(r.relativeUncertaintyPercent)}
        unit="%"
      />
      <MetricCard
        label={t.shell.warnings}
        value={String(result.warnings.length)}
        tone={result.warnings.length > 0 ? "warning" : "success"}
      />
      <MetricCard
        label={t.charts.topContribution}
        value={budget.top ? budget.top.label : t.common.dash}
        hint={budget.top ? `${show(budget.top.relativeContributionPercent)} %` : undefined}
        tone={budget.dominant ? "warning" : "default"}
      />
      <MetricCard
        label={t.charts.contributionCount}
        value={String(budget.count)}
        hint={t.charts.budgetSummary}
      />
      {budget.top ? (
        <p className="rounded-md border border-border bg-muted/40 px-3 py-2 text-xs text-muted-foreground">
          <span className="font-medium text-foreground">{t.charts.budgetSummary}:</span>{" "}
          {budget.top.label} · {show(budget.top.relativeContributionPercent)} % · {budget.count}{" "}
          {t.charts.contributionCount}
        </p>
      ) : null}
      <div>
        <h3 className="mb-1 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
          {t.charts.budgetTitle}
        </h3>
        <LazyBudgetChartWithFallback entries={budgetEntries} compact />
      </div>
    </div>
  );
}
