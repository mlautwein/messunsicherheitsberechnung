using Messunsicherheit.Domain.Formulas;
using Messunsicherheit.Domain.Formulas.Strategies;
using Messunsicherheit.Domain.Models;

namespace Messunsicherheit.Domain.Tests;

public sealed class FormulaStrategyTests
{
    [Fact]
    public void SampleStandardDeviationFormula_ReturnsAbsoluteAndRelativePrecision()
    {
        var result = new SampleStandardDeviationFormula().Calculate(
            new SampleStandardDeviationInput([1.0, 2.0, 3.0]),
            Context("precision-replicates"));

        Assert.Equal(1.0, result.Output.StandardUncertainty, precision: 12);
        Assert.Equal(2.0, result.Output.Mean);
        Assert.Equal(50.0, result.Output.RelativeStandardUncertaintyPercent);
        Assert.Equal("precision.sample-standard-deviation", result.AuditTrail.FormulaId);
    }

    [Fact]
    public void PooledStandardDeviationFormula_UsesDegreesOfFreedomWeighting()
    {
        var result = new PooledStandardDeviationFormula().Calculate(
            new PooledStandardDeviationInput([
                new PrecisionGroup { Name = "A", Values = [10.0, 12.0, 14.0] },
                new PrecisionGroup { Name = "B", Values = [20.0, 22.0, 24.0] }
            ]),
            Context("precision-pooled"));

        Assert.Equal(2.0, result.Output.StandardUncertainty, precision: 12);
        Assert.Equal("precision.pooled-standard-deviation", result.AuditTrail.FormulaId);
    }

    [Fact]
    public void RangeStandardDeviationFormula_UsesConfiguredD2Factor()
    {
        var result = new RangeStandardDeviationFormula().Calculate(
            new RangeStandardDeviationInput([
                new RangeObservation { Name = "R1", Range = 2.256, ReplicateCount = 2 }
            ]),
            Context("precision-ranges"));

        Assert.Equal(2.0, result.Output.StandardUncertainty, precision: 12);
        Assert.Empty(result.Warnings);
    }

    [Fact]
    public void SingleReferenceBiasFormula_ReturnsBiasAndResidualPart()
    {
        var result = new SingleReferenceBiasFormula().Calculate(
            new SingleReferenceBiasInput(new ReferenceMeasurement
            {
                Name = "CRM",
                ObservedValues = [10.2, 10.1, 10.3],
                ReferenceValue = 10.0,
                ReferenceStandardUncertainty = 0.05,
                Unit = "mg/L"
            }),
            Context("bias-single-reference"));

        Assert.Equal(0.214087, result.Output.StandardUncertainty, precision: 6);
        Assert.Equal(0.076376, result.Output.ResidualStandardUncertainty, precision: 6);
        Assert.Equal(0.2, result.Output.ObservedBias, precision: 12);
        Assert.Equal(2.0, result.Output.RelativeBiasPercent!.Value, precision: 12);
    }

    [Fact]
    public void CombinationAndExpansionFormulas_ProduceExpectedUncertainty()
    {
        var context = Context("combined-standard-uncertainty");
        var combined = new CombinedStandardUncertaintyFormula().Calculate(
            new CombinedStandardUncertaintyInput(0.1632993161855452, 0.21408720964441882, []),
            context);

        var expanded = new ExpandedUncertaintyFormula().Calculate(
            new ExpandedUncertaintyInput(combined.Output.StandardUncertainty, 2.0),
            Context("expanded-uncertainty"));

        Assert.Equal(0.269258, combined.Output.StandardUncertainty, precision: 6);
        Assert.Equal(0.538516, expanded.Output.ExpandedUncertainty, precision: 6);
    }

    [Fact]
    public void MultipleReferenceBiasFormula_ReturnsRmsBiasAndResidualPart()
    {
        var result = new MultipleReferenceBiasFormula().Calculate(
            new MultipleReferenceBiasInput([
                new ReferenceMeasurement
                {
                    Name = "CRM-1",
                    ObservedValues = [10.2, 10.1, 10.3],
                    ReferenceValue = 10.0,
                    ReferenceStandardUncertainty = 0.05,
                    Unit = "mg/L"
                },
                new ReferenceMeasurement
                {
                    Name = "CRM-2",
                    ObservedValues = [20.2, 20.0, 20.1],
                    ReferenceValue = 20.0,
                    ReferenceStandardUncertainty = 0.08,
                    Unit = "mg/L"
                }
            ]),
            Context("bias-multiple-references"));

        Assert.True(result.Output.StandardUncertainty > 0);
        Assert.True(result.Output.ResidualStandardUncertainty > 0);
        Assert.Equal(0.15, result.Output.ObservedBias, precision: 12);
        Assert.Equal("bias.multiple-references", result.AuditTrail.FormulaId);
    }

    [Fact]
    public void MultipleReferenceBiasFormula_UsesMeanForObservedBiasAndRmsForUncertainty()
    {
        // Bewusste fachliche Festlegung (Nordtest TR 537):
        // ObservedBias = mean(bias_j), u_bias = sqrt(RMS(bias_j)^2 + mean(u_corr_j^2)).
        var result = new MultipleReferenceBiasFormula().Calculate(
            new MultipleReferenceBiasInput([
                new ReferenceMeasurement
                {
                    Name = "CRM-1",
                    ObservedValues = [10.2, 10.1, 10.3],
                    ReferenceValue = 10.0,
                    ReferenceStandardUncertainty = 0.05,
                    Unit = "mg/L"
                },
                new ReferenceMeasurement
                {
                    Name = "CRM-2",
                    ObservedValues = [20.2, 20.0, 20.1],
                    ReferenceValue = 20.0,
                    ReferenceStandardUncertainty = 0.08,
                    Unit = "mg/L"
                }
            ]),
            Context("bias-multiple-references"));

        // bias_1 = 0.2, bias_2 = 0.1
        var meanBias = (0.2 + 0.1) / 2.0;
        var rmsBias = Math.Sqrt((0.2 * 0.2 + 0.1 * 0.1) / 2.0);
        var uCorr1Squared = 0.1 * 0.1 / 3.0 + 0.05 * 0.05;
        var uCorr2Squared = 0.1 * 0.1 / 3.0 + 0.08 * 0.08;
        var residual = Math.Sqrt((uCorr1Squared + uCorr2Squared) / 2.0);
        var expectedUBias = Math.Sqrt(rmsBias * rmsBias + residual * residual);
        var meanBasedUBias = Math.Sqrt(meanBias * meanBias + residual * residual);

        Assert.Equal(meanBias, result.Output.ObservedBias, precision: 12);          // = 0.15 (Mittelwert)
        Assert.Equal(residual, result.Output.ResidualStandardUncertainty, precision: 12);
        Assert.Equal(expectedUBias, result.Output.StandardUncertainty, precision: 12); // RMS-basiert
        // u_bias nutzt bewusst RMS, nicht den Mittelwert der Biaswerte:
        Assert.NotEqual(meanBasedUBias, result.Output.StandardUncertainty, precision: 6);
        Assert.Equal(1.0, result.Output.RelativeBiasPercent!.Value, precision: 12);   // 0.15 / 15 * 100
    }

    [Fact]
    public void ResidualStandardUncertaintyFormula_CombinesResidualComponents()
    {
        var result = new ResidualStandardUncertaintyFormula().Calculate(
            new ResidualStandardUncertaintyInput(0.16, 0.08, [0.03]),
            Context("residual-standard-uncertainty"));

        Assert.Equal(Math.Sqrt(0.16 * 0.16 + 0.08 * 0.08 + 0.03 * 0.03), result.Output.StandardUncertainty, precision: 12);
        Assert.Equal("bias.residual-standard-uncertainty", result.AuditTrail.FormulaId);
    }

    [Fact]
    public void ExpandedUncertaintyFormula_UsesConfigurableCoverageFactor()
    {
        var result = new ExpandedUncertaintyFormula().Calculate(
            new ExpandedUncertaintyInput(0.25, 1.7),
            Context("expanded-uncertainty"));

        Assert.Equal(0.425, result.Output.ExpandedUncertainty, precision: 12);
        Assert.Equal(1.7, result.Output.CoverageFactor);
    }

    [Fact]
    public void RelativeUncertaintyFormula_WarnsForZeroResult()
    {
        var result = new RelativeUncertaintyFormula().Calculate(
            new RelativeUncertaintyInput(0.5, 0.0, UncertaintyPresentation.Relative),
            Context("relative-uncertainty"));

        Assert.Null(result.Output.RelativePercent);
        Assert.Contains(result.Warnings, warning => warning.Code == "relative.undefined-zero-result");
        Assert.Contains(result.AuditTrail.Warnings, warning => warning.Code == "relative.undefined-zero-result");
    }

    private static FormulaCalculationContext Context(string stepId)
    {
        return new FormulaCalculationContext
        {
            Profile = TestProfileFactory.Create(),
            StepId = stepId,
            Unit = "mg/L"
        };
    }
}
