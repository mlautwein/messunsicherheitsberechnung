using System.Globalization;
using Messunsicherheit.Domain.Models;

namespace Messunsicherheit.Domain.Formulas;

public interface IFormula<TInput, TOutput>
{
    string Id { get; }
    FormulaCalculationResult<TOutput> Calculate(TInput input, FormulaCalculationContext context);
}

public sealed record FormulaCalculationContext
{
    public CalculationProfile Profile { get; init; } = new();
    public string StepId { get; init; } = "";
    public string Unit { get; init; } = "";

    public FormulaDefinition Formula(string formulaId) => Profile.FindFormula(formulaId);

    public double Round(double value, int digits)
    {
        return Math.Round(value, digits, Profile.Rounding.MidpointRounding);
    }

    public string Format(double value, string? unit = null)
    {
        var resolvedUnit = unit ?? Unit;
        var suffix = string.IsNullOrWhiteSpace(resolvedUnit) ? "" : $" {resolvedUnit}";
        return $"{FormatInvariant(value)}{suffix}";
    }

    public string FormatInvariant(double value)
    {
        return value.ToString("G12", CultureInfo.InvariantCulture);
    }
}

public sealed record FormulaCalculationResult<TOutput>
{
    public TOutput Output { get; init; } = default!;
    public CalculationTraceEntry AuditTrail { get; init; } = new();
    public IReadOnlyList<DomainWarning> Warnings { get; init; } = [];
}

public sealed record FormulaQuantity
{
    public double Value { get; init; }
    public string Unit { get; init; } = "";
    public UncertaintyPresentation Kind { get; init; } = UncertaintyPresentation.Absolute;
    public string Rounding { get; init; } = "";
    public IReadOnlyList<DomainWarning> Warnings { get; init; } = [];
}

public static class FormulaTrace
{
    public static CalculationTraceEntry Create(
        FormulaCalculationContext context,
        string formulaId,
        IReadOnlyDictionary<string, string> inputs,
        IReadOnlyDictionary<string, string> intermediateResults,
        string output,
        string unit,
        IReadOnlyList<DomainWarning>? warnings = null)
    {
        var formula = context.Formula(formulaId);
        return new CalculationTraceEntry
        {
            StepId = context.StepId,
            FormulaId = formula.Id,
            FormulaName = formula.Name,
            SourceReference = formula.Source,
            Inputs = inputs,
            IntermediateResults = intermediateResults,
            Output = output,
            Unit = unit,
            Rounding = formula.Rounding,
            Conditions = formula.Conditions,
            Warnings = warnings ?? []
        };
    }
}
