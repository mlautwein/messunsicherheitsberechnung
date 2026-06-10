using Messunsicherheit.Domain.Formulas;
using Messunsicherheit.Domain.Models;

namespace Messunsicherheit.Domain.Tests;

internal static class TestProfileFactory
{
    public static CalculationProfile Create()
    {
        return new CalculationProfile
        {
            Id = "test-profile",
            DisplayName = "Testprofil",
            Basis = "Synthetic test profile",
            MinimumPrecisionReplicates = 4,
            MinimumBiasReplicates = 3,
            CoverageFactor = 2.0,
            RangeWarningFraction = 0.1,
            DefaultPresentation = UncertaintyPresentation.Relative,
            Rounding = new RoundingRule
            {
                StandardUncertaintyDigits = 6,
                RelativePercentDigits = 6,
                IntermediateDigits = 6
            },
            RangeFactors = new Dictionary<int, double>
            {
                [2] = 1.128,
                [3] = 1.693
            },
            Formulas =
            [
                Formula("precision.sample-standard-deviation"),
                Formula("precision.pooled-standard-deviation"),
                Formula("precision.range-standard-deviation"),
                Formula("bias.single-reference"),
                Formula("bias.multiple-references"),
                Formula("bias.residual-standard-uncertainty"),
                Formula("combination.additional-components"),
                Formula("combination.combined-standard-uncertainty"),
                Formula("combination.expanded-uncertainty"),
                Formula("presentation.relative-uncertainty")
            ]
        };
    }

    private static FormulaDefinition Formula(string id)
    {
        return new FormulaDefinition
        {
            Id = id,
            Version = "test",
            Name = id,
            Source = "test",
            Expression = id
        };
    }
}

