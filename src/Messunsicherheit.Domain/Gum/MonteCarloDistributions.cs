namespace Messunsicherheit.Domain.Gum;

/// <summary>
/// Stichprobenziehung der in Welle 3 unterstuetzten Verteilungen (JCGM 101 §5):
/// <c>Normal</c>, <c>Rectangular</c>, <c>Triangular</c>, <c>UShaped</c>. Jede
/// Verteilung wird um den Schaetzwert <c>x</c> mit der gegebenen
/// Standardunsicherheit <c>u</c> gezogen (Halbbreite aus dem jeweiligen Divisor:
/// √3, √6, √2). <c>Empirical</c>/<c>Custom</c> sind NICHT unterstuetzt.
/// </summary>
public static class MonteCarloDistributions
{
    private static readonly double Sqrt2 = Math.Sqrt(2.0);
    private static readonly double Sqrt3 = Math.Sqrt(3.0);
    private static readonly double Sqrt6 = Math.Sqrt(6.0);

    /// <summary>Geschlossener Katalog der in Welle 3 unterstuetzten Verteilungen.</summary>
    public static readonly IReadOnlySet<string> Supported =
        new HashSet<string>(StringComparer.OrdinalIgnoreCase)
        {
            "Normal", "Rectangular", "Triangular", "UShaped"
        };

    public static bool IsSupported(string? distribution) =>
        distribution is not null && Supported.Contains(distribution.Trim());

    /// <summary>
    /// Zieht einen Stichprobenwert fuer eine Eingangsgroesse. <paramref name="u"/>
    /// ist die Standardunsicherheit; die Halbbreite folgt aus dem Divisor der
    /// Verteilung. Unbekannte Verteilungen werfen <see cref="MonteCarloException"/>.
    /// </summary>
    public static double Sample(string? distribution, double x, double u, Rng rng)
    {
        var key = (distribution ?? "").Trim();
        switch (key.ToLowerInvariant())
        {
            case "normal":
                return x + u * rng.NextGaussian();
            case "rectangular":
            {
                var a = u * Sqrt3; // u = a/√3
                return x + a * (2.0 * rng.NextDouble() - 1.0);
            }
            case "triangular":
            {
                var a = u * Sqrt6; // u = a/√6 ; Summe zweier U(0,1) - 1 ~ Dreieck [-1,1]
                return x + a * (rng.NextDouble() + rng.NextDouble() - 1.0);
            }
            case "ushaped":
            {
                var a = u * Sqrt2; // u = a/√2 ; Arcsin: a·sin(2π·U)
                return x + a * Math.Sin(2.0 * Math.PI * rng.NextDouble());
            }
            default:
                throw new MonteCarloException(
                    MonteCarloErrorCodes.DistributionUnsupported,
                    $"Verteilung '{distribution}' wird fuer Monte-Carlo (Welle 3) nicht unterstuetzt.");
        }
    }
}
