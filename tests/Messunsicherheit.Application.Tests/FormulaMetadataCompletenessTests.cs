using Messunsicherheit.Application.Explanation;
using Messunsicherheit.Domain.Models;
using Messunsicherheit.Domain.Services;
using Messunsicherheit.Infrastructure.FormulaLibrary;

namespace Messunsicherheit.Application.Tests;

public sealed class FormulaMetadataCompletenessTests
{
    [Fact]
    public async Task AllConfiguredFormulas_HaveCompleteInputAndOutputMetadata()
    {
        var profile = await new FileCalculationProfileRepository(GetFormulaDirectory()).LoadAsync("iso-11352-2025");

        Assert.NotEmpty(profile.Formulas);
        Assert.All(profile.Formulas, formula =>
        {
            Assert.False(string.IsNullOrWhiteSpace(formula.Id));
            Assert.NotEmpty(formula.Inputs);
            Assert.NotEmpty(formula.Outputs);

            foreach (var parameter in formula.Inputs.Concat(formula.Intermediates).Concat(formula.Outputs))
            {
                Assert.False(string.IsNullOrWhiteSpace(parameter.Name), $"{formula.Id}: Parametername fehlt.");
                Assert.False(string.IsNullOrWhiteSpace(parameter.Symbol), $"{formula.Id}/{parameter.Name}: Symbol fehlt.");
                Assert.False(string.IsNullOrWhiteSpace(parameter.Description), $"{formula.Id}/{parameter.Name}: Beschreibung fehlt.");
                Assert.False(string.IsNullOrWhiteSpace(parameter.UnitRole), $"{formula.Id}/{parameter.Name}: Einheitstyp fehlt.");
            }
        });
    }

    [Fact]
    public async Task Explanation_ForRichTrace_HasNoGenericPlaceholders()
    {
        var profile = await new FileCalculationProfileRepository(GetFormulaDirectory()).LoadAsync("iso-11352-2025");
        var result = new UncertaintyCalculator().Calculate(CreateRichProject(), profile);

        var explanation = new CalculationExplanationService().Explain(result, profile);
        var markdown = CalculationExplanationRenderers.ToMarkdown(explanation);

        // Die frueheren generischen Platzhalter duerfen nirgends mehr auftauchen.
        Assert.DoesNotContain("Nicht im Formelprofil", markdown);
        Assert.DoesNotContain("Konfigurierter ", markdown);

        Assert.NotEmpty(explanation.Items);
        Assert.All(explanation.Items, item =>
        {
            Assert.NotEmpty(item.Variables);
            Assert.All(item.Variables, variable =>
            {
                Assert.False(string.IsNullOrWhiteSpace(variable.Symbol));
                Assert.False(string.IsNullOrWhiteSpace(variable.Meaning));
                Assert.DoesNotContain("Nicht im Formelprofil", variable.Meaning);
            });
        });

        // Der reichhaltige Trace deckt insbesondere die Formeln mit dynamischen Trace-Schluesseln ab.
        var formulaIds = result.Trace.Select(step => step.FormulaId).ToHashSet();
        Assert.Contains("precision.pooled-standard-deviation", formulaIds);
        Assert.Contains("bias.multiple-references", formulaIds);
        Assert.Contains("combination.additional-components", formulaIds);
        Assert.Contains("bias.residual-standard-uncertainty", formulaIds);
    }

    private static UncertaintyProject CreateRichProject()
    {
        return new UncertaintyProject
        {
            CalculationProfileId = "iso-11352-2025",
            Method = new MeasurementMethod
            {
                MethodName = "Rich",
                Parameter = "P",
                Matrix = "Water",
                Unit = "mg/L",
                CalibrationRange = new NumericRange { Lower = 0.0, Upper = 100.0, Unit = "mg/L" },
                ConcentrationRanges =
                [
                    new ConcentrationRange { Name = "working", Lower = 0.0, Upper = 100.0, Unit = "mg/L", UncertaintyPresentation = UncertaintyPresentation.Relative }
                ],
                UncertaintyMode = UncertaintyMode.Auto
            },
            PrecisionData = new PrecisionDataSet
            {
                Mode = PrecisionDataMode.PooledGroups,
                Groups =
                [
                    new PrecisionGroup { Name = "Tag 1", Values = [10.0, 10.2, 9.8] },
                    new PrecisionGroup { Name = "Tag 2", Values = [10.1, 9.9, 10.0] }
                ],
                Unit = "mg/L"
            },
            BiasData = new BiasDataSet
            {
                Mode = BiasDataMode.MultipleReferences,
                CorrectionMode = BiasCorrectionMode.CorrectedResult,
                References =
                [
                    new ReferenceMeasurement { Name = "CRM-1", ObservedValues = [10.2, 10.1, 10.3], ReferenceValue = 10.0, ReferenceStandardUncertainty = 0.05, Unit = "mg/L" },
                    new ReferenceMeasurement { Name = "CRM-2", ObservedValues = [20.2, 20.0, 20.1], ReferenceValue = 20.0, ReferenceStandardUncertainty = 0.08, Unit = "mg/L" }
                ],
                Unit = "mg/L"
            },
            AdditionalComponents =
            [
                new AdditionalUncertaintyComponent { Name = "Probenvorbereitung", StandardUncertainty = 0.03, Unit = "mg/L", Source = "Labor" }
            ],
            ResultContext = new ResultContext { MeasuredValue = 10.15, Unit = "mg/L", DecimalPlaces = 4 }
        };
    }

    private static string GetFormulaDirectory()
    {
        return Path.GetFullPath(Path.Combine(AppContext.BaseDirectory, "../../../../../data/formulas"));
    }
}
