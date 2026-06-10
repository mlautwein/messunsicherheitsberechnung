using Messunsicherheit.Domain.Services;

namespace Messunsicherheit.Domain.Formulas.Strategies;

public sealed class MultipleReferenceBiasFormula : IFormula<MultipleReferenceBiasInput, BiasEstimate>
{
    public string Id => "bias.multiple-references";

    public FormulaCalculationResult<BiasEstimate> Calculate(
        MultipleReferenceBiasInput input,
        FormulaCalculationContext context)
    {
        var biases = new List<double>();
        var correctionUncertainties = new List<double>();
        var intermediate = new Dictionary<string, string>();

        foreach (var reference in input.References)
        {
            var meanObserved = Statistics.Mean(reference.ObservedValues);
            var observedBias = meanObserved - reference.ReferenceValue;
            var standardDeviation = reference.ObservedValues.Count >= 2
                ? Statistics.SampleStandardDeviation(reference.ObservedValues)
                : 0.0;
            var standardError = reference.ObservedValues.Count >= 2
                ? standardDeviation / Math.Sqrt(reference.ObservedValues.Count)
                : 0.0;
            var correctionUncertainty = Statistics.RootSumOfSquares(new[] { standardError, reference.ReferenceStandardUncertainty });

            biases.Add(observedBias);
            correctionUncertainties.Add(correctionUncertainty);
            var prefix = string.IsNullOrWhiteSpace(reference.Name) ? $"reference-{biases.Count}" : reference.Name;
            intermediate[$"{prefix}.bias"] = context.Format(observedBias);
            intermediate[$"{prefix}.uCorrection"] = context.Format(correctionUncertainty);
        }

        var rmsBias = Math.Sqrt(biases.Average(value => Math.Pow(value, 2)));
        var residual = Math.Sqrt(correctionUncertainties.Average(value => Math.Pow(value, 2)));
        var standardUncertainty = Statistics.RootSumOfSquares(new[] { rmsBias, residual });
        var meanBias = biases.Average();
        var meanReferenceValue = input.References.Average(reference => Math.Abs(reference.ReferenceValue));
        double? relativeBiasPercent = meanReferenceValue == 0
            ? null
            : meanBias / meanReferenceValue * 100.0;

        intermediate["rmsBias"] = context.Format(rmsBias);
        intermediate["pooledCorrectionUncertainty"] = context.Format(residual);
        intermediate["meanBias"] = context.Format(meanBias);
        intermediate["relativeBiasPercent"] = relativeBiasPercent is null
            ? "nicht definiert"
            : $"{context.FormatInvariant(relativeBiasPercent.Value)} %";

        return new FormulaCalculationResult<BiasEstimate>
        {
            Output = new BiasEstimate
            {
                StandardUncertainty = standardUncertainty,
                ResidualStandardUncertainty = residual,
                ObservedBias = meanBias,
                RelativeBiasPercent = relativeBiasPercent,
                Unit = context.Unit
            },
            AuditTrail = FormulaTrace.Create(
                context,
                Id,
                input.References
                    .Select((reference, index) => new { Reference = reference, Index = index })
                    .ToDictionary(
                        item => string.IsNullOrWhiteSpace(item.Reference.Name) ? $"reference-{item.Index + 1}" : item.Reference.Name,
                        item => $"ref={context.Format(item.Reference.ReferenceValue)}, uRef={context.Format(item.Reference.ReferenceStandardUncertainty)}"),
                intermediate,
                context.Format(standardUncertainty),
                context.Unit)
        };
    }
}
