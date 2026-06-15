namespace Messunsicherheit.Domain.Models;

/// <summary>
/// Explizites GUM-Messmodell Y = f(X1..Xn) (additiv, optional).
///
/// GUM-Welle 1 (Vorbereitung): reines Datenmodell + Vertrag. Der Rechenkern
/// fuehrt damit KEINE GUF- und KEINE Monte-Carlo-Berechnung aus; ein Projekt
/// mit <see cref="MeasurementModel"/> bleibt rechnerisch <c>TopDown</c>, bis das
/// GUM-Modul (Welle 2+) aktiv ist. <see cref="Equation"/> ist ein rein
/// beschreibender Ausdruck und wird NICHT geparst oder ausgewertet.
/// </summary>
public sealed record MeasurementModel
{
    public string Id { get; init; } = "";
    public string Name { get; init; } = "";
    public string QuantitySymbol { get; init; } = "";
    public string QuantityName { get; init; } = "";
    public string OutputUnit { get; init; } = "";
    public string Equation { get; init; } = "";
    public IReadOnlyList<InputQuantity> InputQuantities { get; init; } = [];
    public IReadOnlyList<Correlation> Correlations { get; init; } = [];
    public MonteCarloSettings? MonteCarloSettings { get; init; }
}

/// <summary>
/// Eingangsgroesse Xi eines GUM-Messmodells. Verteilung, Divisor, Freiheitsgrade
/// und Sensitivitaetskoeffizient werden in Welle 1 nur gespeichert, nicht
/// ausgewertet.
/// </summary>
public sealed record InputQuantity
{
    public string Id { get; init; } = "";
    public string Symbol { get; init; } = "";
    public string Name { get; init; } = "";
    public string Unit { get; init; } = "";
    public double Estimate { get; init; }
    public double StandardUncertainty { get; init; }
    public UncertaintyType UncertaintyType { get; init; } = UncertaintyType.TypeB;
    public string Distribution { get; init; } = "";
    public double? Divisor { get; init; }
    public double? DegreesOfFreedom { get; init; }
    public double? SensitivityCoefficient { get; init; }
    public string Source { get; init; } = "";
    public string Description { get; init; } = "";
}

/// <summary>
/// Optionale Korrelation r(Xi, Xj) zwischen zwei Eingangsgroessen. Default-Zustand
/// unkorreliert (keine Eintraege). Welle 1 erfasst nur; keine Korrelationsrechnung.
/// </summary>
public sealed record Correlation
{
    public string LeftInputId { get; init; } = "";
    public string RightInputId { get; init; } = "";
    public double Coefficient { get; init; }
}

/// <summary>
/// Monte-Carlo-Laufparameter (JCGM 101). Welle 1: rein beschreibend/erfassend;
/// es wird KEINE Simulation ausgefuehrt. <see cref="Seed"/> wird gefuehrt, damit
/// spaetere Laeufe reproduzierbar sind.
/// </summary>
public sealed record MonteCarloSettings
{
    public int Runs { get; init; }
    public int Seed { get; init; }
    public double CoverageProbability { get; init; }
    public McIntervalType IntervalType { get; init; } = McIntervalType.Symmetric;
    public double? ConvergenceTolerance { get; init; }
    public int? MaxRuns { get; init; }
}
