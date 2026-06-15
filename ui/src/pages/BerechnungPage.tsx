import { PageLayout } from "@/components/PageLayout";
import { HelpBox } from "@/components/HelpBox";
import { MethodKindBadge } from "@/components/MethodKindBadge";
import { CalculationPanel } from "@/features/calculation/components/CalculationPanel";
import { MethodAndModelSection } from "@/features/gum";
import { UncertaintyCurvePanel } from "@/features/analysis";
import { HistoryTrendPanel } from "@/features/history";
import { useT } from "@/shared/i18n";
import { useProjectStore } from "@/stores/project-store";

export function BerechnungPage() {
  const t = useT();
  const project = useProjectStore((s) => s.project);
  return (
    <PageLayout
      variant="form"
      title={t.calculation.title}
      subtitle={t.calculation.subtitle}
      actions={project ? <MethodKindBadge kind={project.methodKind} /> : undefined}
    >
      <HelpBox id="calculation" title={t.help.calculation.title} body={t.help.calculation.body} />
      {project ? <MethodAndModelSection /> : null}
      <CalculationPanel />
      {project ? <HistoryTrendPanel /> : null}
      {project ? <UncertaintyCurvePanel /> : null}
    </PageLayout>
  );
}
