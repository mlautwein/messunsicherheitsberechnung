using Messunsicherheit.Domain.Models;
using Messunsicherheit.Domain.Services;

namespace Messunsicherheit.Domain.Tests;

public sealed class DummyCalculationExampleTests
{
    [Fact]
    public void DummyCalculation_ProducesAuditableAbsoluteAndRelativeResult()
    {
        var project = new UncertaintyProject
        {
            Name = "Dummy MU calculation",
            Method = new MeasurementMethod
            {
                MethodName = "Dummy method",
                Parameter = "Dummy parameter",
                Matrix = "Water",
                Unit = "mg/L",
                UncertaintyMode = UncertaintyMode.Auto,
                CalibrationRange = new NumericRange { Lower = 0.0, Upper = 100.0, Unit = "mg/L" },
                ConcentrationRanges =
                [
                    new ConcentrationRange
                    {
                        Name = "working-range",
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
                CorrectionMode = BiasCorrectionMode.NoCorrection,
                References =
                [
                    new ReferenceMeasurement
                    {
                        Name = "Dummy CRM",
                        ObservedValues = [10.2, 10.1, 10.3],
                        ReferenceValue = 10.0,
                        ReferenceStandardUncertainty = 0.05,
                        Unit = "mg/L"
                    }
                ],
                Unit = "mg/L"
            },
            ResultContext = new ResultContext
            {
                MeasuredValue = 10.15,
                Unit = "mg/L",
                DecimalPlaces = 4
            }
        };

        var result = new UncertaintyCalculator().Calculate(project, TestProfileFactory.Create());

        Assert.Equal(10.15, result.ReportedValue, precision: 4);
        Assert.Equal(0.538516, result.ReportedExpandedUncertainty, precision: 6);
        Assert.Equal(5.30558, result.RelativeUncertaintyPercent!.Value, precision: 5);
        Assert.Equal(UncertaintyPresentation.Relative, result.SelectedPresentation);
        Assert.Contains("standardUncertaintyDigits=", result.Rounding);
        Assert.All(result.Trace, step => Assert.False(string.IsNullOrWhiteSpace(step.FormulaId)));
    }
}

