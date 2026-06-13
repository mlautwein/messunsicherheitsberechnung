import { PageLayout } from "@/components/PageLayout";
import { HelpBox } from "@/components/HelpBox";
import { MethodKindBadge } from "@/components/MethodKindBadge";
import { RechenwegPanel } from "@/features/calculation/components/RechenwegPanel";
import { useT } from "@/shared/i18n";
import { useProjectStore } from "@/stores/project-store";

export function RechenwegPage() {
  const t = useT();
  const project = useProjectStore((s) => s.project);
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
