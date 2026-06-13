using System.Text.Json;
using System.Text.Json.Nodes;
using Messunsicherheit.Application.Budget;
using Messunsicherheit.Domain.Models;
using Messunsicherheit.Domain.Services;
using Messunsicherheit.Infrastructure;
using Messunsicherheit.Infrastructure.FormulaLibrary;

namespace Messunsicherheit.Application.Tests;

public sealed class UncertaintyBudgetContributionTests
{
    [Fact]
    public async Task Build_UsesExistingComponentsAndBackendPercentages()
    {
        var (project, result) = await CalculateExampleAsync("NoCorrection");

        var contributions = UncertaintyBudgetContributionBuilder.Build(project, result);

        Assert.Equal(4, contributions.Count);
        Assert.Equal(100.0, contributions.Sum(c => c.RelativeContributionPercent), 9);
        Assert.Contains(contributions, c => c.Id == "precision" && c.Category == "precision");
        Assert.Contains(contributions, c => c.Id == "bias" && c.Category == "bias");
        Assert.Equal(2, contributions.Count(c => c.Category == "additional"));

        foreach (var contribution in contributions)
        {
            Assert.Equal(
                contribution.StandardUncertainty * contribution.StandardUncertainty,
                contribution.VarianceContribution,
                12);
            Assert.InRange(contribution.RelativeContributionPercent, 0.0, 100.0);
        }
    }

    [Fact]
    public async Task Build_UsesResidualBias_WhenCorrectionApplied()
    {
        var (project, result) = await CalculateExampleAsync("CorrectedResult");

        var contributions = UncertaintyBudgetContributionBuilder.Build(project, result);

        var bias = Assert.Single(contributions, c => c.Category == "bias");
        Assert.Equal("bias-residual", bias.Id);
        Assert.Equal(result.BiasResidualStandardUncertainty, bias.StandardUncertainty, 12);
        Assert.Equal(100.0, contributions.Sum(c => c.RelativeContributionPercent), 9);
    }

    [Fact]
    public void Build_ReturnsZeroPercentages_WhenTotalVarianceIsZero()
    {
        var project = new UncertaintyProject
        {
            BiasData = new BiasDataSet(),
            AdditionalComponents =
            [
                new AdditionalUncertaintyComponent { Name = "Null", StandardUncertainty = 0.0 }
            ]
        };
        var result = new UncertaintyResult();

        var contributions = UncertaintyBudgetContributionBuilder.Build(project, result);

        Assert.All(contributions, c => Assert.Equal(0.0, c.RelativeContributionPercent));
    }

    private static async Task<(UncertaintyProject Project, UncertaintyResult Result)> CalculateExampleAsync(
        string correctionMode)
    {
        var node = JsonNode.Parse(await File.ReadAllTextAsync(ExampleProjectPath))!.AsObject();
        node["biasData"]!["correctionMode"] = correctionMode;
        node["additionalComponents"] = new JsonArray(
            new JsonObject
            {
                ["name"] = "Volumen",
                ["standardUncertainty"] = 0.04,
                ["unit"] = "mg/L"
            },
            new JsonObject
            {
                ["name"] = "",
                ["standardUncertainty"] = 0.03,
                ["unit"] = "mg/L"
            });

        var project = JsonSerializer.Deserialize<UncertaintyProject>(
            node.ToJsonString(),
            JsonSerialization.Options)!;

        var profile = await new FileCalculationProfileRepository(FormulaDir).LoadAsync(project.CalculationProfileId);
        var result = new UncertaintyCalculator().Calculate(project, profile);
        return (project, result);
    }

    private static string RepoRoot => Path.GetFullPath(Path.Combine(
        AppContext.BaseDirectory, "..", "..", "..", "..", ".."));

    private static string FormulaDir => Path.Combine(RepoRoot, "data", "formulas");
    private static string ExampleProjectPath => Path.Combine(RepoRoot, "samples", "projects", "example-project.json");
}
