namespace Messunsicherheit.Domain.Models;

public sealed record PrecisionDataSet
{
    public PrecisionDataMode Mode { get; init; } = PrecisionDataMode.Replicates;
    public IReadOnlyList<double> Replicates { get; init; } = [];
    public IReadOnlyList<PrecisionGroup> Groups { get; init; } = [];
    public IReadOnlyList<RangeObservation> Ranges { get; init; } = [];
    public bool CoversWholeAnalyticalProcess { get; init; } = true;
    public string Unit { get; init; } = "";
}

public sealed record PrecisionGroup
{
    public string Name { get; init; } = "";
    public IReadOnlyList<double> Values { get; init; } = [];
}

public sealed record RangeObservation
{
    public string Name { get; init; } = "";
    public double Range { get; init; }
    public int ReplicateCount { get; init; }
}

public sealed record BiasDataSet
{
    public BiasDataMode Mode { get; init; } = BiasDataMode.None;
    public BiasCorrectionMode CorrectionMode { get; init; } = BiasCorrectionMode.NoCorrection;
    public IReadOnlyList<ReferenceMeasurement> References { get; init; } = [];
    public string Unit { get; init; } = "";
}

public sealed record ReferenceMeasurement
{
    public string Name { get; init; } = "";
    public IReadOnlyList<double> ObservedValues { get; init; } = [];
    public double ReferenceValue { get; init; }
    public double ReferenceStandardUncertainty { get; init; }
    public string Unit { get; init; } = "";
}

public sealed record AdditionalUncertaintyComponent
{
    public string Name { get; init; } = "";
    public double StandardUncertainty { get; init; }
    public string Unit { get; init; } = "";
    public string Distribution { get; init; } = "";
    public double? Divisor { get; init; }
    public double? DegreesOfFreedom { get; init; }
    public string Source { get; init; } = "";
}

public sealed record ResultContext
{
    public double MeasuredValue { get; init; }
    public double? CorrectedValue { get; init; }
    public string Unit { get; init; } = "";
    public double? ReportingLimit { get; init; }
    public int DecimalPlaces { get; init; }
}
