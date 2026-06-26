import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useDescribeProfile } from "@/shared/hooks/use-describe-profile";
import { tokenLabel, useT } from "@/shared/i18n";

/**
 * Diagnose-Karte „Aktives Profil": zeigt die rein beschreibenden Profil-
 * Metadaten aus dem Engine-Endpunkt profiles:describe. Fehlt der Endpunkt
 * (aeltere Engine), wird ein Hinweis gezeigt — die statischen Hilfetexte der
 * UI bleiben Fallback. Keine Berechnung, keine Formelinterpretation.
 */
export function ActiveProfileCard() {
  const t = useT();
  const { data, isError } = useDescribeProfile();
  const formatTokens = (tokens: string[]) => tokens.map((token) => tokenLabel(t, token)).join(", ");
  const methodKindLabel = data
    ? (t.methodKind.values[data.methodKind as keyof typeof t.methodKind.values] ?? data.methodKind)
    : "";

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-sm">{t.settings.diagnostics}</CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        <h3 className="text-sm font-medium">{t.settings.activeProfile}</h3>
        {data ? (
          <>
            <p className="text-xs text-muted-foreground">{t.settings.activeProfileHint}</p>
            <dl className="grid gap-x-4 gap-y-1 text-sm sm:grid-cols-[12rem_1fr]">
              <Row label={data.profileName} value={data.profileId} />
              <Row label={t.settings.profileVersion} value={data.version} />
              <Row label={t.settings.profileMethodKind} value={methodKindLabel} />
              <Row
                label={t.settings.profilePrecisionModes}
                value={formatTokens(data.supportedPrecisionModes)}
              />
              <Row label={t.settings.profileBiasModes} value={formatTokens(data.supportedBiasModes)} />
              <Row
                label={t.settings.profileCorrectionModes}
                value={formatTokens(data.supportedCorrectionModes)}
              />
              <Row
                label={t.settings.profileFormulaCount}
                value={String(data.formulaMetadata.length)}
              />
            </dl>
          </>
        ) : (
          <p
            className="text-xs text-muted-foreground"
            // Solange der Endpunkt nicht erreichbar ist (oder noch laedt) bleibt der
            // statische Fallback massgeblich; im Fehlerfall der explizite Hinweis.
            role={isError ? "status" : undefined}
          >
            {t.settings.activeProfileUnavailable}
          </p>
        )}
      </CardContent>
    </Card>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="contents">
      <dt className="font-medium text-foreground">{label}</dt>
      <dd className="text-muted-foreground">{value}</dd>
    </div>
  );
}
