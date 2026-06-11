import { PageHeader } from "@/components/PageHeader";
import { ReportExportPanel } from "@/components/ReportExportPanel";

export function ExportPage() {
  return (
    <div>
      <PageHeader title="Export" subtitle="Auditbericht als JSON / PDF / CSV — erzeugt von der Engine." />
      <ReportExportPanel />
    </div>
  );
}
