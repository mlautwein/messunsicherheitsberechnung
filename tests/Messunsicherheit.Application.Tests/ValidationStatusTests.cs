using Messunsicherheit.Application.UseCases;
using Messunsicherheit.Application.Validation;
using Messunsicherheit.Domain.Models;
using Messunsicherheit.Domain.Services;
using Messunsicherheit.Infrastructure.FormulaLibrary;

namespace Messunsicherheit.Application.Tests;

public sealed class ValidationStatusTests
{
    [Fact]
    public async Task ValidSuiteFromJson_PassesSchemaAndRuns()
    {
        var report = await CreateRunner().RunSuiteFromJsonAsync(
            await File.ReadAllTextAsync(GetValidationSuitePath()),
            await File.ReadAllTextAsync(GetSchemaPath()));

        Assert.Equal(ValidationStatus.Passed, report.Status);
        Assert.True(report.Passed);
        Assert.Empty(report.SchemaErrors);
        Assert.Single(report.Results);
    }

    [Fact]
    public async Task ValidSuiteWithWrongExpectation_ReturnsFailed()
    {
        // Schema bleibt gueltig (Zahl), aber der erwartete Wert stimmt nicht -> failed, nicht invalid.
        var suiteJson = (await File.ReadAllTextAsync(GetValidationSuitePath()))
            .Replace("\"expected\": 0.2693", "\"expected\": 9.9999");

        var report = await CreateRunner().RunSuiteFromJsonAsync(suiteJson, await File.ReadAllTextAsync(GetSchemaPath()));

        Assert.Equal(ValidationStatus.Failed, report.Status);
        Assert.False(report.Passed);
        Assert.Empty(report.SchemaErrors);
        Assert.Equal(ValidationStatus.Failed, Assert.Single(report.Results).Status);
    }

    [Fact]
    public async Task StructurallyInvalidSuite_ReturnsInvalidAndIsNotCalculated()
    {
        // schemaVersion verletzt const "1.0", cases verletzt minItems, name fehlt.
        const string invalidSuite = "{ \"schemaVersion\": \"2.0\", \"id\": \"broken\", \"cases\": [] }";

        var report = await CreateRunner().RunSuiteFromJsonAsync(invalidSuite, await File.ReadAllTextAsync(GetSchemaPath()));

        Assert.Equal(ValidationStatus.Invalid, report.Status);
        Assert.NotEmpty(report.SchemaErrors);
        Assert.Empty(report.Results); // ungueltige Suite wird nicht gerechnet
    }

    [Fact]
    public async Task MissingProfile_ReturnsInvalidWithReason()
    {
        var results = await CreateRunner().RunAsync([
            new ValidationCase
            {
                Id = "missing-profile",
                Name = "Fehlendes Profil",
                Project = CreateProject() with { CalculationProfileId = "does-not-exist" }
            }
        ]);

        var result = Assert.Single(results);
        Assert.Equal(ValidationStatus.Invalid, result.Status);
        Assert.False(result.Passed);
        Assert.Contains("Berechnungsprofil nicht gefunden", result.InvalidReason);
    }

    [Fact]
    public async Task UnknownExpectedMetric_ReturnsInvalidWithReason()
    {
        var results = await CreateRunner().RunAsync([
            new ValidationCase
            {
                Id = "unknown-metric",
                Name = "Unbekannte Metrik",
                Project = CreateProject(),
                ExpectedMetrics =
                [
                    new ExpectedMetric { Name = "totallyUnknownMetric", Expected = 1.0, Tolerance = 0.1, Unit = "mg/L" }
                ]
            }
        ]);

        var result = Assert.Single(results);
        Assert.Equal(ValidationStatus.Invalid, result.Status);
        Assert.Contains("nicht auswertbar", result.InvalidReason);
    }

    private static ValidationRunner CreateRunner()
    {
        var repository = new FileCalculationProfileRepository(GetFormulaDirectory());
        return new ValidationRunner(new CalculateUncertaintyUseCase(repository, new UncertaintyCalculator()));
    }

    private static UncertaintyProject CreateProject()
    {
        return new UncertaintyProject
        {
            CalculationProfileId = "iso-11352-2025",
            Method = new MeasurementMethod
            {
                MethodName = "Synthetic",
                Parameter = "P",
                Matrix = "Water",
                Unit = "mg/L",
                CalibrationRange = new NumericRange { Lower = 0.0, Upper = 100.0, Unit = "mg/L" },
                ConcentrationRanges =
                [
                    new ConcentrationRange { Name = "working", Lower = 0.0, Upper = 100.0, Unit = "mg/L", UncertaintyPresentation = UncertaintyPresentation.Relative }
                ],
                UncertaintyMode = UncertaintyMode.Auto
            },
            PrecisionData = new PrecisionDataSet
            {
                Mode = PrecisionDataMode.Replicates,
                Replicates = [10.0, 10.2, 9.8, 10.0],
                Unit = "mg/L"
            },
            BiasData = new BiasDataSet
            {
                Mode = BiasDataMode.SingleReference,
                CorrectionMode = BiasCorrectionMode.NoCorrection,
                References =
                [
                    new ReferenceMeasurement { Name = "CRM", ObservedValues = [10.2, 10.1, 10.3], ReferenceValue = 10.0, ReferenceStandardUncertainty = 0.05, Unit = "mg/L" }
                ],
                Unit = "mg/L"
            },
            ResultContext = new ResultContext { MeasuredValue = 10.15, Unit = "mg/L", DecimalPlaces = 4 }
        };
    }

    private static string GetFormulaDirectory()
    {
        return Path.GetFullPath(Path.Combine(AppContext.BaseDirectory, "../../../../../data/formulas"));
    }

    private static string GetValidationSuitePath()
    {
        return Path.GetFullPath(Path.Combine(AppContext.BaseDirectory, "../../../../../samples/validation/dummy-validation-suite.json"));
    }

    private static string GetSchemaPath()
    {
        return Path.GetFullPath(Path.Combine(AppContext.BaseDirectory, "../../../../../schemas/validation-testcase.schema.json"));
    }
}
