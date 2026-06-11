import { PageHeader } from "@/components/PageHeader";
import { RechenwegPanel } from "@/features/calculation";

export function RechenwegPage() {
  return (
    <div className="max-w-3xl">
      <PageHeader title="Rechenweg" subtitle="Schritt-fuer-Schritt-Trace, verbatim aus der Engine." />
      <RechenwegPanel />
    </div>
  );
}
