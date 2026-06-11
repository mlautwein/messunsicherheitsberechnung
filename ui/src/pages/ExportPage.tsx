import { PageHeader } from "@/components/PageHeader";
import { ReportExportPanel } from "@/features/reports";

export function ExportPage() {
  return (
    <div className="max-w-2xl">
      <PageHeader title="Export" subtitle="Auditbericht als JSON / PDF / CSV — erzeugt von der Engine." />
      <ReportExportPanel />
    </div>
  );
}
