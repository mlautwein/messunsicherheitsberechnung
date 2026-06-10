using Messunsicherheit.Domain.Models;
using Messunsicherheit.Domain.Services;

namespace Messunsicherheit.Domain.Tests;

public sealed class BoundaryAndMissingInputTests
{
    [Fact]
    public void Calculate_WarnsWhenResultIsOutsideCalibrationRange()
    {
        var project = CreateProject() with
        {
            ResultContext = CreateProject().ResultContext with { MeasuredValue = 150.0 }
        };

        var result = Calculate(project);

        Assert.Contains(result.Warnings, warning => warning.Code == "range.outside-calibration");
    }

    [Fact]
    public void Calculate_WarnsWhenResultIsNearConcentrationRangeEdge()
    {
        var project = CreateProject() with
        {
            ResultContext = CreateProject().ResultContext with { MeasuredValue = 1.0 }
        };

        var result = Calculate(project);

        Assert.Contains(result.Warnings, warning => warning.Code == "range.near-edge");
    }

    [Fact]
    public void Calculate_SelectsAbsoluteBelowSwitchConcentration()
    {
        var project = CreateProject() with
        {
            Method = CreateProject().Method with
            {
                ConcentrationRanges =
                [
                    new ConcentrationRange
                    {
                        Name = "switch-range",
                        Lower = 0.0,
                        Upper = 100.0,
                        Unit = "mg/L",
                        SwitchConcentration = 20.0,
                        UncertaintyPresentation = UncertaintyPresentation.Relative
                    }
                ],
                UncertaintyMode = UncertaintyMode.Auto
            }
        };

        var result = Calculate(project);

        Assert.Equal(UncertaintyPresentation.Absolute, result.SelectedPresentation);
    }

    [Fact]
    public void Calculate_MissingPrecisionValuesProduceErrorWarning()
    {
        var project = CreateProject() with
        {
            PrecisionData = CreateProject().PrecisionData with { Replicates = [] }
        };

        var result = Calculate(project);

        Assert.Contains(result.Warnings, warning => warning.Code == "precision.invalid-data");
        Assert.NotEmpty(result.Trace);
    }

    [Fact]
    public void Calculate_MissingBiasDataProducesWarningAndContinues()
    {
        var project = CreateProject() with
        {
            BiasData = new BiasDataSet
            {
                Mode = BiasDataMode.None,
                CorrectionMode = BiasCorrectionMode.NoCorrection,
                Unit = "mg/L"
            }
        };

        var result = Calculate(project);

        Assert.Contains(result.Warnings, warning => warning.Code == "bias.no-data");
        Assert.Equal(0.0, result.BiasStandardUncertainty);
        Assert.Contains(result.Trace, step => step.FormulaId == "combination.combined-standard-uncertainty");
    }

    [Fact]
    public void Calculate_InvalidBiasDataProducesErrorWarningAndContinues()
    {
        var project = CreateProject() with
        {
            BiasData = CreateProject().BiasData with
            {
                References =
                [
                    CreateProject().BiasData.References[0] with { ObservedValues = [] }
                ]
            }
        };

        var result = Calculate(project);

        Assert.Contains(result.Warnings, warning => warning.Code == "bias.invalid-data");
        Assert.Equal(0.0, result.BiasStandardUncertainty);
    }

    [Fact]
    public void Calculate_RelativeUncertaintyAtZeroResultProducesWarning()
    {
        var project = CreateProject() with
        {
            ResultContext = CreateProject().ResultContext with { MeasuredValue = 0.0 }
        };

        var result = Calculate(project);

        Assert.Null(result.RelativeUncertaintyPercent);
        Assert.Contains(result.Warnings, warning => warning.Code == "relative.undefined-zero-result");
    }

    [Fact]
    public void Calculate_MissingRangeFactorProducesWarning()
    {
        var project = CreateProject() with
        {
            PrecisionData = new PrecisionDataSet
            {
                Mode = PrecisionDataMode.Ranges,
                Ranges =
                [
                    new RangeObservation { Name = "R5", Range = 1.0, ReplicateCount = 9 }
                ],
                Unit = "mg/L"
            }
        };

        var result = Calculate(project);

        Assert.Contains(result.Warnings, warning => warning.Code == "precision.range-factor-missing");
    }

    private static UncertaintyResult Calculate(UncertaintyProject project)
    {
        return new UncertaintyCalculator().Calculate(project, TestProfileFactory.Create());
    }

    private static UncertaintyProject CreateProject()
    {
        return new UncertaintyProject
        {
            Name = "Boundary test",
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
                CorrectionMode = BiasCorrectionMode.NoCorrection,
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
            ResultContext = new ResultContext
            {
                MeasuredValue = 10.15,
                Unit = "mg/L",
                DecimalPlaces = 4
            }
        };
    }
}

