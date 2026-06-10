using Messunsicherheit.Application.UseCases;
using Messunsicherheit.Application.Validation;
using Messunsicherheit.Domain.Services;
using Messunsicherheit.Infrastructure.FormulaLibrary;
using Messunsicherheit.Infrastructure.Persistence;
using Messunsicherheit.Infrastructure.Validation;

namespace Messunsicherheit.Application.Tests;

public sealed class ValidationModuleTests
{
    [Fact]
    public async Task ValidationSuite_LoadsAndComparesFinalAndIntermediateResults()
    {
        var suite = await new JsonValidationCaseRepository().LoadSuiteAsync(GetValidationSuitePath());
        var runner = CreateRunner();

        var report = await runner.RunSuiteAsync(suite);

        Assert.True(report.Passed);
        var result = Assert.Single(report.Results);
        Assert.Contains(result.FinalResults, comparison => comparison.Name == "combinedStandardUncertainty" && comparison.Passed);
        Assert.Contains(result.IntermediateResults, comparison => comparison.Name.Contains("precision-replicates.intermediate.mean") && comparison.Passed);
        Assert.Empty(result.MissingWarningCodes);
    }

    [Fact]
    public async Task ValidationReportExporter_WritesJsonAndMarkdown()
    {
        var suite = await new JsonValidationCaseRepository().LoadSuiteAsync(GetValidationSuitePath());
        var report = await CreateRunner().RunSuiteAsync(suite);
        var directory = Path.Combine(Path.GetTempPath(), Guid.NewGuid().ToString("N"));
        Directory.CreateDirectory(directory);
        var jsonPath = Path.Combine(directory, "validation-report.json");
        var markdownPath = Path.Combine(directory, "validation-report.md");

        var exporter = new JsonValidationReportExporter();
        await exporter.ExportJsonAsync(jsonPath, report);
        await exporter.ExportMarkdownAsync(markdownPath, report);

        Assert.True(File.Exists(jsonPath));
        var markdown = await File.ReadAllTextAsync(markdownPath);
        Assert.Contains("# Validierungsbericht", markdown);
        Assert.Contains("combinedStandardUncertainty", markdown);
    }

    private static ValidationRunner CreateRunner()
    {
        var repository = new FileCalculationProfileRepository(GetFormulaDirectory());
        var useCase = new CalculateUncertaintyUseCase(repository, new UncertaintyCalculator());
        return new ValidationRunner(useCase);
    }

    private static string GetFormulaDirectory()
    {
        return Path.GetFullPath(Path.Combine(AppContext.BaseDirectory, "../../../../../data/formulas"));
    }

    private static string GetValidationSuitePath()
    {
        return Path.GetFullPath(Path.Combine(AppContext.BaseDirectory, "../../../../../samples/validation/dummy-validation-suite.json"));
    }
}

