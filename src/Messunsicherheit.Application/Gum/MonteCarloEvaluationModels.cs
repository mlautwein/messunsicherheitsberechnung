using Messunsicherheit.Domain.Gum;
using Messunsicherheit.Domain.Models;

namespace Messunsicherheit.Application.Gum;

/// <summary>95-%-Ueberdeckungsintervall (probabilistisch symmetrisch: Quantile 2,5 % / 97,5 %).</summary>
public sealed record MonteCarloCoverageInterval(double Lower, double Upper);

/// <summary>
/// Ergebnis der Monte-Carlo-Auswertung (JCGM 101, Welle 3). Reines
/// Anwendungs-Ergebnis ohne Transport-/UI-Bezug. Erweiterte Unsicherheit = halbe
/// Breite des 95-%-Ueberdeckungsintervalls.
/// </summary>
public sealed record MonteCarloEvaluation(
    GumMeasurandResult Measurand,
    double Mean,
    double StandardUncertainty,
    double ExpandedUncertainty,
    MonteCarloCoverageInterval CoverageInterval95,
    double Quantile2_5,
    double Quantile97_5,
    int SampleCount,
    long Seed,
    string Equation,
    IReadOnlyList<MonteCarloHistogramBin> Histogram,
    IReadOnlyList<DomainWarning> Warnings);
