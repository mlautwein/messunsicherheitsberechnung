import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { KeyboardEvent, PointerEvent } from "react";
import { LocateFixed, ZoomIn, ZoomOut } from "lucide-react";
import type { CalculationTraceEntry } from "@/schemas";
import { Button } from "@/components/ui/button";
import {
  layoutTraceFlow,
  traceFlowStepId,
  type TraceFlowEdge,
  type TraceFlowNode,
  type TraceFlowNodeKind,
} from "@/shared/lib/trace-flow";
import { useT } from "@/shared/i18n";
import { cn } from "@/shared/lib/utils";

interface TraceFlowProps {
  entries: CalculationTraceEntry[];
  selectedStepId: string | null;
  onSelectStep: (stepId: string) => void;
}

interface Viewport {
  width: number;
  height: number;
}

interface Transform {
  x: number;
  y: number;
  scale: number;
}

const DEFAULT_VIEWPORT: Viewport = { width: 960, height: 420 };
const MIN_SCALE = 0.35;
const MAX_SCALE = 2.2;

export function TraceFlow({ entries, selectedStepId, onSelectStep }: TraceFlowProps) {
  const t = useT();
  const flow = useMemo(() => layoutTraceFlow(entries), [entries]);
  const viewportRef = useRef<HTMLDivElement | null>(null);
  const svgRef = useRef<SVGSVGElement | null>(null);
  const lastFitKeyRef = useRef<string>("");
  const dragRef = useRef<{
    pointerId: number;
    startClientX: number;
    startClientY: number;
    startX: number;
    startY: number;
  } | null>(null);
  const [viewport, setViewport] = useState<Viewport>(DEFAULT_VIEWPORT);
  const [transform, setTransform] = useState<Transform>({ x: 24, y: 24, scale: 1 });
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);

  const fitGraph = useCallback(() => {
    setTransform(fitBounds({ x: 0, y: 0, width: flow.width, height: flow.height }, viewport));
  }, [flow.height, flow.width, viewport]);

  const focusNode = useCallback(
    (node: TraceFlowNode) => {
      setTransform((current) => centerBounds(node, viewport, current.scale));
    },
    [viewport],
  );

  useEffect(() => {
    const element = viewportRef.current;
    if (!element) return;

    const update = () => {
      const rect = element.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        setViewport({ width: rect.width, height: rect.height });
      }
    };

    update();
    const observer = new ResizeObserver(update);
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const flowKey = entries.map((entry, index) => traceFlowStepId(entry, index)).join("|");
    if (!flowKey || flowKey === lastFitKeyRef.current) return;
    lastFitKeyRef.current = flowKey;
    fitGraph();
  }, [entries, fitGraph]);

  useEffect(() => {
    if (!selectedStepId) return;
    const currentNode = flow.nodes.find((node) => node.id === selectedNodeId);
    if (currentNode?.stepId === selectedStepId) return;

    const formulaNode = flow.nodes.find(
      (node) => node.stepId === selectedStepId && node.kind === "formula",
    );
    if (!formulaNode) return;
    setSelectedNodeId(formulaNode.id);
    focusNode(formulaNode);
  }, [flow.nodes, focusNode, selectedNodeId, selectedStepId]);

  const selectNode = useCallback(
    (node: TraceFlowNode) => {
      setSelectedNodeId(node.id);
      focusNode(node);
      onSelectStep(node.stepId);
    },
    [focusNode, onSelectStep],
  );

  const zoomAtCenter = useCallback(
    (factor: number) => {
      setTransform((current) =>
        zoomAt(current, viewport.width / 2, viewport.height / 2, current.scale * factor),
      );
    },
    [viewport.height, viewport.width],
  );

  // Zoom über das Mausrad/Trackpad: Reacts synthetisches onWheel ist passiv,
  // daher würde preventDefault() ignoriert und die ganze Seite scrollte mit.
  // Ein nativer non-passiver Listener kapselt das Scrollen im Graphen.
  useEffect(() => {
    const svg = svgRef.current;
    if (!svg) return;

    const onWheel = (event: globalThis.WheelEvent) => {
      event.preventDefault();
      const rect = svg.getBoundingClientRect();
      setTransform((current) =>
        zoomAt(
          current,
          event.clientX - rect.left,
          event.clientY - rect.top,
          current.scale * (event.deltaY < 0 ? 1.08 : 0.92),
        ),
      );
    };

    svg.addEventListener("wheel", onWheel, { passive: false });
    return () => svg.removeEventListener("wheel", onWheel);
  }, []);

  const handlePointerDown = useCallback((event: PointerEvent<SVGSVGElement>) => {
    if (event.button !== 0) return;
    dragRef.current = {
      pointerId: event.pointerId,
      startClientX: event.clientX,
      startClientY: event.clientY,
      startX: transform.x,
      startY: transform.y,
    };
    event.currentTarget.setPointerCapture(event.pointerId);
  }, [transform.x, transform.y]);

  const handlePointerMove = useCallback((event: PointerEvent<SVGSVGElement>) => {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;
    setTransform((current) => ({
      ...current,
      x: drag.startX + event.clientX - drag.startClientX,
      y: drag.startY + event.clientY - drag.startClientY,
    }));
  }, []);

  const handlePointerUp = useCallback((event: PointerEvent<SVGSVGElement>) => {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;
    dragRef.current = null;
    event.currentTarget.releasePointerCapture(event.pointerId);
  }, []);

  const handleGraphKeyDown = useCallback(
    (event: KeyboardEvent<SVGSVGElement>) => {
      if (event.defaultPrevented) return;
      const move = event.shiftKey ? 80 : 36;
      if (event.key === "ArrowLeft") {
        event.preventDefault();
        setTransform((current) => ({ ...current, x: current.x + move }));
      } else if (event.key === "ArrowRight") {
        event.preventDefault();
        setTransform((current) => ({ ...current, x: current.x - move }));
      } else if (event.key === "ArrowUp") {
        event.preventDefault();
        setTransform((current) => ({ ...current, y: current.y + move }));
      } else if (event.key === "ArrowDown") {
        event.preventDefault();
        setTransform((current) => ({ ...current, y: current.y - move }));
      } else if (event.key === "+" || event.key === "=") {
        event.preventDefault();
        zoomAtCenter(1.12);
      } else if (event.key === "-") {
        event.preventDefault();
        zoomAtCenter(0.88);
      } else if (event.key === "Home") {
        event.preventDefault();
        fitGraph();
      }
    },
    [fitGraph, zoomAtCenter],
  );

  if (entries.length === 0) return null;

  return (
    <section
      className="overflow-hidden rounded-md border border-border bg-card"
      aria-labelledby="trace-flow-title"
      data-testid="trace-flow"
    >
      <div className="flex items-center justify-between gap-3 border-b border-border px-3 py-2">
        <h2 id="trace-flow-title" className="text-sm font-semibold">
          {t.trace.flowTitle}
        </h2>
        <div className="flex items-center gap-1">
          <Button
            type="button"
            size="icon"
            variant="ghost"
            aria-label={t.trace.flowZoomIn}
            title={t.trace.flowZoomIn}
            onClick={() => zoomAtCenter(1.16)}
          >
            <ZoomIn aria-hidden />
          </Button>
          <Button
            type="button"
            size="icon"
            variant="ghost"
            aria-label={t.trace.flowZoomOut}
            title={t.trace.flowZoomOut}
            onClick={() => zoomAtCenter(0.86)}
          >
            <ZoomOut aria-hidden />
          </Button>
          <Button
            type="button"
            size="icon"
            variant="ghost"
            aria-label={t.trace.flowFit}
            title={t.trace.flowFit}
            onClick={fitGraph}
          >
            <LocateFixed aria-hidden />
          </Button>
        </div>
      </div>

      <div ref={viewportRef} className="h-[28rem] min-h-[22rem] bg-muted/25">
        <svg
          ref={svgRef}
          className="h-full w-full touch-none outline-none"
          role="application"
          aria-label={t.trace.flowAriaLabel}
          tabIndex={0}
          viewBox={`0 0 ${viewport.width} ${viewport.height}`}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          onKeyDown={handleGraphKeyDown}
        >
          <title>{t.trace.flowTitle}</title>
          <desc>{t.trace.flowDescription}</desc>
          <defs>
            <marker
              id="trace-flow-arrow"
              viewBox="0 0 10 10"
              refX="9"
              refY="5"
              markerWidth="6"
              markerHeight="6"
              orient="auto-start-reverse"
            >
              <path d="M 0 0 L 10 5 L 0 10 z" fill="hsl(var(--muted-foreground))" />
            </marker>
          </defs>
          <g transform={`translate(${transform.x} ${transform.y}) scale(${transform.scale})`}>
            <Grid width={flow.width} height={flow.height} />
            {flow.edges.map((edge) => (
              <FlowEdge key={edge.id} edge={edge} />
            ))}
            {flow.nodes.map((node) => (
              <FlowNode
                key={node.id}
                node={node}
                selected={node.id === selectedNodeId || node.stepId === selectedStepId}
                kindLabel={kindLabel(t, node.kind)}
                onSelect={selectNode}
              />
            ))}
          </g>
        </svg>
      </div>

      <details className="border-t border-border px-3 py-2">
        <summary className="cursor-pointer text-sm font-medium">{t.trace.flowFallback}</summary>
        <ol className="mt-2 space-y-1 text-sm" aria-label={t.trace.flowFallback}>
          {flow.nodes.map((node) => (
            <li key={`fallback-${node.id}`}>
              <button
                type="button"
                className={cn(
                  "flex w-full items-center justify-between gap-3 rounded px-2 py-1 text-left hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                  node.id === selectedNodeId ? "bg-accent" : undefined,
                )}
                onClick={() => selectNode(node)}
              >
                <span>
                  <span className="text-xs text-muted-foreground">{kindLabel(t, node.kind)}</span>{" "}
                  {node.label}
                </span>
                {node.value ? (
                  <span className="max-w-[45%] truncate font-mono text-xs tabular-nums">
                    {node.value}
                  </span>
                ) : null}
              </button>
            </li>
          ))}
        </ol>
      </details>
    </section>
  );
}

function FlowEdge({ edge }: { edge: TraceFlowEdge }) {
  const path = edgePath(edge.points);
  if (!path) return null;

  return (
    <path
      d={path}
      fill="none"
      stroke={edge.kind === "trace" ? "hsl(var(--muted-foreground))" : "hsl(var(--border))"}
      strokeWidth={edge.kind === "trace" ? 1.5 : 2}
      strokeDasharray={edge.kind === "trace" ? "6 6" : undefined}
      markerEnd="url(#trace-flow-arrow)"
      opacity={edge.kind === "trace" ? 0.52 : 0.95}
    />
  );
}

function FlowNode({
  node,
  selected,
  kindLabel,
  onSelect,
}: {
  node: TraceFlowNode;
  selected: boolean;
  kindLabel: string;
  onSelect: (node: TraceFlowNode) => void;
}) {
  const style = nodeStyle(node.kind);
  const value = node.value ?? "";

  return (
    <g
      role="button"
      tabIndex={0}
      aria-pressed={selected}
      aria-label={`${kindLabel}: ${node.label}${value ? `, ${value}` : ""}`}
      transform={`translate(${node.x} ${node.y})`}
      className="cursor-pointer outline-none"
      onClick={() => onSelect(node)}
      onPointerDown={(event) => event.stopPropagation()}
      onKeyDown={(event) => {
        if (event.key !== "Enter" && event.key !== " ") return;
        event.preventDefault();
        onSelect(node);
      }}
    >
      <rect
        width={node.width}
        height={node.height}
        rx="8"
        fill={style.fill}
        stroke={selected ? "hsl(var(--ring))" : style.stroke}
        strokeWidth={selected ? 3 : 1.5}
      />
      <text x="14" y="20" fill={style.mutedText} fontSize="11" fontWeight="600">
        {kindLabel}
      </text>
      <text x="14" y="40" fill={style.text} fontSize="13" fontWeight="700">
        {truncate(node.label, node.kind === "formula" ? 34 : 28)}
      </text>
      {value ? (
        <text x="14" y={node.height - 14} fill={style.mutedText} fontSize="12" fontFamily="monospace">
          {truncate(value, 32)}
        </text>
      ) : null}
    </g>
  );
}

function Grid({ width, height }: { width: number; height: number }) {
  return (
    <rect
      x={-24}
      y={-24}
      width={width + 48}
      height={height + 48}
      rx="10"
      fill="hsl(var(--background))"
      stroke="hsl(var(--border))"
      strokeDasharray="4 6"
      opacity="0.55"
    />
  );
}

function kindLabel(t: ReturnType<typeof useT>, kind: TraceFlowNodeKind): string {
  return t.trace.flowKinds[kind];
}

function nodeStyle(kind: TraceFlowNodeKind) {
  if (kind === "formula") {
    return {
      fill: "hsl(var(--primary))",
      stroke: "hsl(var(--primary))",
      text: "hsl(var(--primary-foreground))",
      mutedText: "hsl(var(--primary-foreground) / 0.78)",
    };
  }

  if (kind === "result") {
    return {
      fill: "hsl(var(--success) / 0.16)",
      stroke: "hsl(var(--success))",
      text: "hsl(var(--foreground))",
      mutedText: "hsl(var(--muted-foreground))",
    };
  }

  if (kind === "intermediate") {
    return {
      fill: "hsl(var(--warning) / 0.14)",
      stroke: "hsl(var(--warning))",
      text: "hsl(var(--foreground))",
      mutedText: "hsl(var(--muted-foreground))",
    };
  }

  return {
    fill: "hsl(var(--card))",
    stroke: "hsl(var(--info))",
    text: "hsl(var(--foreground))",
    mutedText: "hsl(var(--muted-foreground))",
  };
}

function edgePath(points: Array<{ x: number; y: number }>): string {
  if (points.length === 0) return "";
  return points.map((point, index) => `${index === 0 ? "M" : "L"} ${point.x} ${point.y}`).join(" ");
}

function fitBounds(
  bounds: { x: number; y: number; width: number; height: number },
  viewport: Viewport,
): Transform {
  const padding = 48;
  const scale = clamp(
    Math.min((viewport.width - padding * 2) / bounds.width, (viewport.height - padding * 2) / bounds.height),
    MIN_SCALE,
    1,
  );

  return {
    scale,
    x: (viewport.width - bounds.width * scale) / 2 - bounds.x * scale,
    y: (viewport.height - bounds.height * scale) / 2 - bounds.y * scale,
  };
}

function centerBounds(
  bounds: { x: number; y: number; width: number; height: number },
  viewport: Viewport,
  scale: number,
): Transform {
  return {
    scale,
    x: viewport.width / 2 - (bounds.x + bounds.width / 2) * scale,
    y: viewport.height / 2 - (bounds.y + bounds.height / 2) * scale,
  };
}

function zoomAt(current: Transform, viewportX: number, viewportY: number, targetScale: number): Transform {
  const scale = clamp(targetScale, MIN_SCALE, MAX_SCALE);
  const worldX = (viewportX - current.x) / current.scale;
  const worldY = (viewportY - current.y) / current.scale;

  return {
    scale,
    x: viewportX - worldX * scale,
    y: viewportY - worldY * scale,
  };
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function truncate(value: string, max: number): string {
  return value.length <= max ? value : `${value.slice(0, Math.max(0, max - 3))}...`;
}
