using System.Text;
using System.Text.Json;
using Messunsicherheit.Application.UseCases;
using Messunsicherheit.Application.Validation;
using Messunsicherheit.Domain.Services;
using Messunsicherheit.Infrastructure.FormulaLibrary;
using Messunsicherheit.Infrastructure.Validation;

namespace Messunsicherheit.Application.Tests;

public sealed class ReferenceValidationTests
{
    [Fact]
    public async Task ReferenceTemplates_LoadValidatedAndAllPassAgainstRealCalculator()
    {
        var loads = await new ReferenceValidationRepository().LoadAllAsync(GetReferenceDirectory(), GetSchemaPath());

        Assert.Equal(5, loads.Count);
        Assert.All(loads, load => Assert.Empty(load.SchemaErrors)); // alle Templates schema-gueltig

        var report = await CreateRunner().RunAsync(loads);

        Assert.Equal(ValidationStatus.Passed, report.Status);
        Assert.True(report.Passed);
        Assert.Equal(5, report.SuiteCount);
        Assert.Equal(5, report.CaseCount);
        Assert.Equal(5, report.DummySuiteCount); // alle Templates sind als Dummy markiert
        Assert.All(report.Suites, suite => Assert.Equal(ValidationStatus.Passed, suite.Status));

        var comparisons = report.Suites
            .SelectMany(suite => suite.Results)
            .SelectMany(result => result.FinalResults.Concat(result.IntermediateResults))
            .ToList();
        Assert.NotEmpty(comparisons);
        Assert.All(comparisons, comparison =>
            Assert.True(comparison.Passed, $"{comparison.Name}: Soll {comparison.Expected}, Ist {comparison.ActualText}"));
    }

    [Fact]
    public async Task ReferenceReportExporter_WritesJsonAndPdf()
    {
        var loads = await new ReferenceValidationRepository().LoadAllAsync(GetReferenceDirectory(), GetSchemaPath());
        var report = await CreateRunner().RunAsync(loads);

        var directory = Path.Combine(Path.GetTempPath(), Guid.NewGuid().ToString("N"));
        Directory.CreateDirectory(directory);
        var jsonPath = Path.Combine(directory, "reference-validation.json");
        var pdfPath = Path.Combine(directory, "reference-validation.pdf");

        var exporter = new ReferenceValidationReportExporter();
        await exporter.ExportJsonAsync(jsonPath, report);
        await exporter.ExportPdfAsync(pdfPath, report);

        Assert.True(File.Exists(jsonPath));
        using var json = JsonDocument.Parse(await File.ReadAllTextAsync(jsonPath));
        Assert.Equal("Passed", json.RootElement.GetProperty("status").GetString());
        Assert.Equal(5, json.RootElement.GetProperty("suiteCount").GetInt32());

        var pdf = await File.ReadAllBytesAsync(pdfPath);
        Assert.True(pdf.Length > 0);
        Assert.Equal("%PDF", Encoding.ASCII.GetString(pdf, 0, 4));
    }

    [Fact]
    public async Task StructurallyInvalidReferenceFile_IsReportedInvalidAndNotRun()
    {
        var directory = Path.Combine(Path.GetTempPath(), Guid.NewGuid().ToString("N"));
        Directory.CreateDirectory(directory);
        // 'source' fehlt (required) und 'cases' verletzt minItems -> Schemafehler.
        await File.WriteAllTextAsync(
            Path.Combine(directory, "broken.json"),
            "{ \"schemaVersion\": \"1.0\", \"id\": \"broken\", \"name\": \"Broken\", \"cases\": [] }");

        var loads = await new ReferenceValidationRepository().LoadAllAsync(directory, GetSchemaPath());
        var report = await CreateRunner().RunAsync(loads);

        Assert.Equal(ValidationStatus.Invalid, report.Status);
        var suite = Assert.Single(report.Suites);
        Assert.Equal(ValidationStatus.Invalid, suite.Status);
        Assert.NotEmpty(suite.SchemaErrors);
        Assert.Empty(suite.Results); // ungueltige Datei wird nicht gerechnet
    }

    private static ReferenceValidationRunner CreateRunner()
    {
        var inner = new ValidationRunner(new CalculateUncertaintyUseCase(
            new FileCalculationProfileRepository(GetFormulaDirectory()),
            new UncertaintyCalculator()));
        return new ReferenceValidationRunner(inner);
    }

    private static string GetFormulaDirectory()
    {
        return Path.GetFullPath(Path.Combine(AppContext.BaseDirectory, "../../../../../data/formulas"));
    }

    private static string GetReferenceDirectory()
    {
        return Path.GetFullPath(Path.Combine(AppContext.BaseDirectory, "../../../../../samples/reference-validation"));
    }

    private static string GetSchemaPath()
    {
        return Path.GetFullPath(Path.Combine(AppContext.BaseDirectory, "../../../../../schemas/reference-validation.schema.json"));
    }
}
