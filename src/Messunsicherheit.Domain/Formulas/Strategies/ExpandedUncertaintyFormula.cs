namespace Messunsicherheit.Domain.Formulas.Strategies;

public sealed class ExpandedUncertaintyFormula : IFormula<ExpandedUncertaintyInput, ExpandedUncertaintyEstimate>
{
    public string Id => "combination.expanded-uncertainty";

    public FormulaCalculationResult<ExpandedUncertaintyEstimate> Calculate(
        ExpandedUncertaintyInput input,
        FormulaCalculationContext context)
    {
        var expanded = input.CoverageFactor * input.StandardUncertainty;
        return new FormulaCalculationResult<ExpandedUncertaintyEstimate>
        {
            Output = new ExpandedUncertaintyEstimate
            {
                ExpandedUncertainty = expanded,
                CoverageFactor = input.CoverageFactor,
                Unit = context.Unit
            },
            AuditTrail = FormulaTrace.Create(
                context,
                Id,
                new Dictionary<string, string>
                {
                    ["k"] = context.FormatInvariant(input.CoverageFactor),
                    ["u_c"] = context.Format(input.StandardUncertainty)
                },
                new Dictionary<string, string>(),
                context.Format(expanded),
                context.Unit)
        };
    }
}

