namespace Messunsicherheit.Domain.Gum;

/// <summary>Ein Histogramm-Balken der Ausgabeverteilung [LowerBound, UpperBound).</summary>
public sealed record MonteCarloHistogramBin(double LowerBound, double UpperBound, int Frequency);

/// <summary>
/// Rohergebnis eines Monte-Carlo-Laufs (reine Statistik der Ausgabeverteilung,
/// ohne Modell-Metadaten). Erweiterte Unsicherheit = halbe Breite des
/// 95-%-Ueberdeckungsintervalls (probabilistisch symmetrisch, JCGM 101 §7.7).
/// </summary>
public sealed record MonteCarloOutcome(
    double Mean,
    double StandardUncertainty,
    double ExpandedUncertainty,
    double Quantile2_5,
    double Quantile97_5,
    int SampleCount,
    long Seed,
    IReadOnlyList<MonteCarloHistogramBin> Histogram);
