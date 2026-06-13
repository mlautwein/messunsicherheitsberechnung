export interface ValidationNavigationTarget {
  suiteId?: string;
  caseId?: string;
  metricId?: string;
}

export function validationMetricTargetId(
  suiteId: string,
  caseId: string,
  metricName: string,
  metricIndex: number,
): string {
  return `${suiteId}::${caseId}::${metricName}::${metricIndex}`;
}

function findByDataAttribute(attribute: string, datasetKey: string, value: string): HTMLElement | null {
  if (typeof document === "undefined") return null;
  return (
    Array.from(document.querySelectorAll<HTMLElement>(`[${attribute}]`)).find(
      (node) => node.dataset[datasetKey] === value,
    ) ?? null
  );
}

function revealNode(node: HTMLElement | null): boolean {
  if (!node) return false;

  const details = node.closest("details") as HTMLDetailsElement | null;
  if (details) details.open = true;

  node.scrollIntoView({ block: "center", behavior: "smooth" });
  node.focus({ preventScroll: true });
  return true;
}

export function focusValidationTarget(target: ValidationNavigationTarget): boolean {
  if (target.metricId) {
    const metricNode = findByDataAttribute(
      "data-validation-metric-id",
      "validationMetricId",
      target.metricId,
    );
    if (revealNode(metricNode)) return true;
  }

  if (target.caseId) {
    const caseNode = findByDataAttribute("data-validation-case-id", "validationCaseId", target.caseId);
    if (revealNode(caseNode)) return true;
  }

  if (target.suiteId) {
    const suiteNode = findByDataAttribute(
      "data-validation-suite-id",
      "validationSuiteId",
      target.suiteId,
    );
    return revealNode(suiteNode);
  }

  return false;
}
