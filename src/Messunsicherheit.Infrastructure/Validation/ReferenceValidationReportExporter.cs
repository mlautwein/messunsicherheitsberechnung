using System.Globalization;
using System.Text.Json;
using Messunsicherheit.Application.Validation;
using Messunsicherheit.Infrastructure.Reports;

namespace Messunsicherheit.Infrastructure.Validation;

/// <summary>Erzeugt JSON- und PDF-Berichte fuer einen <see cref="ReferenceValidationReport"/>.</summary>
public sealed class ReferenceValidationReportExporter
{
    public async Task ExportJsonAsync(
        string path,
        ReferenceValidationReport report,
        CancellationToken cancellationToken = default)
    {
        await using var stream = File.Create(path);
        await JsonSerializer.SerializeAsync(stream, report, JsonSerialization.Options, cancellationToken);
    }

    public async Task ExportPdfAsync(
        string path,
        ReferenceValidationReport report,
        CancellationToken cancellationToken = default)
    {
        var bytes = TextPdf.Build(BuildLines(report));
        await File.WriteAllBytesAsync(path, bytes, cancellationToken);
    }

    private static IReadOnlyList<string> BuildLines(ReferenceValidationReport report)
    {
        var lines = new List<string>
        {
            "Messunsicherheit - Referenzvalidierungsbericht",
            $"Bericht-ID: {report.ReportId}",
            $"Erzeugt UTC: {report.GeneratedAt:O}",
            $"Gesamtstatus: {StatusText(report.Status)}",
            $"Suiten: {report.SuiteCount}  Faelle: {report.CaseCount}  davon Dummy-Suiten: {report.DummySuiteCount}",
            ""
        };

        foreach (var suite in report.Suites)
        {
            lines.Add($"Suite: {suite.SuiteName}  [{suite.FileName}]");
            lines.Add($"  Quelle: {suite.Source.Name} {suite.Source.Version} ({suite.Source.DataStatus})");
            lines.Add($"  Dokument: {suite.Source.DocumentReference}");
            lines.Add($"  Status: {StatusText(suite.Status)}");

            foreach (var schemaError in suite.SchemaErrors)
            {
                lines.Add($"  Schemafehler: {schemaError}");
            }

            foreach (var result in suite.Results)
            {
                lines.Add($"  Fall: {result.CaseName} -> {StatusText(result.Status)}");
                if (result.Status == ValidationStatus.Invalid)
                {
                    lines.Add($"    Grund: {result.InvalidReason}");
                    continue;
                }

                foreach (var comparison in result.FinalResults.Concat(result.Metrics).Concat(result.IntermediateResults))
                {
                    lines.Add(
                        $"    {comparison.Name}: Soll {Format(comparison.Expected)} | Ist {comparison.ActualText} | "
                        + $"Tol {Format(comparison.Tolerance)} | {(comparison.Passed ? "OK" : "ABWEICHUNG")}");
                }

                if (result.MissingWarningCodes.Count > 0)
                {
                    lines.Add($"    Fehlende Warnungen: {string.Join(", ", result.MissingWarningCodes)}");
                }
            }

            lines.Add("");
        }

        return lines;
    }

    private static string StatusText(ValidationStatus status)
    {
        return status switch
        {
            ValidationStatus.Passed => "Bestanden",
            ValidationStatus.Failed => "Nicht bestanden",
            ValidationStatus.Invalid => "Ungueltig",
            _ => status.ToString()
        };
    }

    private static string Format(double value)
    {
        return value.ToString("G12", CultureInfo.InvariantCulture);
    }
}
