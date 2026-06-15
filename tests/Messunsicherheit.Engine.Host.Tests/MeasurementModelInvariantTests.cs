using System.Text.Json;
using Messunsicherheit.Domain.Models;
using Messunsicherheit.Infrastructure;
using Xunit;

namespace Messunsicherheit.Engine.Host.Tests;

/// <summary>
/// GUM-Welle 1 Invariante: Ein Projekt mit <c>measurementModel</c> (und
/// methodKind != TopDown) darf den bestehenden Rechenkern NICHT veraendern.
/// Die Engine rechnet weiterhin Top-down (ISO 11352) aus Praezisions-/Biasdaten
/// und markiert das Ergebnis explizit als <c>TopDown</c>. Es findet KEINE
/// GUF-/Monte-Carlo-Berechnung statt; das Messmodell wird ignoriert.
/// </summary>
public sealed class MeasurementModelInvariantTests
{
    private static string GumExampleProjectPath => Path.GetFullPath(Path.Combine(
        AppContext.BaseDirectory, "..", "..", "..", "..", "..", "samples", "projects", "gum-measurement-model-example.json"));

    [Fact]
    public async Task ProjectWithMeasurementModel_StillCalculatesTopDown()
    {
        var json = await File.ReadAllTextAsync(GumExampleProjectPath);
        var project = JsonSerializer.Deserialize<UncertaintyProject>(json, JsonSerialization.Options)!;

        // Vorbedingung: Das Projekt traegt ein Messmodell und ist als GumGuf markiert.
        Assert.NotNull(project.MeasurementModel);
        Assert.Equal(UncertaintyMethodKind.GumGuf, project.MethodKind);

        var engine = new EngineService(EngineApiPaths.FormulaDir);
        var (result, _) = await engine.CalculateAsync(project, CancellationToken.None);

        // Der Rechenkern bleibt Top-down: Ergebnis explizit TopDown markiert ...
        Assert.Equal(UncertaintyMethodKind.TopDown, result.MethodKind);
        // ... und aus den Praezisionsdaten abgeleitet (Messmodell ignoriert).
        Assert.True(result.CombinedStandardUncertainty > 0);
        Assert.True(result.PrecisionStandardUncertainty > 0);
    }
}
