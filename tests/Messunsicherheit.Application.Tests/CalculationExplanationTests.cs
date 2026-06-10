using System.Text.Json;
using Messunsicherheit.Application.Explanation;
using Messunsicherheit.Domain.Formulas;
using Messunsicherheit.Domain.Models;
using Messunsicherheit.Domain.Services;
using Messunsicherheit.Infrastructure.FormulaLibrary;

namespace Messunsicherheit.Application.Tests;

public sealed class CalculationExplanationTests
{
    [Fact]
    public async Task Explain_ReturnsCombinedAndExpandedUncertaintyDetails()
    {
        var (result, profile) = await CalculateAsync();
        var explanation = new CalculationExplanationService().Explain(
            result,
            profile,
            [
                "combination.combined-standard-uncertainty",
                "combination.expanded-uncertainty"
            ]);

        Assert.Equal(2, explanation.Items.Count);

        var combined = explanation.Items.Single(item => item.FormulaId == "combination.combined-standard-uncertainty");
        Assert.Equal("combinedStandardUncertainty", combined.ResultName);
        Assert.Equal("u_c = sqrt(u_precision^2 + u_bias^2 + sum(u_additional^2))", combined.MathematicalNotation);
        Assert.Contains(combined.Variables, variable => variable.Name == "u_precision");
        Assert.Contains(combined.InsertedValues, value => value.Name == "u_bias");
        Assert.Equal("mg/L", combined.Unit);
        Assert.Contains("ISO 11352:2025", combined.SourceReference);

        var expanded = explanation.Items.Single(item => item.FormulaId == "combination.expanded-uncertainty");
        Assert.Equal("expandedUncertainty", expanded.ResultName);
        Assert.Contains(expanded.InsertedValues, value => value.Name == "k" && value.Value == "2");
        Assert.Equal("U = k * u_c", expanded.MathematicalNotation);
    }

    [Fact]
    public async Task Renderers_ProduceUiMarkdownPdfSectionAndJson()
    {
        var (result, profile) = await CalculateAsync();
        var explanation = new CalculationExplanationService().Explain(
            result,
            profile,
            [
                "combination.combined-standard-uncertainty",
                "combination.expanded-uncertainty"
            ]);

        var viewModel = CalculationExplanationRenderers.ToViewModel(explanation);
        var markdown = CalculationExplanationRenderers.ToMarkdown(explanation);
        var pdfSection = CalculationExplanationRenderers.ToPdfReportSection(explanation);
        var json = CalculationExplanationRenderers.ToJson(explanation);

        Assert.Equal("Explain Calculation", viewModel.Title);
        Assert.Contains(viewModel.Items, item => item.Header.Contains("combinedStandardUncertainty", StringComparison.Ordinal));
        Assert.Contains("## combinedStandardUncertainty", markdown);
        Assert.Contains("Formel: `U = k * u_c`", markdown);
        Assert.Contains(pdfSection.Lines, line => line.Contains("expandedUncertainty", StringComparison.Ordinal));

        using var parsedJson = JsonDocument.Parse(json);
        Assert.Equal("Explain Calculation", parsedJson.RootElement.GetProperty("title").GetString());
    }

    private static async Task<(UncertaintyResult Result, CalculationProfile Profile)> CalculateAsync()
    {
        var repository = new FileCalculationProfileRepository(GetFormulaDirectory());
        var profile = await repository.LoadAsync("iso-11352-2025");
        var project = new UncertaintyProject
        {
            CalculationProfileId = "iso-11352-2025",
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

        return (new UncertaintyCalculator().Calculate(project, profile), profile);
    }

    private static string GetFormulaDirectory()
    {
        return Path.GetFullPath(Path.Combine(AppContext.BaseDirectory, "../../../../../data/formulas"));
    }
}
