import { PageHeader } from "@/components/PageHeader";
import { CalculationTraceViewer } from "@/components/CalculationTraceViewer";

export function RechenwegPage() {
  return (
    <div>
      <PageHeader title="Rechenweg" subtitle="Schritt-fuer-Schritt-Trace, verbatim aus der Engine." />
      <CalculationTraceViewer />
    </div>
  );
}
