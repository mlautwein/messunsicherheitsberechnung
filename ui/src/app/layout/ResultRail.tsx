import {
  memo,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type RefObject,
  type KeyboardEvent as ReactKeyboardEvent,
  type PointerEvent as ReactPointerEvent,
} from "react";
import { useShallow } from "zustand/react/shallow";
import { PanelRightClose, PanelRightOpen, Sigma } from "lucide-react";
import { MetricCard } from "@/components/MetricCard";
import { EmptyState } from "@/components/EmptyState";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { LazyBudgetChartWithFallback } from "@/components/charts/lazy";
import { buildBudgetEntries, summarizeBudget } from "@/components/charts/budget-data";
import { useCalculationStore } from "@/stores/calculation-store";
import { useGumStore } from "@/stores/gum-store";
import { useMonteCarloStore } from "@/stores/mc-store";
import { useSettingsStore } from "@/stores/settings-store";
import type { GumEvaluationResponse, MonteCarloRunResponse } from "@/schemas";
import {
  useUiStore,
  effectiveCollapsed,
  clampResultRailWidth,
  RESULT_RAIL_MIN_WIDTH,
  RESULT_RAIL_MAX_WIDTH,
} from "@/stores/ui-store";
import { useIsWideLayout } from "@/shared/hooks/use-media-query";
import { formatNumber } from "@/shared/lib/number-format";
import { formatMeasurement, formatRounded } from "@/shared/lib/rounding";
import { useRoundingPreferences } from "@/shared/hooks/use-rounding-preferences";
import { useT, type Messages } from "@/shared/i18n";

/** Schrittweite der Tastatur-Breitenänderung des Resize-Handles (px). */
const RAIL_RESIZE_STEP = 16;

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
  const { stored, overlayOpen, railWidth, setRailCollapsed, setOverlayOpen, setRailWidth } =
    useUiStore(
      useShallow((s) => ({
        stored: s.resultRailCollapsed,
        overlayOpen: s.resultRailOverlayOpen,
        railWidth: s.resultRailWidth,
        setRailCollapsed: s.setResultRailCollapsed,
        setOverlayOpen: s.setResultRailOverlayOpen,
        setRailWidth: s.setResultRailWidth,
      })),
    );
  const isWide = useIsWideLayout();
  // Stufe S (<1280 px): initial eingeklappt; Nutzerentscheidung übersteuert.
  const collapsed = effectiveCollapsed(stored, isWide);

  // Live-Breite während des Ziehens; commit (Persistenz) erst beim Loslassen.
  const [dragWidth, setDragWidth] = useState<number | null>(null);
  const width = clampResultRailWidth(dragWidth ?? railWidth);
  const commitWidth = useCallback(
    (next: number) => {
      setRailWidth(next);
      setDragWidth(null);
    },
    [setRailWidth],
  );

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
        style={{ width }}
        className="relative flex h-full shrink-0 flex-col border-l border-border bg-background"
      >
        <RailResizeHandle
          width={width}
          label={t.shell.resultRailResize}
          onPreview={setDragWidth}
          onCommit={commitWidth}
        />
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

/**
 * Drag-/Tastatur-Griff an der linken Innenkante der Rail (docs/17 §2.3).
 * Reiner Layout-Helfer — verändert nur die Anzeigebreite, keine Daten.
 *
 * Richtung: die Rail ist rechts angedockt, der Griff sitzt an ihrer linken
 * Kante. Nach links ziehen (kleineres clientX) verbreitert die Rail; ArrowLeft
 * verbreitert, ArrowRight verschmälert, Home/End springen auf Min/Max.
 * `aria-valuenow` ist die aktuelle Breite in px.
 */
function RailResizeHandle({
  width,
  label,
  onPreview,
  onCommit,
}: {
  width: number;
  label: string;
  onPreview: (width: number) => void;
  onCommit: (width: number) => void;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const drag = useRef<{ startX: number; startWidth: number } | null>(null);

  // jsdom kennt Pointer-Capture nicht — defensiv kapseln, damit Tests laufen.
  const capture = (pointerId: number) => {
    try {
      ref.current?.setPointerCapture(pointerId);
    } catch {
      /* Pointer-Capture nicht verfügbar (Testumgebung) */
    }
  };
  const release = (pointerId: number) => {
    try {
      if (ref.current?.hasPointerCapture(pointerId)) ref.current.releasePointerCapture(pointerId);
    } catch {
      /* siehe capture() */
    }
  };

  const onPointerDown = useCallback(
    (event: ReactPointerEvent<HTMLDivElement>) => {
      if (event.button !== 0) return; // nur primäre Taste
      event.preventDefault();
      capture(event.pointerId);
      drag.current = { startX: event.clientX, startWidth: width };
      onPreview(width);
    },
    [onPreview, width],
  );

  const onPointerMove = useCallback(
    (event: ReactPointerEvent<HTMLDivElement>) => {
      if (!drag.current) return;
      const next = clampResultRailWidth(
        drag.current.startWidth + (drag.current.startX - event.clientX),
      );
      onPreview(next);
    },
    [onPreview],
  );

  const endDrag = useCallback(
    (event: ReactPointerEvent<HTMLDivElement>) => {
      if (!drag.current) return;
      const next = clampResultRailWidth(
        drag.current.startWidth + (drag.current.startX - event.clientX),
      );
      drag.current = null;
      release(event.pointerId);
      onCommit(next);
    },
    [onCommit],
  );

  const onKeyDown = useCallback(
    (event: ReactKeyboardEvent<HTMLDivElement>) => {
      let next: number | null = null;
      switch (event.key) {
        case "ArrowLeft":
          next = width + RAIL_RESIZE_STEP;
          break;
        case "ArrowRight":
          next = width - RAIL_RESIZE_STEP;
          break;
        case "Home":
          next = RESULT_RAIL_MIN_WIDTH;
          break;
        case "End":
          next = RESULT_RAIL_MAX_WIDTH;
          break;
        default:
          return;
      }
      event.preventDefault();
      onCommit(clampResultRailWidth(next));
    },
    [onCommit, width],
  );

  return (
    <div
      ref={ref}
      role="separator"
      aria-orientation="vertical"
      aria-label={label}
      aria-valuemin={RESULT_RAIL_MIN_WIDTH}
      aria-valuemax={RESULT_RAIL_MAX_WIDTH}
      aria-valuenow={width}
      tabIndex={0}
      data-testid="result-rail-resize"
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={endDrag}
      onPointerCancel={endDrag}
      onKeyDown={onKeyDown}
      className="absolute left-0 top-0 z-10 h-full w-2 -translate-x-1/2 cursor-col-resize touch-none select-none bg-transparent transition-colors hover:bg-primary/30 focus-visible:bg-primary/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
    />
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
  const gum = useGumStore((s) => s.result);
  const mc = useMonteCarloStore((s) => s.result);
  const locale = useSettingsStore((s) => s.locale);
  const prefs = useRoundingPreferences();

  // Genau eine aktive Methode: Monte-Carlo > GUF > Top-down.
  const expandedValue =
    mc?.expandedUncertainty ?? gum?.expandedUncertainty ?? result?.result.expandedUncertainty;
  const unit = mc?.measurand.unit ?? gum?.measurand.unit ?? result?.result.unit ?? "";
  // Bewusst gekürzte ANZEIGE nur in der Mini-Leiste; der volle (zentral
  // gerundete) Wert steht in der ausgeklappten Rail und im title-Attribut
  // (docs/17 §2.3, docs/21).
  const compactValue =
    expandedValue != null ? formatNumber(expandedValue, locale, { maximumFractionDigits: 4 }) : null;
  const fullValue =
    mc || gum
      ? formatNumber((mc ?? gum)!.expandedUncertainty, locale, { maximumFractionDigits: 6 })
      : result
        ? formatMeasurement(result.result, prefs, locale).expandedUncertainty
        : null;
  const warningCount = mc
    ? mc.warnings.length
    : gum
      ? gum.warnings.length
      : (result?.warnings.length ?? 0);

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
  const gum = useGumStore((s) => s.result);
  const mc = useMonteCarloStore((s) => s.result);
  const locale = useSettingsStore((s) => s.locale);

  const prefs = useRoundingPreferences();
  const budget = useMemo(
    () => (result ? summarizeBudget(result.contributions ?? []) : null),
    [result],
  );
  const budgetEntries = useMemo(
    () => (result ? buildBudgetEntries(result, t, locale, prefs) : []),
    [locale, result, t, prefs],
  );
  const display = useMemo(
    () => (result ? formatMeasurement(result.result, prefs, locale) : null),
    [result, prefs, locale],
  );

  // Genau eine aktive Methode in der Rail: Monte-Carlo > GUF > Top-down.
  if (mc) {
    return <MonteCarloRailContent mc={mc} locale={locale} t={t} />;
  }
  if (gum) {
    return <GufRailContent gum={gum} locale={locale} t={t} />;
  }

  if (!result) {
    return <EmptyState icon={Sigma} title={t.shell.resultRailEmpty} description={t.shell.resultRailHint} />;
  }
  if (!budget || !display) return null;

  const r = result.result;
  // Varianzanteil (%) der dominierenden Komponente in einheitlicher Rundung.
  const topShare = budget.top
    ? formatRounded(budget.top.relativeContributionPercent, display.relativeDecimals, locale)
    : null;

  return (
    <div className="flex flex-col gap-3">
      <MetricCard
        label={t.calculation.combined}
        value={display.combinedStandardUncertainty}
        unit={r.unit}
      />
      <MetricCard
        label={t.calculation.expanded}
        value={display.expandedUncertainty}
        unit={r.unit}
        hint={t.calculation.coverage(display.coverageFactor)}
        tone="info"
      />
      <MetricCard
        label={t.calculation.relative}
        value={display.relativeUncertaintyPercent ?? t.common.dash}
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
        hint={topShare ? `${t.charts.varianceShare}: ${topShare} %` : undefined}
        tone={budget.dominant ? "warning" : "default"}
      />
      <MetricCard
        label={t.charts.contributionCount}
        value={String(budget.count)}
        hint={t.charts.budgetSummary}
      />
      {budget.top && topShare ? (
        <p className="rounded-md border border-border bg-muted/40 px-3 py-2 text-xs text-muted-foreground">
          <span className="font-medium text-foreground">{t.charts.budgetSummary}:</span>{" "}
          {budget.top.label} · {t.charts.varianceShare} {topShare} % · {budget.count}{" "}
          {t.charts.contributionCount}
        </p>
      ) : null}
      <div>
        <h3 className="mb-1 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
          {t.charts.budgetTitle}
        </h3>
        <LazyBudgetChartWithFallback entries={budgetEntries} compact />
        <p className="mt-2 text-[0.7rem] leading-snug text-muted-foreground">
          {t.charts.budgetShareNote}
        </p>
      </div>
    </div>
  );
}

/**
 * Kompakte GUF-Zusammenfassung in der Ergebnis-Rail (Welle 2). Zeigt
 * unuebersehbar die Methode (Badge „GUM/GUF") und die Engine-Kennzahlen; es wird
 * nichts gerechnet, nur lokalisiert dargestellt.
 */
function GufRailContent({
  gum,
  locale,
  t,
}: {
  gum: GumEvaluationResponse;
  locale: string;
  t: Messages;
}) {
  const unit = gum.measurand.unit;
  const fmt = (n: number, digits = 6) => formatNumber(n, locale, { maximumFractionDigits: digits });
  const top = gum.uncertaintyBudget[0];

  return (
    <div className="flex flex-col gap-3">
      <Badge variant="outline" className="w-fit">
        {t.gum.guf.badge}
      </Badge>
      <MetricCard
        label={gum.measurand.name || gum.measurand.symbol}
        value={fmt(gum.measurand.value)}
        unit={unit}
      />
      <MetricCard label={t.gum.guf.combined} value={fmt(gum.standardUncertainty)} unit={unit} />
      <MetricCard
        label={t.gum.guf.expanded}
        value={fmt(gum.expandedUncertainty)}
        unit={unit}
        hint={`k = ${fmt(gum.coverageFactor, 3)}`}
        tone="info"
      />
      {gum.effectiveDegreesOfFreedom != null ? (
        <MetricCard label={t.gum.guf.effectiveDof} value={fmt(gum.effectiveDegreesOfFreedom, 2)} />
      ) : null}
      {top ? (
        <MetricCard
          label={t.charts.topContribution}
          value={top.name || top.symbol}
          hint={`${t.charts.varianceShare}: ${fmt(top.varianceSharePercent, 2)} %`}
          tone="warning"
        />
      ) : null}
      <MetricCard
        label={t.shell.warnings}
        value={String(gum.warnings.length)}
        tone={gum.warnings.length > 0 ? "warning" : "success"}
      />
    </div>
  );
}

/**
 * Kompakte Monte-Carlo-Zusammenfassung in der Ergebnis-Rail (Welle 3). Zeigt
 * unuebersehbar die Methode (Badge „Monte-Carlo") — klar getrennt von Top-down,
 * GUF und Hybrid — und die Engine-Kennzahlen; es wird nichts gerechnet.
 */
function MonteCarloRailContent({
  mc,
  locale,
  t,
}: {
  mc: MonteCarloRunResponse;
  locale: string;
  t: Messages;
}) {
  const unit = mc.measurand.unit;
  const fmt = (n: number, digits = 6) => formatNumber(n, locale, { maximumFractionDigits: digits });

  return (
    <div className="flex flex-col gap-3">
      <Badge variant="outline" className="w-fit">
        {t.gum.mc.badge}
      </Badge>
      <MetricCard label={t.gum.mc.mean} value={fmt(mc.mean)} unit={unit} />
      <MetricCard label={t.gum.mc.combined} value={fmt(mc.standardUncertainty)} unit={unit} />
      <MetricCard
        label={t.gum.mc.expanded}
        value={fmt(mc.expandedUncertainty)}
        unit={unit}
        tone="info"
      />
      <MetricCard
        label={t.gum.mc.interval95}
        value={`[${fmt(mc.coverageInterval95.lower, 4)}, ${fmt(mc.coverageInterval95.upper, 4)}]`}
        unit={unit}
      />
      <MetricCard label={t.gum.mc.sampleCount} value={String(mc.sampleCount)} />
      <MetricCard
        label={t.shell.warnings}
        value={String(mc.warnings.length)}
        tone={mc.warnings.length > 0 ? "warning" : "success"}
      />
    </div>
  );
}
