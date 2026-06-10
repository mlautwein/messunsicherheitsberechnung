namespace Messunsicherheit.Domain.Models;

public sealed record MeasurementMethod
{
    public string MethodName { get; init; } = "";
    public string Parameter { get; init; } = "";
    public string Matrix { get; init; } = "";
    public string Unit { get; init; } = "";
    public NumericRange? CalibrationRange { get; init; }
    public IReadOnlyList<ConcentrationRange> ConcentrationRanges { get; init; } = [];
    public UncertaintyMode UncertaintyMode { get; init; } = UncertaintyMode.Auto;
}

public sealed record NumericRange
{
    public double Lower { get; init; }
    public double Upper { get; init; }
    public string Unit { get; init; } = "";

    public bool Contains(double value) => value >= Lower && value <= Upper;
    public double Width => Upper - Lower;
}

public sealed record ConcentrationRange
{
    public string Name { get; init; } = "";
    public double Lower { get; init; }
    public double Upper { get; init; }
    public string Unit { get; init; } = "";
    public UncertaintyPresentation UncertaintyPresentation { get; init; } = UncertaintyPresentation.Relative;
    public double? SwitchConcentration { get; init; }
    public string Notes { get; init; } = "";

    public bool Contains(double value) => value >= Lower && value <= Upper;
    public double Width => Upper - Lower;
}

