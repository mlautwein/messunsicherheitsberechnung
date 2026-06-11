import { PageHeader } from "@/components/PageHeader";
import { CalculationPanel } from "@/features/calculation";

export function BerechnungPage() {
  return (
    <div className="max-w-2xl">
      <PageHeader title="Berechnung" subtitle="Messunsicherheit mit der Engine berechnen." />
      <CalculationPanel />
    </div>
  );
}
