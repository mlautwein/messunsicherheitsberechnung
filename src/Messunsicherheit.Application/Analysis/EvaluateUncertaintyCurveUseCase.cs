using Messunsicherheit.Application.Analysis;
using Messunsicherheit.Application.Ports;
using Messunsicherheit.Domain.Formulas;
using Messunsicherheit.Domain.Models;
using Messunsicherheit.Domain.Services;
using System.Globalization;

namespace Messunsicherheit.Application.UseCases;

/// <summary>
/// Wertet die Messunsicherheit ueber einen Konzentrations-/Messbereich aus
/// (u(c)-Kurve). Es wird AUSSCHLIESSLICH die vorhandene Top-down-Berechnung
/// (<see cref="IUncertaintyCalculator"/>) an gleichmaessig verteilten
/// Stuetzstellen wiederverwendet. Es entsteht keine neue Rechen-Semantik und
/// keine GUM-/Monte-Carlo-Logik; bestehende <c>calculate</c>-Ergebnisse bleiben
/// unveraendert.
///
/// Pro Stuetzstelle wird nur der Messwert (<c>resultContext.measuredValue</c>)
/// gesetzt und ein evtl. fest hinterlegter <c>correctedValue</c> geleert, damit
/// die Stuetzstelle den Bereich tatsaechlich abfaehrt. Alle uebrigen
/// Projektdaten (Praezision, Bias, Zusatzkomponenten, Profil) bleiben gleich.
/// </summary>
public sealed class EvaluateUncertaintyCurveUseCase
{
    /// <summary>Obergrenze fuer Stuetzstellen, um unbeabsichtigt grosse Anfragen abzufangen.</summary>
    public const int MaxPoints = 1000;

    private readonly ICalculationProfileRepository _profiles;
    private readonly IUncertaintyCalculator _calculator;

    public EvaluateUncertaintyCurveUseCase(ICalculationProfileRepository profiles, IUncertaintyCalculator calculator)
    {
        _profiles = profiles;
        _calculator = calculator;
    }

    public async Task<UncertaintyCurveResult> ExecuteAsync(
        UncertaintyProject project,
        UncertaintyCurveRange range,
        CancellationToken cancellationToken = default)
    {
        ArgumentNullException.ThrowIfNull(project);
        ArgumentNullException.ThrowIfNull(range);
        ValidateRange(range);

        var profile = await _profiles.LoadAsync(project.CalculationProfileId, cancellationToken);
        var profileVersion = ProfileVersionResolver.Resolve(profile);

        var points = new List<UncertaintyCurvePoint>(range.Points);
        var seenWarningCodes = new HashSet<string>(StringComparer.Ordinal);
        var warnings = new List<DomainWarning>();
        var unit = "";

        for (var i = 0; i < range.Points; i++)
        {
            cancellationToken.ThrowIfCancellationRequested();

            var x = range.Min + ((range.Max - range.Min) * i / (range.Points - 1));
            var result = CalculateAt(project, profile, x);
            unit = result.Unit;

            points.Add(new UncertaintyCurvePoint(
                x,
                result.CombinedStandardUncertainty,
                result.ExpandedUncertainty,
                result.RelativeUncertaintyPercent));

            CollectDistinctWarnings(result.Warnings, seenWarningCodes, warnings);
        }

        var crossover = ResolveCrossover(project, profile, range, seenWarningCodes, warnings);
        if (crossover is null)
        {
            warnings.Add(new DomainWarning
            {
                Code = "curve.crossover-undetermined",
                Severity = WarningSeverity.Info,
                Message = "Kein fachlich eindeutiger Crossover-Punkt im angefragten Bereich bestimmbar "
                    + "(kein switchConcentration konfiguriert oder ausserhalb des Bereichs)."
            });
        }

        return new UncertaintyCurveResult(
            profile.Id,
            profileVersion,
            unit,
            points,
            crossover,
            BuildFunctionSummary(points),
            warnings);
    }

    private UncertaintyResult CalculateAt(
        UncertaintyProject project,
        CalculationProfile profile,
        double x)
    {
        // Nur den Messwert an der Stuetzstelle setzen; correctedValue leeren, damit
        // der berichtete Wert dem Bereich folgt. Keine Aenderung an Eingabedaten,
        // Profil oder Rechenkern.
        var probe = project with
        {
            ResultContext = project.ResultContext with
            {
                MeasuredValue = x,
                CorrectedValue = null
            }
        };
        return _calculator.Calculate(probe, profile);
    }

    /// <summary>
    /// Bestimmt den Crossover fachlich aus dem konfigurierten
    /// <c>switchConcentration</c> des ersten passenden Konzentrationsbereichs,
    /// sofern dieser im angefragten Bereich liegt und an dieser Stelle eine
    /// relative Unsicherheit definiert ist. Andernfalls <c>null</c>.
    /// </summary>
    private UncertaintyCurveCrossover? ResolveCrossover(
        UncertaintyProject project,
        CalculationProfile profile,
        UncertaintyCurveRange range,
        HashSet<string> seenWarningCodes,
        List<DomainWarning> warnings)
    {
        var switchRange = project.Method.ConcentrationRanges.FirstOrDefault(r =>
            r.SwitchConcentration is double s && s >= range.Min && s <= range.Max);

        if (switchRange?.SwitchConcentration is not double switchX)
        {
            return null;
        }

        var result = CalculateAt(project, profile, switchX);
        CollectDistinctWarnings(result.Warnings, seenWarningCodes, warnings);

        // Ohne definierte relative Unsicherheit (z. B. Ergebniswert 0) ist der
        // Crossover fachlich nicht sauber bestimmbar.
        if (result.RelativeUncertaintyPercent is not double relative)
        {
            return null;
        }

        return new UncertaintyCurveCrossover(switchX, result.ExpandedUncertainty, relative);
    }

    private static void CollectDistinctWarnings(
        IReadOnlyList<DomainWarning> source,
        HashSet<string> seenCodes,
        List<DomainWarning> target)
    {
        foreach (var warning in source)
        {
            if (seenCodes.Add(warning.Code))
            {
                target.Add(warning);
            }
        }
    }

    private static UncertaintyCurveFunctionSummary BuildFunctionSummary(IReadOnlyList<UncertaintyCurvePoint> points)
    {
        if (points.Count == 0)
        {
            return new UncertaintyCurveFunctionSummary(
                "U_abs(c) = U(c)",
                "U_rel(c) = 100 * U_abs(c) / c",
                AbsoluteConstantAcrossRange: false,
                AbsoluteConstant: null,
                RelativeNumeratorPercent: null);
        }

        var firstAbsolute = points[0].ExpandedUncertainty;
        var absoluteConstant = points.All(p => NearlyEqual(p.ExpandedUncertainty, firstAbsolute));
        var relativeNumerator = absoluteConstant && double.IsFinite(firstAbsolute)
            ? firstAbsolute * 100.0
            : (double?)null;

        return new UncertaintyCurveFunctionSummary(
            absoluteConstant
                ? $"U_abs(c) = {FormatInvariant(firstAbsolute)}"
                : "U_abs(c) = U(c)",
            relativeNumerator is double numerator
                ? $"U_rel(c) = {FormatInvariant(numerator)} / c"
                : "U_rel(c) = 100 * U_abs(c) / c",
            absoluteConstant,
            absoluteConstant ? firstAbsolute : null,
            relativeNumerator);
    }

    private static bool NearlyEqual(double left, double right)
    {
        var scale = Math.Max(1.0, Math.Max(Math.Abs(left), Math.Abs(right)));
        return Math.Abs(left - right) <= scale * 1e-9;
    }

    private static string FormatInvariant(double value) =>
        value.ToString("G12", CultureInfo.InvariantCulture);

    private static void ValidateRange(UncertaintyCurveRange range)
    {
        if (!double.IsFinite(range.Min) || !double.IsFinite(range.Max))
        {
            throw new ArgumentException("Bereichsgrenzen muessen endliche Zahlen sein.", nameof(range));
        }
        if (range.Min >= range.Max)
        {
            throw new ArgumentException("Bereich erfordert min < max.", nameof(range));
        }
        if (range.Points < 2)
        {
            throw new ArgumentException("Bereich erfordert mindestens 2 Stuetzstellen.", nameof(range));
        }
        if (range.Points > MaxPoints)
        {
            throw new ArgumentException($"Bereich erlaubt hoechstens {MaxPoints} Stuetzstellen.", nameof(range));
        }
    }
}
