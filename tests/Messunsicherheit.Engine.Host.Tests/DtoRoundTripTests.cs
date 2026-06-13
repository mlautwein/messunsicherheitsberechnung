using System.Text.Json;
using Messunsicherheit.Domain.Models;
using Messunsicherheit.Infrastructure;
using Xunit;

namespace Messunsicherheit.Engine.Host.Tests;

/// <summary>
/// DTO-Round-Trip: Engine-Serialisierung produziert wohlgeformtes JSON,
/// das die Domain-Modelle ohne Drift wieder einlesen kann.
/// </summary>
public sealed class DtoRoundTripTests
{
    private static string ExampleProjectPath => Path.GetFullPath(Path.Combine(
        AppContext.BaseDirectory, "..", "..", "..", "..", "..", "samples", "projects", "example-project.json"));

    [Fact]
    public void UncertaintyProject_RoundtripsThroughEngineSerialization()
    {
        var json = File.ReadAllText(ExampleProjectPath);
        var project = JsonSerializer.Deserialize<UncertaintyProject>(json, JsonSerialization.Options)!;
        var response = EngineResponse<UncertaintyProject>.Ok(project);
        var serialized = JsonSerializer.Serialize(response, EngineSerialization.Options);

        using var doc = JsonDocument.Parse(serialized);
        var root = doc.RootElement;

        Assert.Equal("1.0", root.GetProperty("schemaVersion").GetString());
        Assert.Equal("Messunsicherheit", root.GetProperty("engine").GetProperty("name").GetString());

        // Round-Trip: aus Engine-Response zurueck in das Model.
        var inner = root.GetProperty("result");
        var roundtripped = inner.Deserialize<UncertaintyProject>(EngineSerialization.Options);
        Assert.NotNull(roundtripped);
        Assert.Equal(project.Id, roundtripped!.Id);
        Assert.Equal(project.CalculationProfileId, roundtripped.CalculationProfileId);
        Assert.Equal(UncertaintyMethodKind.TopDown, roundtripped.MethodKind);
        Assert.Equal(project.Method.Unit, roundtripped.Method.Unit);
        Assert.Equal(project.PrecisionData.Replicates, roundtripped.PrecisionData.Replicates);
    }

    [Fact]
    public void GumPreparationFields_RoundtripWithoutCalculation()
    {
        var json = File.ReadAllText(ExampleProjectPath);
        var project = JsonSerializer.Deserialize<UncertaintyProject>(json, JsonSerialization.Options)! with
        {
            MethodKind = UncertaintyMethodKind.Hybrid,
            AdditionalComponents =
            [
                new AdditionalUncertaintyComponent
                {
                    Name = "Kalibrierschein",
                    StandardUncertainty = 0.02,
                    Unit = "mg/L",
                    Distribution = "rectangular",
                    Divisor = Math.Sqrt(3.0),
                    DegreesOfFreedom = 20,
                    Source = "GUM-Vorphase"
                }
            ]
        };

        var serialized = JsonSerializer.Serialize(project, EngineSerialization.Options);
        var roundtripped = JsonSerializer.Deserialize<UncertaintyProject>(serialized, EngineSerialization.Options);

        Assert.NotNull(roundtripped);
        Assert.Equal(UncertaintyMethodKind.Hybrid, roundtripped!.MethodKind);
        var component = Assert.Single(roundtripped.AdditionalComponents);
        Assert.Equal("rectangular", component.Distribution);
        Assert.Equal(Math.Sqrt(3.0), component.Divisor);
        Assert.Equal(20, component.DegreesOfFreedom);
    }

    [Fact]
    public void EngineError_SerializesAsStructuredEnvelope()
    {
        var err = new EngineError(EngineErrorCodes.CalculationFailed, "Profil nicht gefunden",
            new Dictionary<string, object?> { ["profileId"] = "iso-11352-2025" });
        var response = EngineResponse<object>.Fail(err);
        var json = JsonSerializer.Serialize(response, EngineSerialization.Options);

        using var doc = JsonDocument.Parse(json);
        var error = doc.RootElement.GetProperty("error");
        Assert.Equal(EngineErrorCodes.CalculationFailed, error.GetProperty("code").GetString());
        Assert.Contains("Profil nicht gefunden", error.GetProperty("message").GetString());
        Assert.Equal("iso-11352-2025", error.GetProperty("details").GetProperty("profileId").GetString());
    }
}
