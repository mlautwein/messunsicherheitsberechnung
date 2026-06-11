import { PageHeader } from "@/components/PageHeader";
import { DataTableEditor } from "@/components/DataTableEditor";

export function PraezisionPage() {
  return (
    <div>
      <PageHeader title="Praezision" subtitle="Replikate, gepoolte Gruppen oder Spannweiten." />
      <DataTableEditor title="Praezisionswerte" />
    </div>
  );
}
