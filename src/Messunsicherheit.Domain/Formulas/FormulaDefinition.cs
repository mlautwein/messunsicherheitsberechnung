using Messunsicherheit.Domain.Models;

namespace Messunsicherheit.Domain.Formulas;

public sealed record FormulaParameterDefinition
{
    public string Name { get; init; } = "";
    public string Symbol { get; init; } = "";
    public string UnitRole { get; init; } = "";
    public string Description { get; init; } = "";
}

public sealed record FormulaDefinition
{
    public string Id { get; init; } = "";
    public string Version { get; init; } = "";
    public string Name { get; init; } = "";
    public string Expression { get; init; } = "";
    public string Description { get; init; } = "";
    public IReadOnlyList<FormulaParameterDefinition> Inputs { get; init; } = [];
    public IReadOnlyList<FormulaParameterDefinition> Intermediates { get; init; } = [];
    public IReadOnlyList<FormulaParameterDefinition> Outputs { get; init; } = [];
    public string Source { get; init; } = "";
    public IReadOnlyList<string> Conditions { get; init; } = [];
    public string Rounding { get; init; } = "";
}

public sealed record CalculationProfile
{
    public string Id { get; init; } = "iso-11352-2025";
    public string DisplayName { get; init; } = "ISO 11352:2025";
    public string Basis { get; init; } = "";
    public DateOnly EffectiveFrom { get; init; } = new(2025, 9, 1);
    public int MinimumPrecisionReplicates { get; init; }
    public int MinimumBiasReplicates { get; init; }
    public double CoverageFactor { get; init; }
    public double RangeWarningFraction { get; init; }
    public UncertaintyPresentation DefaultPresentation { get; init; } = UncertaintyPresentation.Relative;
    public RoundingRule Rounding { get; init; } = new();
    public IReadOnlyDictionary<int, double> RangeFactors { get; init; } = new Dictionary<int, double>();
    public IReadOnlyList<FormulaDefinition> Formulas { get; init; } = [];

    public FormulaDefinition FindFormula(string id)
    {
        return Formulas.FirstOrDefault(formula => formula.Id == id)
            ?? new FormulaDefinition
            {
                Id = id,
                Version = "unconfigured",
                Name = id,
                Source = "Nicht konfiguriert",
                Description = "Diese Formel-ID ist im geladenen Profil nicht dokumentiert."
            };
    }
}

public sealed record RoundingRule
{
    public int StandardUncertaintyDigits { get; init; }
    public int RelativePercentDigits { get; init; }
    public int IntermediateDigits { get; init; }
    public MidpointRounding MidpointRounding { get; init; } = MidpointRounding.AwayFromZero;
}

