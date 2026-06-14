import { useEffect } from "react";
import { PageLayout } from "@/components/PageLayout";
import { HelpBox } from "@/components/HelpBox";
import { MethodKindBadge } from "@/components/MethodKindBadge";
import { RechenwegPanel } from "@/features/calculation/components/RechenwegPanel";
import { useT } from "@/shared/i18n";
import { useProjectStore } from "@/stores/project-store";
import { useCalculationStore } from "@/stores/calculation-store";
import { useSessionStore } from "@/stores/session-store";

export function RechenwegPage() {
  const t = useT();
  const project = useProjectStore((s) => s.project);
  const hasResult = useCalculationStore((s) => s.result !== null);
  const markResultReviewed = useSessionStore((s) => s.markResultReviewed);

  // Onboarding-Schritt „Ergebnis prüfen": der Rechenweg wurde mit vorhandenem
  // Ergebnis geöffnet (reines Navigationssignal, docs/17 §3.2/§10).
  useEffect(() => {
    if (hasResult) markResultReviewed();
  }, [hasResult, markResultReviewed]);

  return (
    <PageLayout
      variant="document"
      title={t.trace.title}
      subtitle={t.trace.subtitle}
      actions={project ? <MethodKindBadge kind={project.methodKind} /> : undefined}
    >
      <HelpBox id="trace" title={t.help.trace.title} body={t.help.trace.body} />
      <div className="max-w-7xl">
        <RechenwegPanel />
      </div>
    </PageLayout>
  );
}
