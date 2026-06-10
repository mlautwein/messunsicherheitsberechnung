using Messunsicherheit.Domain.Models;

namespace Messunsicherheit.Domain.Formulas.Strategies;

public sealed class RelativeUncertaintyFormula : IFormula<RelativeUncertaintyInput, RelativeUncertaintyEstimate>
{
    public string Id => "presentation.relative-uncertainty";

    public FormulaCalculationResult<RelativeUncertaintyEstimate> Calculate(
        RelativeUncertaintyInput input,
        FormulaCalculationContext context)
    {
        var warnings = new List<DomainWarning>();
        double? relativePercent = null;
        if (input.ResultValue == 0)
        {
            warnings.Add(new DomainWarning
            {
                Code = "relative.undefined-zero-result",
                Severity = WarningSeverity.Warning,
                Message = "Relative Unsicherheit kann bei Ergebniswert 0 nicht berechnet werden."
            });
        }
        else
        {
            relativePercent = input.ExpandedUncertainty / Math.Abs(input.ResultValue) * 100.0;
        }

        return new FormulaCalculationResult<RelativeUncertaintyEstimate>
        {
            Output = new RelativeUncertaintyEstimate
            {
                RelativePercent = relativePercent,
                SelectedPresentation = input.SelectedPresentation
            },
            AuditTrail = FormulaTrace.Create(
                context,
                Id,
                new Dictionary<string, string>
                {
                    ["U"] = context.Format(input.ExpandedUncertainty),
                    ["result"] = context.Format(input.ResultValue)
                },
                new Dictionary<string, string>
                {
                    ["selectedPresentation"] = input.SelectedPresentation.ToString()
                },
                relativePercent is null
                    ? "nicht definiert"
                    : $"{context.Round(relativePercent.Value, context.Profile.Rounding.RelativePercentDigits)} %",
                "%",
                warnings),
            Warnings = warnings
        };
    }
}

