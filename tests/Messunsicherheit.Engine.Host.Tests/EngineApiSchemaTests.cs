using Messunsicherheit.Application.Validation;
using System.Text.Json.Nodes;
using Xunit;

namespace Messunsicherheit.Engine.Host.Tests;

/// <summary>
/// Vertragstests auf Dateiebene: jede committete Beispiel-Datei unter
/// <c>samples/engine-api/</c> muss gegen ihr JSON-Schema unter
/// <c>schemas/engine-api/</c> validieren. Diese Tests brauchen keinen
/// laufenden Engine-Host und sichern, dass Schemata und Beispiele nicht
/// auseinanderlaufen.
/// </summary>
public sealed class EngineApiSchemaTests
{
    public static IEnumerable<object[]> SampleSchemaPairs() => new[]
    {
        new object[] { "calculate.request.json", "calculate.request.schema.json" },
        new object[] { "calculate.response.json", "calculate.response.schema.json" },
        new object[] { "uncertainty-curve.request.json", "uncertainty-curve.request.schema.json" },
        new object[] { "uncertainty-curve.response.json", "uncertainty-curve.response.schema.json" },
        new object[] { "gum-evaluate.request.json", "gum-evaluate.request.schema.json" },
        new object[] { "gum-evaluate.response.json", "gum-evaluate.response.schema.json" },
        new object[] { "montecarlo-run.request.json", "montecarlo-run.request.schema.json" },
        new object[] { "montecarlo-run.response.json", "montecarlo-run.response.schema.json" },
        new object[] { "profiles-describe.request.json", "profiles-describe.request.schema.json" },
        new object[] { "profiles-describe.response.json", "profiles-describe.response.schema.json" },
        new object[] { "explain.request.json", "explain.request.schema.json" },
        new object[] { "explain.response.json", "explain.response.schema.json" },
        new object[] { "validate.request.json", "validate.request.schema.json" },
        new object[] { "validate.response.json", "validate.response.schema.json" },
        new object[] { "export-report.request.json", "export-report.request.schema.json" },
        new object[] { "export-report.response.json", "export-report.response.schema.json" },
        new object[] { "render-report.request.json", "render-report.request.schema.json" },
        new object[] { "render-report.response.json", "render-report.response.schema.json" },
        new object[] { "project-load.request.json", "project-load.request.schema.json" },
        new object[] { "project-load.response.json", "project-load.response.schema.json" },
        new object[] { "project-save.request.json", "project-save.request.schema.json" },
        new object[] { "project-save.response.json", "project-save.response.schema.json" },
    };

    public static IEnumerable<object[]> ErrorSamples() => new[]
    {
        new object[] { "invalid-json.response.json" },
        new object[] { "missing-field.response.json" },
        new object[] { "unknown-profile.response.json" },
        new object[] { "invalid-path.response.json" },
        new object[] { "calculation-error.response.json" },
        new object[] { "export-dir-invalid.response.json" },
    };

    [Theory]
    [MemberData(nameof(SampleSchemaPairs))]
    public void SampleValidatesAgainstSchema(string sampleFile, string schemaFile)
    {
        var instance = File.ReadAllText(EngineApiPaths.Sample(sampleFile));
        var bundledSchema = SchemaBundler.Bundle(EngineApiPaths.Schema(schemaFile), EngineApiPaths.CommonSchema);

        var errors = ValidationSchemaValidator.Validate(instance, bundledSchema);

        Assert.True(errors.Count == 0, $"{sampleFile} verletzt {schemaFile}:\n{string.Join("\n", errors)}");
    }

    [Theory]
    [MemberData(nameof(ErrorSamples))]
    public void ErrorSampleValidatesAgainstErrorSchema(string sampleFile)
    {
        var instance = File.ReadAllText(Path.Combine(EngineApiPaths.ErrorSampleDir, sampleFile));
        var bundledSchema = SchemaBundler.Bundle(EngineApiPaths.Schema("error.response.schema.json"), EngineApiPaths.CommonSchema);

        var errors = ValidationSchemaValidator.Validate(instance, bundledSchema);

        Assert.True(errors.Count == 0, $"{sampleFile} verletzt error.response.schema.json:\n{string.Join("\n", errors)}");
    }

    [Fact]
    public void CalculateRequestSchema_AllowsGumPreparationFieldsAdditively()
    {
        var root = JsonNode.Parse(File.ReadAllText(EngineApiPaths.Sample("calculate.request.json")))!.AsObject();
        var project = root["project"]!.AsObject();
        project["methodKind"] = "Hybrid";
        project["additionalComponents"] = new JsonArray
        {
            new JsonObject
            {
                ["name"] = "Kalibrierschein",
                ["standardUncertainty"] = 0.02,
                ["unit"] = "mg/L",
                ["distribution"] = "rectangular",
                ["divisor"] = 1.7320508075688772,
                ["degreesOfFreedom"] = 20,
                ["source"] = "GUM-Vorphase"
            }
        };
        var bundledSchema = SchemaBundler.Bundle(
            EngineApiPaths.Schema("calculate.request.schema.json"),
            EngineApiPaths.CommonSchema);

        var errors = ValidationSchemaValidator.Validate(root.ToJsonString(), bundledSchema);

        Assert.True(errors.Count == 0, $"GUM-Vorphase-Felder verletzen calculate.request.schema.json:\n{string.Join("\n", errors)}");
    }

    [Fact]
    public void CalculateRequestSchema_AllowsMeasurementModelAdditively()
    {
        // GUM-Welle 1: ein optionales measurementModel (mit Eingangsgroessen,
        // Korrelation und MC-Einstellungen) muss additiv schema-konform sein.
        var root = JsonNode.Parse(File.ReadAllText(EngineApiPaths.Sample("calculate.request.json")))!.AsObject();
        var project = root["project"]!.AsObject();
        project["methodKind"] = "GumGuf";
        project["measurementModel"] = new JsonObject
        {
            ["id"] = "mm-1",
            ["name"] = "Massenkonzentration",
            ["quantitySymbol"] = "rho",
            ["quantityName"] = "Massenkonzentration",
            ["outputUnit"] = "mg/L",
            ["equation"] = "rho = m / V",
            ["inputQuantities"] = new JsonArray
            {
                new JsonObject
                {
                    ["id"] = "x-m",
                    ["symbol"] = "m",
                    ["name"] = "Masse",
                    ["unit"] = "mg",
                    ["estimate"] = 100.5,
                    ["standardUncertainty"] = 0.12,
                    ["uncertaintyType"] = "TypeB",
                    ["distribution"] = "Normal",
                    ["divisor"] = 2.0
                },
                new JsonObject
                {
                    ["id"] = "x-v",
                    ["symbol"] = "V",
                    ["name"] = "Volumen",
                    ["unit"] = "L",
                    ["estimate"] = 10.0,
                    ["standardUncertainty"] = 0.02,
                    ["uncertaintyType"] = "TypeA",
                    ["distribution"] = "Rectangular",
                    ["degreesOfFreedom"] = 9
                }
            },
            ["correlations"] = new JsonArray
            {
                new JsonObject
                {
                    ["leftInputId"] = "x-m",
                    ["rightInputId"] = "x-v",
                    ["coefficient"] = -0.3
                }
            },
            ["monteCarloSettings"] = new JsonObject
            {
                ["runs"] = 1000000,
                ["seed"] = 12345,
                ["coverageProbability"] = 0.95,
                ["intervalType"] = "Symmetric"
            }
        };
        var bundledSchema = SchemaBundler.Bundle(
            EngineApiPaths.Schema("calculate.request.schema.json"),
            EngineApiPaths.CommonSchema);

        var errors = ValidationSchemaValidator.Validate(root.ToJsonString(), bundledSchema);

        Assert.True(errors.Count == 0, $"measurementModel verletzt calculate.request.schema.json:\n{string.Join("\n", errors)}");
    }
}
