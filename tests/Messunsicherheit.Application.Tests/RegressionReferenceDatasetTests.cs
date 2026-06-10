using Messunsicherheit.Application.UseCases;
using Messunsicherheit.Application.Validation;
using Messunsicherheit.Domain.Services;
using Messunsicherheit.Infrastructure.FormulaLibrary;
using Messunsicherheit.Infrastructure.Persistence;

namespace Messunsicherheit.Application.Tests;

public sealed class RegressionReferenceDatasetTests
{
    [Fact]
    public async Task DummyReferenceDataset_PassesConfiguredTolerances()
    {
        var suite = await new JsonValidationCaseRepository().LoadSuiteAsync(GetValidationSuitePath());
        var runner = new ValidationRunner(new CalculateUncertaintyUseCase(
            new FileCalculationProfileRepository(GetFormulaDirectory()),
            new UncertaintyCalculator()));

        var report = await runner.RunSuiteAsync(suite);

        Assert.True(report.Passed);
        Assert.All(report.Results.SelectMany(result => result.FinalResults), comparison => Assert.True(comparison.Passed));
        Assert.All(report.Results.SelectMany(result => result.IntermediateResults), comparison => Assert.True(comparison.Passed));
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

