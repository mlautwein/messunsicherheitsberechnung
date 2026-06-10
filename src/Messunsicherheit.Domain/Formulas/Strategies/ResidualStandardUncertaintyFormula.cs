using Messunsicherheit.Domain.Services;

namespace Messunsicherheit.Domain.Formulas.Strategies;

public sealed class ResidualStandardUncertaintyFormula : IFormula<ResidualStandardUncertaintyInput, StandardUncertaintyEstimate>
{
    public string Id => "bias.residual-standard-uncertainty";

    public FormulaCalculationResult<StandardUncertaintyEstimate> Calculate(
        ResidualStandardUncertaintyInput input,
        FormulaCalculationContext context)
    {
        var residual = Statistics.RootSumOfSquares(
            new[] { input.PrecisionStandardUncertainty, input.BiasResidualStandardUncertainty }
                .Concat(input.AdditionalStandardUncertainties));

        return new FormulaCalculationResult<StandardUncertaintyEstimate>
        {
            Output = new StandardUncertaintyEstimate
            {
                StandardUncertainty = residual,
                Unit = context.Unit
            },
            AuditTrail = FormulaTrace.Create(
                context,
                Id,
                new Dictionary<string, string>
                {
                    ["u_precision"] = context.Format(input.PrecisionStandardUncertainty),
                    ["u_bias_residual"] = context.Format(input.BiasResidualStandardUncertainty),
                    ["u_additional"] = string.Join("; ", input.AdditionalStandardUncertainties.Select(value => context.Format(value)))
                },
                new Dictionary<string, string>(),
                context.Format(residual),
                context.Unit)
        };
    }
}

