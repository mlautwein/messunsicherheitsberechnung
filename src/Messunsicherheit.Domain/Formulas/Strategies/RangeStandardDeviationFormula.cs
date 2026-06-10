using Messunsicherheit.Domain.Models;

namespace Messunsicherheit.Domain.Formulas.Strategies;

public sealed class RangeStandardDeviationFormula : IFormula<RangeStandardDeviationInput, StandardUncertaintyEstimate>
{
    public string Id => "precision.range-standard-deviation";

    public FormulaCalculationResult<StandardUncertaintyEstimate> Calculate(
        RangeStandardDeviationInput input,
        FormulaCalculationContext context)
    {
        if (input.Ranges.Count == 0)
        {
            throw new ArgumentException("At least one range observation is required.", nameof(input));
        }

        var warnings = new List<DomainWarning>();
        var standardDeviations = new List<double>();

        foreach (var observation in input.Ranges)
        {
            if (!context.Profile.RangeFactors.TryGetValue(observation.ReplicateCount, out var d2))
            {
                warnings.Add(new DomainWarning
                {
                    Code = "precision.range-factor-missing",
                    Severity = WarningSeverity.Error,
                    Message = $"Kein d2-Faktor fuer {observation.ReplicateCount} Wiederholungen im Profil."
                });
                continue;
            }

            standardDeviations.Add(observation.Range / d2);
        }

        var rangePrecision = standardDeviations.Count == 0
            ? 0.0
            : Math.Sqrt(standardDeviations.Average(value => Math.Pow(value, 2)));

        return new FormulaCalculationResult<StandardUncertaintyEstimate>
        {
            Output = new StandardUncertaintyEstimate
            {
                StandardUncertainty = rangePrecision,
                Unit = context.Unit
            },
            AuditTrail = FormulaTrace.Create(
                context,
                Id,
                input.Ranges
                    .Select((range, index) => new { Range = range, Index = index })
                    .ToDictionary(
                        item => string.IsNullOrWhiteSpace(item.Range.Name) ? $"range-{item.Index + 1}" : item.Range.Name,
                        item => $"R={context.FormatInvariant(item.Range.Range)}, n={item.Range.ReplicateCount}"),
                new Dictionary<string, string>
                {
                    ["componentStandardDeviations"] = string.Join("; ", standardDeviations.Select(value => context.Format(value)))
                },
                context.Format(rangePrecision),
                context.Unit,
                warnings),
            Warnings = warnings
        };
    }
}
