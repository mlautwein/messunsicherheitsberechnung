using Messunsicherheit.Domain.Models;

namespace Messunsicherheit.Application.Gum;

/// <summary>Ergebnisgroesse Y der GUF-Auswertung (Schaetzwert am Evaluierungspunkt).</summary>
public sealed record GumMeasurandResult(string Symbol, string Name, string Unit, double Value);

/// <summary>
/// Numerischer Sensitivitaetskoeffizient c_i = ∂f/∂x_i samt dem benutzten
/// Evaluierungspunkt x_i (Schaetzwert). Teil des Audit-Trace.
/// </summary>
public sealed record GumSensitivity(string Symbol, string Name, double SensitivityCoefficient, double EvaluationPoint);

/// <summary>
/// Eine Zeile des Unsicherheitsbudgets (Teil D). <see cref="VarianceSharePercent"/>
/// ist der prozentuale Varianzanteil; ueber alle Zeilen summieren sich die
/// Anteile zu 100 % (bei u_c &gt; 0).
/// </summary>
public sealed record GumBudgetLine(
    string Symbol,
    string Name,
    double StandardUncertainty,
    double SensitivityCoefficient,
    double Contribution,
    double VarianceContribution,
    double VarianceSharePercent);

/// <summary>
/// Ergebnis der GUF-Auswertung (JCGM 100, lineare Fortpflanzung). Reines
/// Anwendungs-Ergebnis ohne Transport-/UI-Bezug. <see cref="EffectiveDegreesOfFreedom"/>
/// ist optional (nur wenn ueber Welch-Satterthwaite bestimmbar).
/// </summary>
public sealed record GumEvaluation(
    GumMeasurandResult Measurand,
    double StandardUncertainty,
    double ExpandedUncertainty,
    double CoverageFactor,
    double? EffectiveDegreesOfFreedom,
    string Equation,
    IReadOnlyList<GumSensitivity> SensitivityCoefficients,
    IReadOnlyList<GumBudgetLine> UncertaintyBudget,
    IReadOnlyList<DomainWarning> Warnings);
