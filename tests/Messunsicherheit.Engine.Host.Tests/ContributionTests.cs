using System.Text.Json;
using System.Text.Json.Nodes;
using Xunit;
using Messunsicherheit.Domain.Models;
using Messunsicherheit.Infrastructure;

namespace Messunsicherheit.Engine.Host.Tests;

/// <summary>
/// Unsicherheitsbudget 2.0 (docs/17, Ausbaustufe A): Die Beitragszerlegung
/// inkl. Prozentanteilen wird AUSSCHLIESSLICH im Backend berechnet. Diese
/// Tests sichern Zusammensetzung, Residual-Auswahl und Prozentsumme ab —
/// ohne den Rechenkern zu veraendern (reine Ableitung aus Result + Projekt).
/// </summary>
public class ContributionTests
{
    private static async Task<(UncertaintyProject Project, UncertaintyResult Result)> CalculateExampleAsync(
        string correctionMode)
    {
        // Domain-Modelle sind init-only — Varianten werden ueber das JSON des
        // Beispielprojekts erzeugt (additiv: Korrekturmodus + 2 Komponenten).
        var node = JsonNode.Parse(await File.ReadAllTextAsync(EngineApiPaths.ExampleProjectPath))!.AsObject();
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

        var engine = new EngineService(EngineApiPaths.FormulaDir);
        var (result, _) = await engine.CalculateAsync(project, CancellationToken.None);
        return (project, result);
    }

    [Fact]
    public async Task Contributions_SumToHundredPercent_AndCarryCategories()
    {
        var (project, result) = await CalculateExampleAsync("NoCorrection");
        var contributions = EngineResponseMetadata.BuildContributions(project, result);

        Assert.Equal(4, contributions.Count); // precision + bias + 2 Zusatzkomponenten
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

        // Unbenannte Zusatzkomponente bekommt ein nummeriertes Fallback-Label.
        Assert.Contains(contributions, c => c.Id == "additional-2" && c.Label.Contains("2"));
    }

    [Fact]
    public async Task Contributions_UseResidualBias_WhenCorrectionApplied()
    {
        var (project, result) = await CalculateExampleAsync("CorrectedResult");
        var contributions = EngineResponseMetadata.BuildContributions(project, result);

        // Bei aktiver Korrektur geht der RESTanteil des Bias ins Budget ein —
        // konsistent zur Residual-Kombination des Rechenkerns.
        var bias = Assert.Single(contributions, c => c.Category == "bias");
        Assert.Equal("bias-residual", bias.Id);
        Assert.Equal(result.BiasResidualStandardUncertainty, bias.StandardUncertainty, 12);
        Assert.Equal(100.0, contributions.Sum(c => c.RelativeContributionPercent), 9);
    }

    [Fact]
    public async Task ExportMetadata_CarriesBudgetMethodAndNullValidationSummary()
    {
        var (project, result) = await CalculateExampleAsync("NoCorrection");
        var metadata = EngineResponseMetadata.BuildExportMetadata(
            project,
            new ProfileHeader("iso-11352-2025", "ISO 11352:2025", "ISO"),
            result);

        Assert.Equal(4, metadata.BudgetData.Count);
        Assert.Equal(project.Method.Parameter, metadata.Method.Parameter);
        Assert.Equal("iso-11352-2025", metadata.Method.ProfileId);
        Assert.Equal(UncertaintyMethodKind.TopDown, metadata.Method.MethodKind);
        // Vorbereitung fuer reports:render: Struktur vorhanden, noch ohne Lauf.
        Assert.Null(metadata.ValidationSummary);
    }
}
