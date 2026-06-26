using Messunsicherheit.Domain.Models;

namespace Messunsicherheit.Application.Analysis;

/// <summary>
/// Konzentrations-/Messbereich fuer die u(c)-Kurve. <see cref="Points"/> ist die
/// Anzahl der gleichmaessig zwischen <see cref="Min"/> und <see cref="Max"/>
/// (inklusive) verteilten Stuetzstellen.
/// </summary>
public sealed record UncertaintyCurveRange(double Min, double Max, int Points);

/// <summary>
/// Eine Stuetzstelle der u(c)-Kurve. Alle Werte stammen unveraendert aus der
/// vorhandenen Top-down-Auswertung der Engine an der Stuetzstelle
/// <see cref="X"/> (= measuredValue). Es wird keine GUM-/Monte-Carlo-Logik
/// ausgefuehrt.
/// </summary>
public sealed record UncertaintyCurvePoint(
    double X,
    double CombinedStandardUncertainty,
    double ExpandedUncertainty,
    double? RelativeUncertaintyPercent);

/// <summary>
/// Fachlich bestimmter Umschaltpunkt (Crossover) der Darstellung absolut/relativ,
/// abgeleitet aus dem konfigurierten <c>switchConcentration</c> des aktiven
/// Konzentrationsbereichs. Wird nur erzeugt, wenn fachlich eindeutig bestimmbar.
/// </summary>
public sealed record UncertaintyCurveCrossover(
    double X,
    double AbsoluteValue,
    double RelativeValue);

/// <summary>
/// Lesbarer Funktionsansatz der Kurve. Werte werden in der Engine aus den
/// Stuetzstellen abgeleitet, damit die UI keine fachliche Kurvenlogik
/// nachbilden muss.
/// </summary>
public sealed record UncertaintyCurveFunctionSummary(
    string AbsoluteExpression,
    string RelativeExpression,
    bool AbsoluteConstantAcrossRange,
    double? AbsoluteConstant,
    double? RelativeNumeratorPercent);

/// <summary>
/// Ergebnis der u(c)-Kurvenauswertung. Reine Top-down-Auswertung ueber
/// Stuetzstellen; die Engine berechnet, die UI visualisiert nur.
/// <see cref="Crossover"/> ist optional und fehlt, wenn kein fachlich
/// eindeutiger Crossover bestimmbar ist (transparent ueber <see cref="Warnings"/>).
/// </summary>
public sealed record UncertaintyCurveResult(
    string ProfileId,
    string ProfileVersion,
    string Unit,
    IReadOnlyList<UncertaintyCurvePoint> Points,
    UncertaintyCurveCrossover? Crossover,
    UncertaintyCurveFunctionSummary FunctionSummary,
    IReadOnlyList<DomainWarning> Warnings);
