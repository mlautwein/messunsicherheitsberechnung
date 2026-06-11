import { PageHeader } from "@/components/PageHeader";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useSettingsStore } from "@/stores/settings-store";
import { useUiStore } from "@/stores/ui-store";

/**
 * Einstellungen: Anzeige-Locale, Theme, Referenzverzeichnis.
 * Hinweis: Die Locale aendert NUR die Anzeige, niemals die Berechnung.
 */
export function EinstellungenPage() {
  const locale = useSettingsStore((s) => s.locale);
  const setLocale = useSettingsStore((s) => s.setLocale);
  const referenceDir = useSettingsStore((s) => s.referenceDir);
  const setReferenceDir = useSettingsStore((s) => s.setReferenceDir);
  const theme = useUiStore((s) => s.theme);
  const setTheme = useUiStore((s) => s.setTheme);

  return (
    <div className="max-w-2xl">
      <PageHeader title="Einstellungen" subtitle="Anzeige und Engine-Verbindung." />

      <div className="space-y-4">
        <Card>
          <CardHeader>
            <CardTitle className="text-sm">Darstellung</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <label className="flex items-center justify-between gap-4">
              <span className="text-sm">Design</span>
              <select
                value={theme}
                onChange={(e) => setTheme(e.target.value as "light" | "dark")}
                className="h-9 rounded-md border border-input bg-background px-3 text-sm"
              >
                <option value="light">Hell</option>
                <option value="dark">Dunkel</option>
              </select>
            </label>

            <label className="flex items-center justify-between gap-4">
              <span className="text-sm">
                Anzeige-Locale
                <span className="ml-2 text-xs text-muted-foreground">(nur Darstellung)</span>
              </span>
              <select
                value={locale}
                onChange={(e) => setLocale(e.target.value)}
                className="h-9 rounded-md border border-input bg-background px-3 text-sm"
              >
                <option value="de-DE">de-DE</option>
                <option value="en-US">en-US</option>
              </select>
            </label>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-sm">Validierung</CardTitle>
          </CardHeader>
          <CardContent>
            <label className="block space-y-1">
              <span className="text-sm">Referenzverzeichnis (optional)</span>
              <input
                type="text"
                value={referenceDir ?? ""}
                onChange={(e) => setReferenceDir(e.target.value === "" ? null : e.target.value)}
                placeholder="z. B. samples/reference-validation"
                className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm"
              />
            </label>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
