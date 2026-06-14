import { PageLayout } from "@/components/PageLayout";
import { HelpBox } from "@/components/HelpBox";
import { MethodKindBadge } from "@/components/MethodKindBadge";
import { ReportExportPanel } from "@/features/reports/components/ReportExportPanel";
import { ReportPreviewPanel } from "@/features/reports/components/ReportPreviewPanel";
import { useT } from "@/shared/i18n";
import { useProjectStore } from "@/stores/project-store";

export function ExportPage() {
  const t = useT();
  const project = useProjectStore((s) => s.project);
  return (
    <PageLayout
      variant="form"
      title={t.export.title}
      subtitle={t.export.subtitle}
      actions={project ? <MethodKindBadge kind={project.methodKind} /> : undefined}
    >
      <HelpBox id="export" title={t.help.export.title} body={t.help.export.body} />
      <ReportPreviewPanel />
      <ReportExportPanel />
    </PageLayout>
  );
}
