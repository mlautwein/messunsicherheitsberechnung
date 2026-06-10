using Messunsicherheit.Domain.Services;

namespace Messunsicherheit.Domain.Formulas.Strategies;

public sealed class SampleStandardDeviationFormula : IFormula<SampleStandardDeviationInput, StandardUncertaintyEstimate>
{
    public string Id => "precision.sample-standard-deviation";

    public FormulaCalculationResult<StandardUncertaintyEstimate> Calculate(
        SampleStandardDeviationInput input,
        FormulaCalculationContext context)
    {
        var mean = Statistics.Mean(input.Values);
        var standardDeviation = Statistics.SampleStandardDeviation(input.Values);
        double? relativePercent = mean == 0 ? null : standardDeviation / Math.Abs(mean) * 100.0;
        var output = new StandardUncertaintyEstimate
        {
            StandardUncertainty = standardDeviation,
            Mean = mean,
            RelativeStandardUncertaintyPercent = relativePercent,
            Unit = context.Unit
        };

        return new FormulaCalculationResult<StandardUncertaintyEstimate>
        {
            Output = output,
            AuditTrail = FormulaTrace.Create(
                context,
                Id,
                new Dictionary<string, string>
                {
                    ["values"] = string.Join("; ", input.Values.Select(context.FormatInvariant))
                },
                new Dictionary<string, string>
                {
                    ["mean"] = context.Format(mean),
                    ["relativeStandardUncertaintyPercent"] = relativePercent is null
                        ? "nicht definiert"
                        : $"{context.FormatInvariant(relativePercent.Value)} %"
                },
                context.Format(standardDeviation),
                context.Unit)
        };
    }
}
