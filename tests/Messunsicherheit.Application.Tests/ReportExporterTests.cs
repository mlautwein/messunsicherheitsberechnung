using Messunsicherheit.Application.Reports;
using Messunsicherheit.Domain.Models;
using Messunsicherheit.Domain.Services;
using Messunsicherheit.Infrastructure.FormulaLibrary;
using Messunsicherheit.Infrastructure.Reports;

namespace Messunsicherheit.Application.Tests;

public sealed class ReportExporterTests
{
    [Fact]
    public async Task CsvExporter_WritesStableSummaryFields()
    {
        var report = await CreateReportAsync();
        var path = Path.Combine(Path.GetTempPath(), $"{Guid.NewGuid():N}.csv");

        await new CsvAuditReportExporter().ExportAsync(path, report);

        var content = await File.ReadAllTextAsync(path);
        Assert.Contains("Profile;MethodKind;TopDown;", content);
        Assert.Contains("Result;ReportedValue;10.15;mg/L", content);
        Assert.Contains("Result;ExpandedUncertainty;0.5385;mg/L", content);
    }

    [Fact]
    public async Task PdfExporter_WritesPdfFile()
    {
        var report = await CreateReportAsync();
        var path = Path.Combine(Path.GetTempPath(), $"{Guid.NewGuid():N}.pdf");

        await new PdfAuditReportExporter().ExportAsync(path, report);

        var header = (await File.ReadAllTextAsync(path))[..8];
        Assert.Equal("%PDF-1.4", header);
    }

    private static async Task<AuditReport> CreateReportAsync()
    {
        var repository = new FileCalculationProfileRepository(GetFormulaDirectory());
        var profile = await repository.LoadAsync("iso-11352-2025");
        var project = new UncertaintyProject
        {
            Name = "Report test",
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
                Unit = "mg/L"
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
                MeasuredValue = 10.15,
                Unit = "mg/L",
                DecimalPlaces = 4
            }
        };

        var result = new UncertaintyCalculator().Calculate(project, profile);
        return new AuditReportBuilder().Build(project, profile, result) with
        {
            ReportId = "snapshot",
            GeneratedAt = new DateTimeOffset(2026, 6, 10, 0, 0, 0, TimeSpan.Zero)
        };
    }

    private static string GetFormulaDirectory()
    {
        return Path.GetFullPath(Path.Combine(AppContext.BaseDirectory, "../../../../../data/formulas"));
    }
}
