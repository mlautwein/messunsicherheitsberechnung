using Messunsicherheit.Domain.Models;
using Messunsicherheit.Domain.Services;

namespace Messunsicherheit.Domain.Tests;

public sealed class UncertaintyCalculatorTests
{
    [Fact]
    public void Calculate_CombinesPrecisionAndBiasForUncorrectedResult()
    {
        var project = CreateProject(BiasCorrectionMode.NoCorrection);
        var result = new UncertaintyCalculator().Calculate(project, TestProfileFactory.Create());

        Assert.Equal(0.163299, result.PrecisionStandardUncertainty, precision: 6);
        Assert.Equal(0.214087, result.BiasStandardUncertainty, precision: 6);
        Assert.Equal(0.269258, result.CombinedStandardUncertainty, precision: 6);
        Assert.Equal(0.538516, result.ExpandedUncertainty, precision: 6);
        Assert.Equal(10.15, result.ReportedValue, precision: 6);
        Assert.Equal(UncertaintyPresentation.Relative, result.SelectedPresentation);
        Assert.Contains(result.Trace, step => step.FormulaId == "combination.combined-standard-uncertainty");
    }

    [Fact]
    public void Calculate_UsesResidualUncertaintyWhenBiasCorrectionIsApplied()
    {
        var project = CreateProject(BiasCorrectionMode.CorrectedResult);
        var result = new UncertaintyCalculator().Calculate(project, TestProfileFactory.Create());

        Assert.Equal(9.95, result.ReportedValue, precision: 6);
        Assert.Equal(0.180278, result.ResidualCombinedStandardUncertainty!.Value, precision: 6);
        Assert.Equal(0.360555, result.ResidualExpandedUncertainty!.Value, precision: 6);
        Assert.Equal(result.ResidualExpandedUncertainty, result.ReportedExpandedUncertainty);
    }

    [Fact]
    public void Calculate_WarnsWhenLimitFallsInsideExpandedInterval()
    {
        var project = CreateProject(BiasCorrectionMode.NoCorrection) with
        {
            ResultContext = CreateResultContext() with
            {
                ReportingLimit = 10.5
            }
        };

        var result = new UncertaintyCalculator().Calculate(project, TestProfileFactory.Create());

        Assert.Contains(result.Warnings, warning => warning.Code == "limit.inside-uncertainty-interval");
    }

    private static UncertaintyProject CreateProject(BiasCorrectionMode correctionMode)
    {
        return new UncertaintyProject
        {
            Name = "Synthetic test",
            Method = new MeasurementMethod
            {
                MethodName = "Synthetic",
                Parameter = "P",
                Matrix = "Water",
                Unit = "mg/L",
                CalibrationRange = new NumericRange { Lower = 0.0, Upper = 100.0, Unit = "mg/L" },
                ConcentrationRanges =
                [
                    new ConcentrationRange
                    {
                        Name = "working",
                        Lower = 0.0,
                        Upper = 100.0,
                        Unit = "mg/L",
                        UncertaintyPresentation = UncertaintyPresentation.Relative
                    }
                ]
            },
            PrecisionData = new PrecisionDataSet
            {
                Mode = PrecisionDataMode.Replicates,
                Replicates = [10.0, 10.2, 9.8, 10.0],
                Unit = "mg/L"
            },
            BiasData = new BiasDataSet
            {
                Mode = BiasDataMode.SingleReference,
                CorrectionMode = correctionMode,
                References =
                [
                    new ReferenceMeasurement
                    {
                        Name = "CRM",
                        ObservedValues = [10.2, 10.1, 10.3],
                        ReferenceValue = 10.0,
                        ReferenceStandardUncertainty = 0.05,
                        Unit = "mg/L"
                    }
                ],
                Unit = "mg/L"
            },
            ResultContext = CreateResultContext()
        };
    }

    private static ResultContext CreateResultContext()
    {
        return new ResultContext
        {
            MeasuredValue = 10.15,
            Unit = "mg/L",
            DecimalPlaces = 6
        };
    }
}

