import { PageHeader } from "@/components/PageHeader";
import { ValidationPanel } from "@/features/validation";

export function ValidierungPage() {
  return (
    <div className="max-w-5xl">
      <PageHeader
        title="Validierung"
        subtitle="Inline- und Referenzvalidierung ueber die Engine ausfuehren."
      />
      <ValidationPanel />
    </div>
  );
}
