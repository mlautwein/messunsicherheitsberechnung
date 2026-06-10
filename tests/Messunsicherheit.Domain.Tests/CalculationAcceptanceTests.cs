using Messunsicherheit.Domain.Formulas;
using Messunsicherheit.Domain.Models;
using Messunsicherheit.Domain.Services;

namespace Messunsicherheit.Domain.Tests;

public sealed class CalculationAcceptanceTests
{
    [Fact]
    public void EveryCalculation_HasDocumentedAuditTrail()
    {
        var result = Calculate(CreateProject());

        Assert.NotEmpty(result.Trace);
        Assert.Contains(result.Trace, step => step.FormulaId == "combination.combined-standard-uncertainty");
        Assert.Contains(result.Trace, step => step.FormulaId == "combination.expanded-uncertainty");
        Assert.All(result.Trace, step => Assert.False(string.IsNullOrWhiteSpace(step.Output)));
    }

    [Fact]
    public void EveryTraceStep_HasFormulaIdAndSourceReference()
    {
        var result = Calculate(CreateProject());

        Assert.All(result.Trace, step =>
        {
            Assert.False(string.IsNullOrWhiteSpace(step.FormulaId));
            Assert.False(string.IsNullOrWhiteSpace(step.SourceReference));
        });
    }

    [Fact]
    public void UnitMismatch_CreatesWarningsInsteadOfSilentConversion()
    {
        var project = CreateProject() with
        {
            PrecisionData = CreateProject().PrecisionData with { Unit = "ug/L" },
            BiasData = CreateProject().BiasData with
            {
                Unit = "ug/L",
                References =
                [
                    CreateProject().BiasData.References[0] with { Unit = "ug/L" }
                ]
            },
            AdditionalComponents =
            [
                new AdditionalUncertaintyComponent
                {
                    Name = "Preparation",
                    StandardUncertainty = 0.01,
                    Unit = "ug/L"
                }
            ]
        };

        var result = Calculate(project);

        Assert.Contains(result.Warnings, warning => warning.Code == "precision.unit-mismatch");
        Assert.Contains(result.Warnings, warning => warning.Code == "bias.unit-mismatch");
        Assert.Contains(result.Warnings, warning => warning.Code == "bias.reference-unit-mismatch");
        Assert.Contains(result.Warnings, warning => warning.Code == "additional.unit-mismatch");
    }

    [Fact]
    public void Rounding_UsesProfileRules()
    {
        var profile = TestProfileFactory.Create() with
        {
            Rounding = new RoundingRule
            {
                StandardUncertaintyDigits = 2,
                RelativePercentDigits = 1,
                IntermediateDigits = 6,
                MidpointRounding = MidpointRounding.AwayFromZero
            }
        };

        var result = new UncertaintyCalculator().Calculate(CreateProject(), profile);

        Assert.Equal(0.16, result.PrecisionStandardUncertainty, precision: 12);
        Assert.Equal(0.54, result.ExpandedUncertainty, precision: 12);
        Assert.Equal(5.3, result.RelativeUncertaintyPercent!.Value, precision: 12);
        Assert.Contains("standardUncertaintyDigits=2", result.Rounding);
    }

    private static UncertaintyResult Calculate(UncertaintyProject project)
    {
        return new UncertaintyCalculator().Calculate(project, TestProfileFactory.Create());
    }

    private static UncertaintyProject CreateProject()
    {
        return new UncertaintyProject
        {
            Name = "Acceptance test",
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
