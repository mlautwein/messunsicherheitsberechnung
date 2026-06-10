using Messunsicherheit.Domain.Services;
using Messunsicherheit.Infrastructure.FormulaLibrary;
using Messunsicherheit.Infrastructure.Persistence;

namespace Messunsicherheit.Application.Tests;

public sealed class FormulaMetadataAcceptanceTests
{
    [Fact]
    public async Task ConfiguredFormulas_HaveIdsExpressionsAndSourceReferences()
    {
        var profile = await new FileCalculationProfileRepository(GetFormulaDirectory()).LoadAsync("iso-11352-2025");

        Assert.NotEmpty(profile.Formulas);
        Assert.All(profile.Formulas, formula =>
        {
            Assert.False(string.IsNullOrWhiteSpace(formula.Id));
            Assert.False(string.IsNullOrWhiteSpace(formula.Expression));
            Assert.False(string.IsNullOrWhiteSpace(formula.Source));
        });
    }

    [Fact]
    public async Task CalculationTrace_UsesConfiguredFormulaSources()
    {
        var profile = await new FileCalculationProfileRepository(GetFormulaDirectory()).LoadAsync("iso-11352-2025");
        var project = (await new JsonProjectRepository().LoadAsync(GetExampleProjectPath())) with
        {
            CalculationProfileId = "iso-11352-2025"
        };

        var result = new UncertaintyCalculator().Calculate(project, profile);

        Assert.All(result.Trace, step =>
        {
            Assert.False(string.IsNullOrWhiteSpace(step.FormulaId));
            Assert.False(string.IsNullOrWhiteSpace(step.SourceReference));
        });
    }

    private static string GetFormulaDirectory()
    {
        return Path.GetFullPath(Path.Combine(AppContext.BaseDirectory, "../../../../../data/formulas"));
    }

    private static string GetExampleProjectPath()
    {
        return Path.GetFullPath(Path.Combine(AppContext.BaseDirectory, "../../../../../samples/projects/example-project.json"));
    }
}
