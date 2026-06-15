import { TriangleAlert, X } from "lucide-react";
import { PageLayout } from "@/components/PageLayout";
import { HelpBox } from "@/components/HelpBox";
import { ActiveProfileCard } from "@/components/ActiveProfileCard";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useSettingsStore, type AppLanguage } from "@/stores/settings-store";
import { useUiStore, type Density, type ThemeMode } from "@/stores/ui-store";
import { isTauri, pickDirectory } from "@/shared/lib/file-dialog";
import {
  MIN_ROUNDING_DECIMALS,
  MAX_ROUNDING_DECIMALS,
  type RoundingMode,
} from "@/shared/lib/rounding";
import { useT } from "@/shared/i18n";

/**
 * Einstellungen: Sprache (UI-Texte), Anzeige-Locale (nur Zahlen-/Datums-
 * format), Design, Dichte, Engine-Verbindung, Datei-Dialoge.
 * Sprache und Locale sind bewusst getrennt (docs/17 §5.1); beides ändert
 * NIE die Berechnung oder Engine-Strings.
 */
export function EinstellungenPage() {
  const t = useT();
  const language = useSettingsStore((s) => s.language);
  const setLanguage = useSettingsStore((s) => s.setLanguage);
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
  const persistenceError = useSettingsStore((s) => s.persistenceError);
  const clearPersistenceError = useSettingsStore((s) => s.clearPersistenceError);
  const theme = useUiStore((s) => s.theme);
  const setTheme = useUiStore((s) => s.setTheme);
  const density = useUiStore((s) => s.density);
  const setDensity = useUiStore((s) => s.setDensity);
  const showDemoData = useUiStore((s) => s.showDemoData);
  const setShowDemoData = useUiStore((s) => s.setShowDemoData);
  const roundingMode = useSettingsStore((s) => s.roundingMode);
  const setRoundingMode = useSettingsStore((s) => s.setRoundingMode);
  const roundingDecimals = useSettingsStore((s) => s.roundingDecimals);
  const setRoundingDecimals = useSettingsStore((s) => s.setRoundingDecimals);

  return (
    <PageLayout variant="form" title={t.settings.title} subtitle={t.settings.subtitle}>
      <HelpBox id="settings" title={t.help.settings.title} body={t.help.settings.body} />
      <HelpBox id="glossary" title={t.help.glossary.title} body={t.help.glossary.body} />

      {persistenceError ? (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-md border border-danger/40 bg-danger/10 px-3 py-2 text-sm text-foreground"
        >
          <TriangleAlert className="mt-0.5 size-4 shrink-0 text-danger" aria-hidden />
          <span className="min-w-0 flex-1">{persistenceError}</span>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="-mr-2 -mt-1 size-7"
            aria-label={t.settings.persistenceErrorDismiss}
            title={t.settings.persistenceErrorDismiss}
            onClick={clearPersistenceError}
          >
            <X aria-hidden />
          </Button>
        </div>
      ) : null}

      <Card>
        <CardHeader>
          <CardTitle className="text-sm">{t.settings.appearance}</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <SelectRow
            label={t.settings.language}
            hint={t.settings.languageHint}
            value={language}
            onChange={(value) => setLanguage(value as AppLanguage)}
            options={[
              { value: "de", label: "Deutsch" },
              { value: "en", label: "English" },
            ]}
          />

          <SelectRow
            label={t.settings.theme}
            value={theme}
            onChange={(value) => setTheme(value as ThemeMode)}
            options={[
              { value: "light", label: t.settings.themeLight },
              { value: "dark", label: t.settings.themeDark },
            ]}
          />

          <SelectRow
            label={t.settings.density}
            value={density}
            onChange={(value) => setDensity(value as Density)}
            options={[
              { value: "comfortable", label: t.settings.densityComfortable },
              { value: "compact", label: t.settings.densityCompact },
            ]}
          />

          <SelectRow
            label={t.settings.locale}
            hint={t.settings.localeHint}
            value={locale}
            onChange={setLocale}
            options={[
              { value: "de-DE", label: "de-DE" },
              { value: "en-US", label: "en-US" },
            ]}
          />

          <ToggleRow
            label={t.settings.showDemoData}
            hint={t.settings.showDemoDataHint}
            checked={showDemoData}
            onChange={setShowDemoData}
          />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-sm">{t.settings.roundingTitle}</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4" data-testid="rounding-settings">
          <SelectRow
            label={t.settings.roundingMode}
            value={roundingMode}
            onChange={(value) => setRoundingMode(value as RoundingMode)}
            options={[
              { value: "auto", label: t.settings.roundingAuto },
              { value: "manual", label: t.settings.roundingManual },
            ]}
          />
          <p className="text-xs text-muted-foreground">
            {roundingMode === "manual" ? t.settings.roundingManualHint : t.settings.roundingAutoHint}
          </p>
          {roundingMode === "manual" ? (
            <label className="flex items-center justify-between gap-4">
              <span className="text-sm">{t.settings.roundingDecimals}</span>
              <Input
                aria-label={t.settings.roundingDecimals}
                type="number"
                min={MIN_ROUNDING_DECIMALS}
                max={MAX_ROUNDING_DECIMALS}
                value={roundingDecimals}
                onChange={(e) => {
                  const parsed = Number.parseInt(e.target.value, 10);
                  if (Number.isFinite(parsed)) setRoundingDecimals(parsed);
                }}
                className="w-24"
              />
            </label>
          ) : null}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-sm">{t.settings.engine}</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <label className="block space-y-1">
            <span className="text-sm">{t.settings.enginePort}</span>
            <Input
              aria-label={t.settings.enginePort}
              type="number"
              min={0}
              max={65535}
              value={enginePort}
              onChange={(e) => {
                const parsed = Number.parseInt(e.target.value, 10);
                if (Number.isFinite(parsed)) setEnginePort(parsed);
              }}
            />
            <span className="text-xs text-muted-foreground">{t.settings.enginePortHint}</span>
          </label>

          <DirectoryField
            label={t.settings.formulaProfilePath}
            value={formulaProfilePath}
            placeholder={t.settings.formulaProfilePlaceholder}
            onChange={setFormulaProfilePath}
          />
        </CardContent>
      </Card>

      <ActiveProfileCard />

      <Card>
        <CardHeader>
          <CardTitle className="text-sm">{t.settings.fileDialogs}</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <DirectoryField
            label={t.settings.defaultProjectDir}
            value={defaultProjectDir}
            placeholder={t.settings.defaultProjectDirPlaceholder}
            onChange={setDefaultProjectDir}
          />
          <DirectoryField
            label={t.settings.defaultExportDir}
            value={defaultExportDir}
            placeholder={t.settings.defaultExportDirPlaceholder}
            onChange={setDefaultExportDir}
          />
          <DirectoryField
            label={t.settings.referenceDir}
            value={referenceDir}
            placeholder={t.settings.referenceDirPlaceholder}
            onChange={setReferenceDir}
          />
        </CardContent>
      </Card>
    </PageLayout>
  );
}

function SelectRow({
  label,
  hint,
  value,
  onChange,
  options,
}: {
  label: string;
  hint?: string;
  value: string;
  onChange: (value: string) => void;
  options: Array<{ value: string; label: string }>;
}) {
  return (
    <label className="flex items-center justify-between gap-4">
      <span className="text-sm">
        {label}
        {hint ? <span className="ml-2 text-xs text-muted-foreground">{hint}</span> : null}
      </span>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="h-9 rounded-md border border-input bg-background px-3 text-sm"
      >
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </label>
  );
}

function ToggleRow({
  label,
  hint,
  checked,
  onChange,
}: {
  label: string;
  hint?: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}) {
  return (
    <label className="flex items-center justify-between gap-4">
      <span className="text-sm">
        {label}
        {hint ? <span className="ml-2 text-xs text-muted-foreground">{hint}</span> : null}
      </span>
      <input
        type="checkbox"
        role="switch"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="size-5 shrink-0 cursor-pointer accent-primary"
      />
    </label>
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
  const t = useT();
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
            {t.common.choose}
          </Button>
        ) : null}
      </div>
    </label>
  );
}
