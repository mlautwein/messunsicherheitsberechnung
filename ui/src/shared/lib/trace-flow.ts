import * as dagre from "dagre";
import type { CalculationTraceEntry } from "@/schemas";
import { slugTraceFlowId, traceFlowStepId } from "@/shared/lib/trace-flow-id";

export type TraceFlowNodeKind = "input" | "formula" | "intermediate" | "result";
export type TraceFlowEdgeKind = "value" | "trace";

export interface TraceFlowNode {
  id: string;
  stepId: string;
  sourceStepId: string;
  traceIndex: number;
  kind: TraceFlowNodeKind;
  label: string;
  value?: string;
  width: number;
  height: number;
  x: number;
  y: number;
}

export interface TraceFlowEdge {
  id: string;
  source: string;
  target: string;
  stepId: string;
  kind: TraceFlowEdgeKind;
  points: Array<{ x: number; y: number }>;
}

export interface TraceFlowModel {
  nodes: TraceFlowNode[];
  edges: TraceFlowEdge[];
  width: number;
  height: number;
}

const NODE_HEIGHT: Record<TraceFlowNodeKind, number> = {
  input: 62,
  formula: 78,
  intermediate: 62,
  result: 68,
};

const MIN_NODE_WIDTH: Record<TraceFlowNodeKind, number> = {
  input: 180,
  formula: 240,
  intermediate: 200,
  result: 210,
};

const MAX_NODE_WIDTH = 320;

export { traceFlowStepId };

export function layoutTraceFlow(entries: CalculationTraceEntry[]): TraceFlowModel {
  const nodes: TraceFlowNode[] = [];
  const edges: TraceFlowEdge[] = [];
  const formulaNodeIds: string[] = [];

  entries.forEach((entry, traceIndex) => {
    const stepId = traceFlowStepId(entry, traceIndex);
    const sourceStepId = entry.stepId || entry.formulaId || `step-${traceIndex + 1}`;
    const formulaNode = createNode({
      id: `${stepId}:formula`,
      stepId,
      sourceStepId,
      traceIndex,
      kind: "formula",
      label: entry.formulaName || entry.formulaId || sourceStepId,
      value: entry.formulaId,
    });

    nodes.push(formulaNode);
    formulaNodeIds.push(formulaNode.id);

    objectEntries(entry.inputs).forEach(([name, value], valueIndex) => {
      const inputNode = createNode({
        id: `${stepId}:input:${valueIndex}:${slugTraceFlowId(name)}`,
        stepId,
        sourceStepId,
        traceIndex,
        kind: "input",
        label: name,
        value,
      });
      nodes.push(inputNode);
      edges.push(createEdge(inputNode.id, formulaNode.id, stepId, "value", valueIndex));
    });

    objectEntries(entry.intermediateResults).forEach(([name, value], valueIndex) => {
      const intermediateNode = createNode({
        id: `${stepId}:intermediate:${valueIndex}:${slugTraceFlowId(name)}`,
        stepId,
        sourceStepId,
        traceIndex,
        kind: "intermediate",
        label: name,
        value,
      });
      nodes.push(intermediateNode);
      edges.push(createEdge(formulaNode.id, intermediateNode.id, stepId, "value", valueIndex));
    });

    const resultNode = createNode({
      id: `${stepId}:result`,
      stepId,
      sourceStepId,
      traceIndex,
      kind: "result",
      label: sourceStepId,
      value: entry.output,
    });
    nodes.push(resultNode);
    edges.push(createEdge(formulaNode.id, resultNode.id, stepId, "value", 0));
  });

  formulaNodeIds.forEach((nodeId, index) => {
    const nextNodeId = formulaNodeIds[index + 1];
    if (!nextNodeId) return;
    edges.push(createEdge(nodeId, nextNodeId, nodes.find((node) => node.id === nodeId)?.stepId ?? "", "trace", index));
  });

  const graph = new dagre.graphlib.Graph({ multigraph: true });
  graph.setGraph({
    rankdir: "LR",
    align: "UL",
    nodesep: 34,
    ranksep: 72,
    edgesep: 18,
    marginx: 24,
    marginy: 24,
  });
  graph.setDefaultEdgeLabel(() => ({}));

  nodes.forEach((node) => graph.setNode(node.id, { width: node.width, height: node.height }));
  edges.forEach((edge) => graph.setEdge(edge.source, edge.target, {}, edge.id));

  dagre.layout(graph);

  const positionedNodes = nodes.map((node) => {
    const laidOut = graph.node(node.id) as { x?: number; y?: number } | undefined;
    return {
      ...node,
      x: (laidOut?.x ?? 0) - node.width / 2,
      y: (laidOut?.y ?? 0) - node.height / 2,
    };
  });

  const positionedEdges = edges.map((edge) => {
    const laidOut = graph.edge(edge.source, edge.target, edge.id) as
      | { points?: Array<{ x: number; y: number }> }
      | undefined;
    return { ...edge, points: laidOut?.points ?? [] };
  });

  const graphLabel = graph.graph() as { width?: number; height?: number };
  return {
    nodes: positionedNodes,
    edges: positionedEdges,
    width: Math.max(graphLabel.width ?? 0, 1),
    height: Math.max(graphLabel.height ?? 0, 1),
  };
}

function createNode(node: Omit<TraceFlowNode, "width" | "height" | "x" | "y">): TraceFlowNode {
  const textWidth = Math.max(node.label.length * 7.2, (node.value ?? "").length * 6.2);
  const width = Math.min(MAX_NODE_WIDTH, Math.max(MIN_NODE_WIDTH[node.kind], Math.ceil(textWidth + 42)));

  return {
    ...node,
    width,
    height: NODE_HEIGHT[node.kind],
    x: 0,
    y: 0,
  };
}

function createEdge(
  source: string,
  target: string,
  stepId: string,
  kind: TraceFlowEdgeKind,
  index: number,
): TraceFlowEdge {
  return {
    id: `${source}->${target}:${kind}:${index}`,
    source,
    target,
    stepId,
    kind,
    points: [],
  };
}

function objectEntries(value: unknown): Array<[string, string]> {
  if (!value || typeof value !== "object") return [];

  return Object.entries(value as Record<string, unknown>).map(([key, raw]) => [
    key,
    typeof raw === "string" ? raw : String(raw ?? ""),
  ]);
}
