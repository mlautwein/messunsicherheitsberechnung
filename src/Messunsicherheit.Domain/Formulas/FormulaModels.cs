using Messunsicherheit.Domain.Models;

namespace Messunsicherheit.Domain.Formulas;

public sealed record SampleStandardDeviationInput(IReadOnlyList<double> Values);

public sealed record PooledStandardDeviationInput(IReadOnlyList<PrecisionGroup> Groups);

public sealed record RangeStandardDeviationInput(IReadOnlyList<RangeObservation> Ranges);

public sealed record SingleReferenceBiasInput(ReferenceMeasurement Reference);

public sealed record MultipleReferenceBiasInput(IReadOnlyList<ReferenceMeasurement> References);

public sealed record CombinedStandardUncertaintyInput(
    double PrecisionStandardUncertainty,
    double BiasStandardUncertainty,
    IReadOnlyList<double> AdditionalStandardUncertainties);

public sealed record ResidualStandardUncertaintyInput(
    double PrecisionStandardUncertainty,
    double BiasResidualStandardUncertainty,
    IReadOnlyList<double> AdditionalStandardUncertainties);

public sealed record ExpandedUncertaintyInput(double StandardUncertainty, double CoverageFactor);

public sealed record RelativeUncertaintyInput(
    double ExpandedUncertainty,
    double ResultValue,
    UncertaintyPresentation SelectedPresentation);

public sealed record StandardUncertaintyEstimate
{
    public double StandardUncertainty { get; init; }
    public double? Mean { get; init; }
    public double? RelativeStandardUncertaintyPercent { get; init; }
    public string Unit { get; init; } = "";
}

public sealed record BiasEstimate
{
    public double StandardUncertainty { get; init; }
    public double ResidualStandardUncertainty { get; init; }
    public double ObservedBias { get; init; }
    public double? RelativeBiasPercent { get; init; }
    public string Unit { get; init; } = "";
}

public sealed record ExpandedUncertaintyEstimate
{
    public double ExpandedUncertainty { get; init; }
    public double CoverageFactor { get; init; }
    public string Unit { get; init; } = "";
}

public sealed record RelativeUncertaintyEstimate
{
    public double? RelativePercent { get; init; }
    public UncertaintyPresentation SelectedPresentation { get; init; }
    public string Unit { get; init; } = "%";
}

public sealed record AdditionalComponentsEstimate
{
    public IReadOnlyList<double> StandardUncertainties { get; init; } = [];
    public string Unit { get; init; } = "";
}

