import { PageHeader } from "@/components/PageHeader";
import { ValidationRunView } from "@/components/ValidationRunView";

export function ValidierungPage() {
  return (
    <div>
      <PageHeader title="Validierung" subtitle="Inline-Suite und optionale Referenzpruefung." />
      <ValidationRunView />
    </div>
  );
}
