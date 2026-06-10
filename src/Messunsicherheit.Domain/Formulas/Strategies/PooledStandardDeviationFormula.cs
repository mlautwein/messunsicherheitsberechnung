using Messunsicherheit.Domain.Services;

namespace Messunsicherheit.Domain.Formulas.Strategies;

public sealed class PooledStandardDeviationFormula : IFormula<PooledStandardDeviationInput, StandardUncertaintyEstimate>
{
    public string Id => "precision.pooled-standard-deviation";

    public FormulaCalculationResult<StandardUncertaintyEstimate> Calculate(
        PooledStandardDeviationInput input,
        FormulaCalculationContext context)
    {
        var groups = input.Groups.Select(group => (IReadOnlyList<double>)group.Values).ToList();
        var pooled = Statistics.PooledStandardDeviation(groups);
        var allValues = input.Groups.SelectMany(group => group.Values).ToList();
        double? mean = allValues.Count == 0 ? null : Statistics.Mean(allValues);
        double? relativePercent = mean is null || mean.Value == 0
            ? null
            : pooled / Math.Abs(mean.Value) * 100.0;

        return new FormulaCalculationResult<StandardUncertaintyEstimate>
        {
            Output = new StandardUncertaintyEstimate
            {
                StandardUncertainty = pooled,
                Mean = mean,
                RelativeStandardUncertaintyPercent = relativePercent,
                Unit = context.Unit
            },
            AuditTrail = FormulaTrace.Create(
                context,
                Id,
                input.Groups
                    .Select((group, index) => new { Group = group, Index = index })
                    .ToDictionary(
                        item => string.IsNullOrWhiteSpace(item.Group.Name) ? $"group-{item.Index + 1}" : item.Group.Name,
                        item => string.Join("; ", item.Group.Values.Select(context.FormatInvariant))),
                new Dictionary<string, string>
                {
                    ["pooledDegreesOfFreedom"] = input.Groups.Sum(group => Math.Max(0, group.Values.Count - 1)).ToString(),
                    ["mean"] = mean is null ? "nicht definiert" : context.Format(mean.Value),
                    ["relativeStandardUncertaintyPercent"] = relativePercent is null
                        ? "nicht definiert"
                        : $"{context.FormatInvariant(relativePercent.Value)} %"
                },
                context.Format(pooled),
                context.Unit)
        };
    }
}
