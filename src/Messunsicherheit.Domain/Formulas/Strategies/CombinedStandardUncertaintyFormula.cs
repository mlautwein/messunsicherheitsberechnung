using Messunsicherheit.Domain.Services;

namespace Messunsicherheit.Domain.Formulas.Strategies;

public sealed class CombinedStandardUncertaintyFormula : IFormula<CombinedStandardUncertaintyInput, StandardUncertaintyEstimate>
{
    public string Id => "combination.combined-standard-uncertainty";

    public FormulaCalculationResult<StandardUncertaintyEstimate> Calculate(
        CombinedStandardUncertaintyInput input,
        FormulaCalculationContext context)
    {
        var combined = Statistics.RootSumOfSquares(
            new[] { input.PrecisionStandardUncertainty, input.BiasStandardUncertainty }
                .Concat(input.AdditionalStandardUncertainties));

        return new FormulaCalculationResult<StandardUncertaintyEstimate>
        {
            Output = new StandardUncertaintyEstimate
            {
                StandardUncertainty = combined,
                Unit = context.Unit
            },
            AuditTrail = FormulaTrace.Create(
                context,
                Id,
                new Dictionary<string, string>
                {
                    ["u_precision"] = context.Format(input.PrecisionStandardUncertainty),
                    ["u_bias"] = context.Format(input.BiasStandardUncertainty),
                    ["u_additional"] = string.Join("; ", input.AdditionalStandardUncertainties.Select(value => context.Format(value)))
                },
                new Dictionary<string, string>(),
                context.Format(combined),
                context.Unit)
        };
    }
}

