import { Calculator } from "lucide-react";
import { PageHeader } from "@/components/PageHeader";
import { EmptyState } from "@/components/EmptyState";

export function BerechnungPage() {
  return (
    <div>
      <PageHeader title="Berechnung" subtitle="Berechnung ausloesen und Ergebnis pruefen." />
      <EmptyState
        icon={Calculator}
        title="Noch keine Berechnung"
        description="Die Berechnung ruft die Engine (POST /v1/calculate). Verdrahtung folgt im calculation-Feature (Phase 2.2)."
      />
    </div>
  );
}
