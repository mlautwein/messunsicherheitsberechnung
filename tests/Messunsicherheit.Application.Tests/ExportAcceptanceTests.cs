using Messunsicherheit.Application.Reports;
using Messunsicherheit.Domain.Formulas;
using Messunsicherheit.Domain.Models;
using Messunsicherheit.Domain.Services;
using Messunsicherheit.Infrastructure.FormulaLibrary;
using Messunsicherheit.Infrastructure.Reports;

namespace Messunsicherheit.Application.Tests;

public sealed class ExportAcceptanceTests
{
    [Fact]
    public async Task JsonCsvAndPdfReports_ContainEveryCalculationWarning()
    {
        var report = await CreateReportWithWarningsAsync();
        Assert.NotEmpty(report.Warnings);

        var directory = Path.Combine(Path.GetTempPath(), Guid.NewGuid().ToString("N"));
        Directory.CreateDirectory(directory);
        var jsonPath = Path.Combine(directory, "report.json");
        var csvPath = Path.Combine(directory, "report.csv");
        var pdfPath = Path.Combine(directory, "report.pdf");

        await new JsonAuditReportExporter().ExportAsync(jsonPath, report);
        await new CsvAuditReportExporter().ExportAsync(csvPath, report);
        await new PdfAuditReportExporter().ExportAsync(pdfPath, report);

        var json = await File.ReadAllTextAsync(jsonPath);
        var csv = await File.ReadAllTextAsync(csvPath);
        var pdf = await File.ReadAllTextAsync(pdfPath);

        foreach (var warning in report.Warnings)
        {
            Assert.Contains(warning.Code, json);
            Assert.Contains(warning.Code, csv);
            Assert.Contains(warning.Code, pdf);
        }
    }

    [Fact]
    public async Task JsonReport_ContainsFormulaTraceAndExplanation()
    {
        var report = await CreateReportWithWarningsAsync();
        var path = Path.Combine(Path.GetTempPath(), $"{Guid.NewGuid():N}.json");

        await new JsonAuditReportExporter().ExportAsync(path, report);

        var json = await File.ReadAllTextAsync(path);
        Assert.Contains("combination.combined-standard-uncertainty", json);
        Assert.Contains("Explain Calculation", json);
    }

    private static async Task<AuditReport> CreateReportWithWarningsAsync()
    {
        var profile = await new FileCalculationProfileRepository(GetFormulaDirectory()).LoadAsync("iso-11352-2025");
        var project = CreateProject();
        var result = new UncertaintyCalculator().Calculate(project, profile);
        return new AuditReportBuilder().Build(project, profile, result) with
        {
            ReportId = "warnings",
            GeneratedAt = new DateTimeOffset(2026, 6, 10, 0, 0, 0, TimeSpan.Zero)
        };
    }

    private static UncertaintyProject CreateProject()
    {
        return new UncertaintyProject
        {
            Name = "Warning report",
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
                    new ConcentrationRange
                    {
                        Name = "working",
                        Lower = 0.0,
                        Upper = 100.0,
                        Unit = "mg/L",
                        UncertaintyPresentation = UncertaintyPresentation.Relative
                    }
                ]
            },
            PrecisionData = new PrecisionDataSet
            {
                Mode = PrecisionDataMode.Replicates,
                Replicates = [10.0, 10.2, 9.8, 10.0],
                Unit = "ug/L"
            },
            BiasData = new BiasDataSet
            {
                Mode = BiasDataMode.SingleReference,
                CorrectionMode = BiasCorrectionMode.NoCorrection,
                References =
                [
                    new ReferenceMeasurement
                    {
                        Name = "CRM",
                        ObservedValues = [10.2, 10.1, 10.3],
                        ReferenceValue = 10.0,
                        ReferenceStandardUncertainty = 0.05,
                        Unit = "mg/L"
                    }
                ],
                Unit = "mg/L"
            },
            ResultContext = new ResultContext
            {
                MeasuredValue = 1.0,
                Unit = "mg/L",
                DecimalPlaces = 4
            }
        };
    }

    private static string GetFormulaDirectory()
    {
        return Path.GetFullPath(Path.Combine(AppContext.BaseDirectory, "../../../../../data/formulas"));
    }
}
