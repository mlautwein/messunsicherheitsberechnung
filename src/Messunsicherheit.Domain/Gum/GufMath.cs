namespace Messunsicherheit.Domain.Gum;

/// <summary>
/// Reine, deterministische GUF-Bausteine (Welle 2, Teil B+C): numerische
/// Sensitivitaeten ueber zentrale Differenzen, lineare Unsicherheitsfortpflanzung
/// und effektive Freiheitsgrade nach Welch-Satterthwaite. Keine symbolische
/// Differentiation, kein <c>eval</c>. Alle Funktionen sind seiteneffektfrei und
/// nur von ihren Eingaben abhaengig.
/// </summary>
public static class GufMath
{
    /// <summary>
    /// Standard-Coverage-Faktor (Welle 2): fest <c>k = 2</c> (≈ 95 % unter
    /// Normalitaetsannahme). Eine t-Tabellen-gestuetzte Wahl ist erst eine
    /// spaetere Ausbaustufe.
    /// </summary>
    public const double DefaultCoverageFactor = 2.0;

    /// <summary>
    /// Relative Schrittweite fuer die zentrale Differenz. Als Zweierpotenz
    /// gewaehlt (2^-20 ≈ 9.54e-7), damit der Schritt selbst exakt darstellbar ist
    /// und lineare Modelle den analytischen Koeffizienten bit-exakt liefern.
    /// </summary>
    private const int StepExponent = -20;

    /// <summary>
    /// Skalen-Mindestschwelle, damit der Schritt auch bei sehr kleinem
    /// |x| numerisch stabil bleibt (Schritt = max(|x|, 1) · 2^StepExponent).
    /// </summary>
    private const double MinScale = 1.0;

    /// <summary>
    /// Schrittweite der zentralen Differenz am Punkt <paramref name="x"/>:
    /// relativ zu |x| mit stabiler Mindestschwelle.
    /// </summary>
    public static double StepFor(double x) => Math.ScaleB(Math.Max(Math.Abs(x), MinScale), StepExponent);

    /// <summary>
    /// Numerischer Sensitivitaetskoeffizient c_i = ∂f/∂x_i am Punkt
    /// <paramref name="point"/> via zentraler Differenz
    /// <c>c_i = (f(x+h) − f(x−h)) / (2h)</c>. <paramref name="evaluate"/> wertet
    /// die Funktion fuer eine gegebene Belegung aus.
    /// </summary>
    public static double CentralDifference(
        Func<IReadOnlyDictionary<string, double>, double> evaluate,
        IReadOnlyDictionary<string, double> point,
        string symbol)
    {
        ArgumentNullException.ThrowIfNull(evaluate);
        ArgumentNullException.ThrowIfNull(point);

        var x = point[symbol];
        var h = StepFor(x);

        var plus = new Dictionary<string, double>(point, StringComparer.Ordinal) { [symbol] = x + h };
        var minus = new Dictionary<string, double>(point, StringComparer.Ordinal) { [symbol] = x - h };

        var fPlus = evaluate(plus);
        var fMinus = evaluate(minus);
        return (fPlus - fMinus) / (2.0 * h);
    }

    /// <summary>
    /// Kombinierte Standardunsicherheit u_c = sqrt(Σ (c_i · u_i)²) fuer
    /// unkorrelierte Eingangsgroessen (JCGM 100, Welle 2). <paramref name="terms"/>
    /// sind die Beitraege c_i · u_i (vorzeichenbehaftet zulaessig; es wird
    /// quadriert).
    /// </summary>
    public static double CombineStandardUncertainty(IEnumerable<double> terms)
    {
        ArgumentNullException.ThrowIfNull(terms);
        var sumSquares = 0.0;
        foreach (var t in terms)
        {
            sumSquares += t * t;
        }
        return Math.Sqrt(sumSquares);
    }

    /// <summary>
    /// Effektive Freiheitsgrade nach Welch-Satterthwaite:
    /// <c>ν_eff = u_c⁴ / Σ ((c_i·u_i)⁴ / ν_i)</c>. Beitraege ohne (endliche,
    /// positive) Freiheitsgrade gelten als ν_i → ∞ und fallen aus dem Nenner
    /// (Typ B). Liefert <c>null</c>, wenn kein Beitrag endliche Freiheitsgrade
    /// traegt oder der Nenner 0 ist (ν_eff nicht bestimmbar/unendlich).
    /// </summary>
    public static double? WelchSatterthwaite(
        double combinedStandardUncertainty,
        IReadOnlyList<(double Contribution, double? DegreesOfFreedom)> contributions)
    {
        ArgumentNullException.ThrowIfNull(contributions);

        var denominator = 0.0;
        var anyFinite = false;
        foreach (var (contribution, dof) in contributions)
        {
            if (dof is double v && double.IsFinite(v) && v > 0.0)
            {
                anyFinite = true;
                var c2 = contribution * contribution;
                denominator += (c2 * c2) / v;
            }
        }

        if (!anyFinite || denominator <= 0.0)
        {
            return null;
        }

        var uc2 = combinedStandardUncertainty * combinedStandardUncertainty;
        var numerator = uc2 * uc2;
        var nuEff = numerator / denominator;
        return double.IsFinite(nuEff) ? nuEff : null;
    }
}
