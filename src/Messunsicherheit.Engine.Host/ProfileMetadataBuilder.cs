using System.Globalization;
using Messunsicherheit.Domain.Formulas;
using Messunsicherheit.Domain.Models;

namespace Messunsicherheit.Engine.Host;

/// <summary>
/// Leitet rein beschreibende Profil-Metadaten aus einem geladenen
/// <see cref="CalculationProfile"/> ab (Endpunkt <c>profiles:describe</c>).
///
/// Bewusste Abgrenzungen:
///  - Aendert KEINE Rechenlogik und KEINE Formelstrategie.
///  - Interpretiert KEINE Formelausdruecke (die <c>expression</c> wird nur
///    durchgereicht, nie geparst).
///  - Die Engine bleibt alleinige Quelle dieser Metadaten; die UI nutzt sie
///    additiv mit statischem Fallback.
///
/// Die unterstuetzten Modi stammen direkt aus den Domain-Enums (gleiche Quelle
/// wie die Schema-Enums), die Formel-Metadaten direkt aus den Profil-Formeln.
/// </summary>
public static class ProfileMetadataBuilder
{
    public static DescribeProfileResponse Build(CalculationProfile profile)
    {
        ArgumentNullException.ThrowIfNull(profile);

        return new DescribeProfileResponse(
            ProfileId: profile.Id,
            ProfileName: profile.DisplayName,
            Version: ResolveVersion(profile),
            // Der methodische Ansatz eines neuen Projekts mit diesem Profil
            // (ISO 11352 = Top-Down). Aus dem Domain-Default abgeleitet.
            MethodKind: new UncertaintyProject().MethodKind,
            SupportedPrecisionModes: Enum.GetNames<PrecisionDataMode>(),
            SupportedBiasModes: Enum.GetNames<BiasDataMode>(),
            SupportedCorrectionModes: Enum.GetNames<BiasCorrectionMode>(),
            RequiredInputs: BuildRequiredInputs(profile),
            OptionalInputs: BuildOptionalInputs(profile),
            FieldDescriptions: BuildFieldDescriptions(profile),
            WarningCodeDescriptions: WarningCodeDescriptions,
            FormulaMetadata: profile.Formulas.Select(ToFormulaMetadata).ToList());
    }

    /// <summary>
    /// Profilversion, abgeleitet aus den Formelversionen (eine einheitliche
    /// Version wird direkt uebernommen, mehrere werden stabil sortiert
    /// verbunden). Ohne Formeln dient das Inkrafttretedatum als Fallback.
    /// </summary>
    private static string ResolveVersion(CalculationProfile profile)
    {
        var versions = profile.Formulas
            .Select(formula => formula.Version)
            .Where(version => !string.IsNullOrWhiteSpace(version))
            .Distinct(StringComparer.Ordinal)
            .OrderBy(version => version, StringComparer.Ordinal)
            .ToList();

        return versions.Count switch
        {
            0 => profile.EffectiveFrom.ToString("yyyy-MM-dd", CultureInfo.InvariantCulture),
            1 => versions[0],
            _ => string.Join(", ", versions)
        };
    }

    private static IReadOnlyList<ProfileFieldDescriptor> BuildRequiredInputs(CalculationProfile profile) => new[]
    {
        new ProfileFieldDescriptor(
            "calculationProfileId", "Berechnungsprofil",
            "ID des aktiven Profils; legt Formeln, Mindestanzahlen und Erweiterungsfaktor fest."),
        new ProfileFieldDescriptor(
            "method", "Messverfahren",
            "Verfahrensname, Parameter, Matrix und Ergebniseinheit der Methode."),
        new ProfileFieldDescriptor(
            "method.unit", "Ergebniseinheit",
            "Einheit des Messergebnisses; alle Unsicherheitsanteile muessen in dieser Einheit vorliegen.",
            "Ergebniseinheit"),
        new ProfileFieldDescriptor(
            "precisionData", "Praezisionsdaten",
            $"Wiederholdaten zur Schaetzung der Streuung. Das Profil empfiehlt mindestens {profile.MinimumPrecisionReplicates} Werte.",
            "Ergebniseinheit"),
        new ProfileFieldDescriptor(
            "resultContext.measuredValue", "Messwert",
            "Gemessener Ergebniswert, auf den sich die Unsicherheit bezieht.",
            "Ergebniseinheit"),
    };

    private static IReadOnlyList<ProfileFieldDescriptor> BuildOptionalInputs(CalculationProfile profile) => new[]
    {
        new ProfileFieldDescriptor(
            "biasData", "Bias-/Richtigkeitsdaten",
            $"Referenzmessungen zur Schaetzung der Richtigkeit. Bei aktiver Bias-Schaetzung empfiehlt das Profil mindestens {profile.MinimumBiasReplicates} Werte.",
            "Ergebniseinheit"),
        new ProfileFieldDescriptor(
            "additionalComponents", "Zusaetzliche Unsicherheitsanteile",
            "Weitere Standardunsicherheiten, die quadratisch in die Kombination eingehen.",
            "Ergebniseinheit"),
        new ProfileFieldDescriptor(
            "method.calibrationRange", "Kalibrierbereich",
            "Optionaler Arbeitsbereich der Kalibrierfunktion fuer Bereichswarnungen."),
        new ProfileFieldDescriptor(
            "method.concentrationRanges", "Konzentrationsbereiche",
            "Optionale Bereiche mit eigener Darstellungswahl (absolut/relativ)."),
        new ProfileFieldDescriptor(
            "resultContext.correctedValue", "Korrigierter Wert",
            "Optionaler bias-korrigierter Ergebniswert.",
            "Ergebniseinheit"),
        new ProfileFieldDescriptor(
            "resultContext.reportingLimit", "Bestimmungsgrenze",
            "Optionale Berichtsgrenze fuer die Grenzwertbetrachtung.",
            "Ergebniseinheit"),
    };

    /// <summary>
    /// Feldbezogene Hilfetexte als Schluessel/Wert-Karte. Vereint die
    /// Pflicht-/Optionalfelder mit profilbezogenen Kennwerten (k, Mindestanzahlen,
    /// Default-Darstellung). Reine UI-Hilfe, ohne Einfluss auf die Berechnung.
    /// </summary>
    private static IReadOnlyDictionary<string, string> BuildFieldDescriptions(CalculationProfile profile)
    {
        var map = new Dictionary<string, string>(StringComparer.Ordinal);

        foreach (var descriptor in BuildRequiredInputs(profile).Concat(BuildOptionalInputs(profile)))
        {
            map[descriptor.Key] = descriptor.Description;
        }

        var k = profile.CoverageFactor.ToString(CultureInfo.InvariantCulture);
        map["coverageFactor"] =
            $"Erweiterungsfaktor k = {k} aus dem Profil; skaliert die kombinierte Standardunsicherheit zur erweiterten Unsicherheit.";
        map["defaultPresentation"] =
            $"Standard-Darstellung des Profils ({profile.DefaultPresentation}): absolute Einheit oder relative Prozentangabe.";
        map["minimumPrecisionReplicates"] =
            $"Vom Profil empfohlene Mindestanzahl an Praezisionswerten ({profile.MinimumPrecisionReplicates}).";
        map["minimumBiasReplicates"] =
            $"Vom Profil empfohlene Mindestanzahl an Biaswerten ({profile.MinimumBiasReplicates}).";

        return map;
    }

    /// <summary>
    /// Stabile Bedeutungen der vom Rechenkern emittierten Warncodes. Die Codes
    /// stammen aus <see cref="UncertaintyCalculator"/> und den Formelstrategien;
    /// die Texte sind beschreibend und beeinflussen die Berechnung nicht.
    /// </summary>
    public static readonly IReadOnlyDictionary<string, string> WarningCodeDescriptions =
        new Dictionary<string, string>(StringComparer.Ordinal)
        {
            ["precision.too-few-values"] =
                "Die Praezisionsdaten enthalten weniger Werte als das Profil empfiehlt; die Schaetzung bleibt gueltig, ist aber unsicherer.",
            ["precision.invalid-data"] =
                "Die Praezisionsdaten konnten nicht ausgewertet werden (z. B. zu wenige oder ungueltige Werte).",
            ["precision.range-factor-missing"] =
                "Fuer eine Wiederholzahl fehlt der d2-Spannweitenfaktor im Profil; diese Spannweite kann nicht beruecksichtigt werden.",
            ["bias.no-data"] =
                "Es liegen keine Bias-/Richtigkeitsdaten vor; die Bias-Komponente wird mit 0 angesetzt.",
            ["bias.too-few-values"] =
                "Die Biasdaten enthalten weniger Werte als das Profil empfiehlt; die Bias-Schaetzung ist unsicherer.",
            ["bias.invalid-data"] =
                "Die Biasdaten konnten nicht ausgewertet werden (z. B. fehlender Referenzwert oder ungueltige Messwerte).",
            ["additional.negative-uncertainty"] =
                "Ein zusaetzlicher Unsicherheitsanteil ist negativ; Standardunsicherheiten muessen groesser oder gleich 0 sein.",
            ["additional.unit-mismatch"] =
                "Ein zusaetzlicher Unsicherheitsanteil nutzt eine andere Einheit als das Ergebnis; die Anteile sind so nicht kombinierbar.",
            ["range.no-concentration-range"] =
                "Das Ergebnis liegt in keinem konfigurierten Konzentrationsbereich; der Profil-Default wird verwendet.",
            ["range.outside-calibration"] =
                "Das Ergebnis liegt ausserhalb des Kennlinien-/Funktionsbereichs der Methode.",
            ["range.near-edge"] =
                "Das Ergebnis liegt nahe am Rand eines Konzentrationsbereichs; die Bereichszuordnung ist grenzwertig.",
            ["limit.inside-uncertainty-interval"] =
                "Ein Grenzwert liegt innerhalb des erweiterten Unsicherheitsintervalls; eine Konformitaetsaussage ist nicht eindeutig.",
            ["relative.undefined-zero-result"] =
                "Die relative Unsicherheit ist fuer einen Ergebniswert von 0 nicht definiert.",
        };

    private static ProfileFormulaMetadata ToFormulaMetadata(FormulaDefinition formula) =>
        new(
            formula.Id,
            formula.Version,
            formula.Name,
            formula.Expression,
            formula.Description,
            formula.Inputs.Select(ToParameter).ToList(),
            formula.Intermediates.Select(ToParameter).ToList(),
            formula.Outputs.Select(ToParameter).ToList(),
            formula.Source,
            formula.Conditions,
            formula.Rounding);

    private static ProfileFormulaParameter ToParameter(FormulaParameterDefinition parameter) =>
        new(parameter.Name, parameter.Symbol, parameter.UnitRole, parameter.Description);
}
