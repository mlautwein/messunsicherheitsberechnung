using System.Text;
using System.Text.Json;
using Messunsicherheit.Domain.Models;
using Messunsicherheit.Infrastructure;
using Xunit;

namespace Messunsicherheit.Engine.Host.Tests;

/// <summary>
/// Wertgleichheit zwischen Engine-API und dem bestehenden Rechenkern bzw.
/// dessen Export-Pfaden. Beweist, dass die neue Engine-Schale die Semantik
/// des Audit-/Berechnungs-Pfads nicht veraendert.
/// </summary>
public sealed class ValueEquivalenceTests
{
    private static string FormulaDirectory => Path.GetFullPath(Path.Combine(
        AppContext.BaseDirectory, "..", "..", "..", "..", "..", "data", "formulas"));

    private static string ExampleProjectPath => Path.GetFullPath(Path.Combine(
        AppContext.BaseDirectory, "..", "..", "..", "..", "..", "samples", "projects", "example-project.json"));

    [Fact]
    public async Task CalculateResponse_HasIdenticalUncertaintyValuesAsUseCase()
    {
        var json = await File.ReadAllTextAsync(ExampleProjectPath);
        var project = JsonSerializer.Deserialize<UncertaintyProject>(json, JsonSerialization.Options)
            ?? throw new InvalidOperationException("Beispielprojekt nicht ladbar.");

        // Engine-Pfad: ueber EngineService
        var engine = new EngineService(FormulaDirectory);
        var (engineResult, _) = await engine.CalculateAsync(project, CancellationToken.None);

        // Direkter Pfad: ueber bestehende UseCases (gleiche Komposition wie die Avalonia-UI heute)
        var profiles = new Messunsicherheit.Infrastructure.FormulaLibrary.FileCalculationProfileRepository(FormulaDirectory);
        var calc = new Messunsicherheit.Domain.Services.UncertaintyCalculator();
        var useCase = new Messunsicherheit.Application.UseCases.CalculateUncertaintyUseCase(profiles, calc);
        var direct = await useCase.ExecuteAsync(project);

        // Felderweiser Vergleich der Engine-Berechnung gegen die direkte Rechenkern-Berechnung.
        // Toleranz 1e-12: identische Inputs muessen byte-gleiche Doubles liefern.
        Assert.Equal(direct.PrecisionStandardUncertainty, engineResult.PrecisionStandardUncertainty, 12);
        Assert.Equal(direct.BiasStandardUncertainty, engineResult.BiasStandardUncertainty, 12);
        Assert.Equal(direct.BiasResidualStandardUncertainty, engineResult.BiasResidualStandardUncertainty, 12);
        Assert.Equal(direct.CombinedStandardUncertainty, engineResult.CombinedStandardUncertainty, 12);
        Assert.Equal(direct.ExpandedUncertainty, engineResult.ExpandedUncertainty, 12);
        Assert.Equal(direct.ReportedValue, engineResult.ReportedValue, 12);
        Assert.Equal(UncertaintyMethodKind.TopDown, engineResult.MethodKind);
        Assert.Equal(direct.ReportedStandardUncertainty, engineResult.ReportedStandardUncertainty, 12);
        Assert.Equal(direct.ReportedExpandedUncertainty, engineResult.ReportedExpandedUncertainty, 12);
        Assert.Equal(direct.AbsoluteUncertainty, engineResult.AbsoluteUncertainty, 12);
        if (direct.RelativeUncertaintyPercent is { } drp && engineResult.RelativeUncertaintyPercent is { } erp)
        {
            Assert.Equal(drp, erp, 12);
        }
    }

    [Fact]
    public async Task EngineResponse_PreservesInvariantCultureFormatting()
    {
        // Verifikation: Dezimaltrenner ist '.', kein Kultur-spezifisches Format.
        // Wird in der jetzigen Hosobgebung garantiert (InvariantGlobalization=true), aber
        // der Test schuetzt gegen spaetere Regressionen, falls jemand das aufweicht.
        var json = await File.ReadAllTextAsync(ExampleProjectPath);
        var project = JsonSerializer.Deserialize<UncertaintyProject>(json, JsonSerialization.Options)!;
        var engine = new EngineService(FormulaDirectory);
        var (result, _) = await engine.CalculateAsync(project, CancellationToken.None);

        var response = EngineResponse<CalculateResponse>.Ok(
            new CalculateResponse(
                result,
                new ProfileHeader("iso-11352-2025", "ISO 11352:2025", "ISO"),
                result.Warnings,
                EngineResponseMetadata.BuildContributions(project, result)));
        var serialized = JsonSerializer.Serialize(response, EngineSerialization.Options);

        Assert.DoesNotContain("10,", serialized); // keine deutsch-/europaische Kommazahl
        Assert.Contains("\"schemaVersion\":", serialized);
        Assert.Contains("\"engine\":", serialized);
    }
}
