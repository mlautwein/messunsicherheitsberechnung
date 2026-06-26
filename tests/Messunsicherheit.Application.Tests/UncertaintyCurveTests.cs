using Messunsicherheit.Application.Analysis;
using Messunsicherheit.Application.UseCases;
using Messunsicherheit.Domain.Models;
using Messunsicherheit.Domain.Services;
using Messunsicherheit.Infrastructure.FormulaLibrary;

namespace Messunsicherheit.Application.Tests;

/// <summary>
/// Tests fuer die u(c)-Kurvenauswertung (EvaluateUncertaintyCurveUseCase). Die
/// Auswertung verwendet ausschliesslich die vorhandene Top-down-Berechnung ueber
/// Stuetzstellen; es wird keine GUM-/Monte-Carlo-Logik ausgefuehrt und kein
/// bestehendes calculate-Ergebnis veraendert.
/// </summary>
public sealed class UncertaintyCurveTests
{
    [Fact]
    public async Task EvaluateCurve_ProducesRequestedPointsAcrossRange()
    {
        var useCase = CreateUseCase();

        var result = await useCase.ExecuteAsync(CreateProject(switchConcentration: null), new UncertaintyCurveRange(1.0, 100.0, 10));

        Assert.Equal("iso-11352-2025", result.ProfileId);
        Assert.False(string.IsNullOrWhiteSpace(result.ProfileVersion));
        Assert.Equal("mg/L", result.Unit);
        Assert.Equal(10, result.Points.Count);
        Assert.Equal(1.0, result.Points[0].X, 6);
        Assert.Equal(100.0, result.Points[^1].X, 6);
    }

    [Fact]
    public async Task EvaluateCurve_ExpandedConstant_RelativeDecreasesWithConcentration()
    {
        var useCase = CreateUseCase();

        var result = await useCase.ExecuteAsync(CreateProject(switchConcentration: null), new UncertaintyCurveRange(1.0, 100.0, 8));

        // Die absolute (erweiterte) Unsicherheit ist datengetrieben und damit ueber
        // den Bereich konstant; nur die relative Unsicherheit faellt mit steigender
        // Konzentration. Das ist die fachliche Grundlage des Crossovers.
        var firstExpanded = result.Points[0].ExpandedUncertainty;
        Assert.All(result.Points, p => Assert.Equal(firstExpanded, p.ExpandedUncertainty, 6));

        for (var i = 1; i < result.Points.Count; i++)
        {
            Assert.NotNull(result.Points[i - 1].RelativeUncertaintyPercent);
            Assert.NotNull(result.Points[i].RelativeUncertaintyPercent);
            Assert.True(result.Points[i].RelativeUncertaintyPercent < result.Points[i - 1].RelativeUncertaintyPercent);
        }
    }

    [Fact]
    public async Task EvaluateCurve_ReturnsAbsoluteAndRelativeFunctionSummary()
    {
        var useCase = CreateUseCase();

        var result = await useCase.ExecuteAsync(CreateProject(switchConcentration: null), new UncertaintyCurveRange(1.0, 100.0, 8));

        var firstExpanded = result.Points[0].ExpandedUncertainty;
        Assert.True(result.FunctionSummary.AbsoluteConstantAcrossRange);
        Assert.Equal(firstExpanded, result.FunctionSummary.AbsoluteConstant!.Value, 6);
        Assert.Equal(firstExpanded * 100.0, result.FunctionSummary.RelativeNumeratorPercent!.Value, 6);
        Assert.Contains("U_abs(c)", result.FunctionSummary.AbsoluteExpression);
        Assert.Contains("U_rel(c)", result.FunctionSummary.RelativeExpression);
    }

    [Fact]
    public async Task EvaluateCurve_WithSwitchConcentrationInRange_ReturnsCrossover()
    {
        var useCase = CreateUseCase();

        var result = await useCase.ExecuteAsync(CreateProject(switchConcentration: 5.0), new UncertaintyCurveRange(1.0, 100.0, 10));

        Assert.NotNull(result.Crossover);
        Assert.Equal(5.0, result.Crossover!.X, 6);
        Assert.True(result.Crossover.AbsoluteValue > 0);
        Assert.True(result.Crossover.RelativeValue > 0);
        Assert.DoesNotContain(result.Warnings, w => w.Code == "curve.crossover-undetermined");
    }

    [Fact]
    public async Task EvaluateCurve_WithoutSwitchConcentration_OmitsCrossoverAndWarns()
    {
        var useCase = CreateUseCase();

        var result = await useCase.ExecuteAsync(CreateProject(switchConcentration: null), new UncertaintyCurveRange(1.0, 100.0, 5));

        Assert.Null(result.Crossover);
        Assert.Contains(result.Warnings, w => w.Code == "curve.crossover-undetermined");
    }

    [Fact]
    public async Task EvaluateCurve_SwitchConcentrationOutsideRange_OmitsCrossover()
    {
        var useCase = CreateUseCase();

        // switchConcentration ausserhalb [min,max] -> nicht fachlich bestimmbar.
        var result = await useCase.ExecuteAsync(CreateProject(switchConcentration: 500.0), new UncertaintyCurveRange(1.0, 100.0, 5));

        Assert.Null(result.Crossover);
        Assert.Contains(result.Warnings, w => w.Code == "curve.crossover-undetermined");
    }

    [Theory]
    [InlineData(10.0, 10.0, 5)]
    [InlineData(100.0, 1.0, 5)]
    [InlineData(1.0, 100.0, 1)]
    [InlineData(1.0, 100.0, 0)]
    public async Task EvaluateCurve_InvalidRange_Throws(double min, double max, int points)
    {
        var useCase = CreateUseCase();

        await Assert.ThrowsAsync<ArgumentException>(() =>
            useCase.ExecuteAsync(CreateProject(switchConcentration: null), new UncertaintyCurveRange(min, max, points)));
    }

    private static EvaluateUncertaintyCurveUseCase CreateUseCase() =>
        new(new FileCalculationProfileRepository(GetFormulaDirectory()), new UncertaintyCalculator());

    private static string GetFormulaDirectory() =>
        Path.GetFullPath(Path.Combine(AppContext.BaseDirectory, "../../../../../data/formulas"));

    private static UncertaintyProject CreateProject(double? switchConcentration)
    {
        return new UncertaintyProject
        {
            CalculationProfileId = "iso-11352-2025",
            Method = new MeasurementMethod
            {
                MethodName = "Synthetic",
                Parameter = "P",
                Matrix = "Water",
                Unit = "mg/L",
                CalibrationRange = new NumericRange { Lower = 0.0, Upper = 1000.0, Unit = "mg/L" },
                ConcentrationRanges =
                [
                    new ConcentrationRange
                    {
                        Name = "working",
                        Lower = 0.0,
                        Upper = 1000.0,
                        Unit = "mg/L",
                        UncertaintyPresentation = UncertaintyPresentation.Relative,
                        SwitchConcentration = switchConcentration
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
