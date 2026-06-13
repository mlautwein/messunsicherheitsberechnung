using Messunsicherheit.Domain.Formulas;

namespace Messunsicherheit.Domain.Models;

public sealed record UncertaintyResult
{
    public string CalculationProfileId { get; init; } = "";
    public UncertaintyMethodKind MethodKind { get; init; } = UncertaintyMethodKind.TopDown;
    public double PrecisionStandardUncertainty { get; init; }
    public double BiasStandardUncertainty { get; init; }
    public double BiasResidualStandardUncertainty { get; init; }
    public double CombinedStandardUncertainty { get; init; }
    public double ExpandedUncertainty { get; init; }
    public double? ResidualCombinedStandardUncertainty { get; init; }
    public double? ResidualExpandedUncertainty { get; init; }
    public double ReportedStandardUncertainty { get; init; }
    public double ReportedExpandedUncertainty { get; init; }
    public double AbsoluteUncertainty { get; init; }
    public double? RelativeUncertaintyPercent { get; init; }
    public UncertaintyPresentation SelectedPresentation { get; init; }
    public double ReportedValue { get; init; }
    public double? CorrectedResult { get; init; }
    public double CoverageFactor { get; init; }
    public string Unit { get; init; } = "";
    public string Rounding { get; init; } = "";
    public IReadOnlyList<DomainWarning> Warnings { get; init; } = [];
    public IReadOnlyList<CalculationTraceEntry> Trace { get; init; } = [];
}
