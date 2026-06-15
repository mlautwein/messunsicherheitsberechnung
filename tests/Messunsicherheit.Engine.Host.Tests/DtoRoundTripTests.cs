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

    private static string GumExampleProjectPath => Path.GetFullPath(Path.Combine(
        AppContext.BaseDirectory, "..", "..", "..", "..", "..", "samples", "projects", "gum-measurement-model-example.json"));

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
    public void ProjectWithoutMeasurementModel_OmitsFieldEntirely()
    {
        // Additiv & rueckwaertskompatibel: ein TopDown-Projekt ohne Messmodell
        // bleibt byte-identisch und schreibt KEIN measurementModel-Feld.
        var json = File.ReadAllText(ExampleProjectPath);
        var project = JsonSerializer.Deserialize<UncertaintyProject>(json, JsonSerialization.Options)!;

        Assert.Null(project.MeasurementModel);
        var serialized = JsonSerializer.Serialize(project, EngineSerialization.Options);
        Assert.DoesNotContain("measurementModel", serialized);

        using var doc = JsonDocument.Parse(serialized);
        Assert.False(doc.RootElement.TryGetProperty("measurementModel", out _));
    }

    [Fact]
    public void MeasurementModel_RoundtripsFullyWithoutCalculation()
    {
        var json = File.ReadAllText(GumExampleProjectPath);
        var project = JsonSerializer.Deserialize<UncertaintyProject>(json, JsonSerialization.Options)!;

        // Methodenwahl bleibt erhalten, der Rechenkern ist NICHT involviert.
        Assert.Equal(UncertaintyMethodKind.GumGuf, project.MethodKind);
        var model = project.MeasurementModel;
        Assert.NotNull(model);
        Assert.Equal("rho = m / V", model!.Equation);
        Assert.Equal("rho", model.QuantitySymbol);
        Assert.Equal("mg/L", model.OutputUnit);
        Assert.Equal(2, model.InputQuantities.Count);

        // Voller Round-Trip ueber die Engine-Serialisierung.
        var serialized = JsonSerializer.Serialize(project, EngineSerialization.Options);
        var roundtripped = JsonSerializer.Deserialize<UncertaintyProject>(serialized, EngineSerialization.Options)!;

        var rmodel = roundtripped.MeasurementModel!;
        Assert.Equal(model.Id, rmodel.Id);
        Assert.Equal(model.InputQuantities.Count, rmodel.InputQuantities.Count);

        var mass = rmodel.InputQuantities[0];
        Assert.Equal("m", mass.Symbol);
        Assert.Equal(UncertaintyType.TypeB, mass.UncertaintyType);
        Assert.Equal("Normal", mass.Distribution);
        Assert.Equal(2.0, mass.Divisor);
        Assert.Null(mass.SensitivityCoefficient);

        var mc = rmodel.MonteCarloSettings!;
        Assert.Equal(1_000_000, mc.Runs);
        Assert.Equal(12345, mc.Seed);
        Assert.Equal(0.95, mc.CoverageProbability);
        Assert.Equal(McIntervalType.Symmetric, mc.IntervalType);
    }

    [Fact]
    public void MeasurementModel_WithCorrelations_Roundtrips()
    {
        var model = new MeasurementModel
        {
            Id = "mm-1",
            Name = "Test",
            QuantitySymbol = "Y",
            QuantityName = "Ergebnis",
            OutputUnit = "mg/L",
            Equation = "Y = a + b",
            InputQuantities =
            [
                new InputQuantity { Id = "a", Symbol = "a", Name = "A", Unit = "mg/L", Estimate = 1.0, StandardUncertainty = 0.1, UncertaintyType = UncertaintyType.TypeA, Distribution = "Normal", DegreesOfFreedom = 9 },
                new InputQuantity { Id = "b", Symbol = "b", Name = "B", Unit = "mg/L", Estimate = 2.0, StandardUncertainty = 0.2, UncertaintyType = UncertaintyType.TypeB, Distribution = "Triangular" }
            ],
            Correlations =
            [
                new Correlation { LeftInputId = "a", RightInputId = "b", Coefficient = -0.5 }
            ]
        };

        var serialized = JsonSerializer.Serialize(model, EngineSerialization.Options);
        var roundtripped = JsonSerializer.Deserialize<MeasurementModel>(serialized, EngineSerialization.Options)!;

        var corr = Assert.Single(roundtripped.Correlations);
        Assert.Equal("a", corr.LeftInputId);
        Assert.Equal("b", corr.RightInputId);
        Assert.Equal(-0.5, corr.Coefficient);
        Assert.Null(roundtripped.MonteCarloSettings);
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
