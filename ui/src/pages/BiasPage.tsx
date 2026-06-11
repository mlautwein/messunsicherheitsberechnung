import { PageHeader } from "@/components/PageHeader";
import { DataTableEditor } from "@/components/DataTableEditor";

export function BiasPage() {
  return (
    <div>
      <PageHeader title="Bias / Referenz" subtitle="Referenzen/CRM, Korrekturmodus, Zusatzkomponenten." />
      <DataTableEditor title="Referenzmessungen" />
    </div>
  );
}
