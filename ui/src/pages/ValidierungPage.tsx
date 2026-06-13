import { PageLayout } from "@/components/PageLayout";
import { HelpBox } from "@/components/HelpBox";
import { ValidationPanel } from "@/features/validation/components/ValidationPanel";
import { useT } from "@/shared/i18n";

export function ValidierungPage() {
  const t = useT();
  return (
    <PageLayout variant="editor" title={t.validation.title} subtitle={t.validation.subtitle}>
      <HelpBox id="validation" title={t.help.validation.title} body={t.help.validation.body} />
      <ValidationPanel />
    </PageLayout>
  );
}
