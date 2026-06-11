import { PageHeader } from "@/components/PageHeader";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useSettingsStore } from "@/stores/settings-store";
import { useUiStore } from "@/stores/ui-store";
import { isTauri, pickDirectory } from "@/shared/lib/file-dialog";

/**
 * Einstellungen: Anzeige-Locale, Theme, Referenzverzeichnis.
 * Hinweis: Die Locale aendert NUR die Anzeige, niemals die Berechnung.
 */
export function EinstellungenPage() {
  const locale = useSettingsStore((s) => s.locale);
  const setLocale = useSettingsStore((s) => s.setLocale);
  const referenceDir = useSettingsStore((s) => s.referenceDir);
  const setReferenceDir = useSettingsStore((s) => s.setReferenceDir);
  const enginePort = useSettingsStore((s) => s.enginePort);
  const setEnginePort = useSettingsStore((s) => s.setEnginePort);
  const formulaProfilePath = useSettingsStore((s) => s.formulaProfilePath);
  const setFormulaProfilePath = useSettingsStore((s) => s.setFormulaProfilePath);
  const defaultProjectDir = useSettingsStore((s) => s.defaultProjectDir);
  const setDefaultProjectDir = useSettingsStore((s) => s.setDefaultProjectDir);
  const defaultExportDir = useSettingsStore((s) => s.defaultExportDir);
  const setDefaultExportDir = useSettingsStore((s) => s.setDefaultExportDir);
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
            <CardTitle className="text-sm">Engine</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <label className="block space-y-1">
              <span className="text-sm">Engine-Port</span>
              <Input
                aria-label="Engine-Port"
                type="number"
                min={1024}
                max={65535}
                value={enginePort}
                onChange={(e) => {
                  const parsed = Number.parseInt(e.target.value, 10);
                  if (Number.isFinite(parsed)) setEnginePort(parsed);
                }}
              />
            </label>

            <DirectoryField
              label="Formelprofil-Pfad"
              value={formulaProfilePath}
              placeholder="Standard: gebuendelte data/formulas"
              onChange={setFormulaProfilePath}
            />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-sm">Datei-Dialoge</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <DirectoryField
              label="Standard-Projektordner"
              value={defaultProjectDir}
              placeholder="Optionaler Startordner fuer Projektdateien"
              onChange={setDefaultProjectDir}
            />
            <DirectoryField
              label="Standard-Exportordner"
              value={defaultExportDir}
              placeholder="Optionaler Startordner fuer Berichtsexporte"
              onChange={setDefaultExportDir}
            />
            <DirectoryField
              label="Referenzverzeichnis (optional)"
              value={referenceDir}
              placeholder="z. B. samples/reference-validation"
              onChange={setReferenceDir}
            />
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

function DirectoryField({
  label,
  value,
  placeholder,
  onChange,
}: {
  label: string;
  value: string | null;
  placeholder: string;
  onChange: (value: string | null) => void;
}) {
  return (
    <label className="block space-y-1">
      <span className="text-sm">{label}</span>
      <div className="flex gap-2">
        <Input
          aria-label={label}
          value={value ?? ""}
          onChange={(e) => onChange(e.target.value === "" ? null : e.target.value)}
          placeholder={placeholder}
        />
        {isTauri() ? (
          <Button
            type="button"
            variant="outline"
            onClick={async () => {
              const picked = await pickDirectory(value ?? undefined);
              if (picked) onChange(picked);
            }}
          >
            Waehlen …
          </Button>
        ) : null}
      </div>
    </label>
  );
}
