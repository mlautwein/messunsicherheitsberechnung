using System.Globalization;
using Messunsicherheit.Domain.Formulas;

namespace Messunsicherheit.Application.Analysis;

/// <summary>
/// Leitet eine einheitliche Profilversion aus den Formelversionen ab (eine
/// einheitliche Version wird direkt uebernommen, mehrere werden stabil sortiert
/// verbunden; ohne Formeln dient das Inkrafttretedatum als Fallback).
///
/// Bewusst dieselbe Ableitung wie im beschreibenden Endpunkt
/// <c>profiles:describe</c> (ProfileMetadataBuilder), damit u(c)-Kurve und
/// Profilbeschreibung dieselbe Version melden. Reine Metadaten-Ableitung — keine
/// Berechnung, keine Formelinterpretation.
/// </summary>
public static class ProfileVersionResolver
{
    public static string Resolve(CalculationProfile profile)
    {
        ArgumentNullException.ThrowIfNull(profile);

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
}
