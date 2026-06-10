using Messunsicherheit.Domain.Services;

namespace Messunsicherheit.Domain.Formulas.Strategies;

public sealed class SingleReferenceBiasFormula : IFormula<SingleReferenceBiasInput, BiasEstimate>
{
    public string Id => "bias.single-reference";

    public FormulaCalculationResult<BiasEstimate> Calculate(
        SingleReferenceBiasInput input,
        FormulaCalculationContext context)
    {
        var reference = input.Reference;
        var meanObserved = Statistics.Mean(reference.ObservedValues);
        var observedBias = meanObserved - reference.ReferenceValue;
        var standardDeviation = reference.ObservedValues.Count >= 2
            ? Statistics.SampleStandardDeviation(reference.ObservedValues)
            : 0.0;
        var standardError = reference.ObservedValues.Count >= 2
            ? standardDeviation / Math.Sqrt(reference.ObservedValues.Count)
            : 0.0;
        var residual = Statistics.RootSumOfSquares(new[] { standardError, reference.ReferenceStandardUncertainty });
        var standardUncertainty = Statistics.RootSumOfSquares(new[] { observedBias, residual });
        double? relativeBiasPercent = reference.ReferenceValue == 0
            ? null
            : observedBias / Math.Abs(reference.ReferenceValue) * 100.0;

        return new FormulaCalculationResult<BiasEstimate>
        {
            Output = new BiasEstimate
            {
                StandardUncertainty = standardUncertainty,
                ResidualStandardUncertainty = residual,
                ObservedBias = observedBias,
                RelativeBiasPercent = relativeBiasPercent,
                Unit = context.Unit
            },
            AuditTrail = FormulaTrace.Create(
                context,
                Id,
                new Dictionary<string, string>
                {
                    ["observedValues"] = string.Join("; ", reference.ObservedValues.Select(context.FormatInvariant)),
                    ["referenceValue"] = context.Format(reference.ReferenceValue),
                    ["u_reference"] = context.Format(reference.ReferenceStandardUncertainty)
                },
                new Dictionary<string, string>
                {
                    ["meanObserved"] = context.Format(meanObserved),
                    ["bias"] = context.Format(observedBias),
                    ["relativeBiasPercent"] = relativeBiasPercent is null
                        ? "nicht definiert"
                        : $"{context.FormatInvariant(relativeBiasPercent.Value)} %",
                    ["standardError"] = context.Format(standardError),
                    ["correctionUncertainty"] = context.Format(residual)
                },
                context.Format(standardUncertainty),
                context.Unit)
        };
    }
}
