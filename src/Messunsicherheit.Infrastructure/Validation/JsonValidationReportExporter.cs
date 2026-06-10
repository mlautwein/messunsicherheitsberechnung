using System.Text;
using System.Text.Json;
using Messunsicherheit.Application.Validation;

namespace Messunsicherheit.Infrastructure.Validation;

public sealed class JsonValidationReportExporter
{
    public async Task ExportJsonAsync(
        string path,
        ValidationReport report,
        CancellationToken cancellationToken = default)
    {
        await using var stream = File.Create(path);
        await JsonSerializer.SerializeAsync(stream, report, JsonSerialization.Options, cancellationToken);
    }

    public async Task ExportMarkdownAsync(
        string path,
        ValidationReport report,
        CancellationToken cancellationToken = default)
    {
        var builder = new StringBuilder();
        builder.AppendLine("# Validierungsbericht");
        builder.AppendLine();
        builder.AppendLine($"Suite: {report.SuiteName}");
        builder.AppendLine($"Quelle: {report.SourceReference}");
        builder.AppendLine($"Erzeugt UTC: {report.GeneratedAt:O}");
        builder.AppendLine($"Status: {StatusText(report.Status)}");

        if (report.SchemaErrors.Count > 0)
        {
            builder.AppendLine();
            builder.AppendLine("Schemafehler (Suite nicht gerechnet):");
            foreach (var schemaError in report.SchemaErrors)
            {
                builder.AppendLine($"- {schemaError}");
            }
        }

        foreach (var result in report.Results)
        {
            builder.AppendLine();
            builder.AppendLine($"## {result.CaseName}");
            builder.AppendLine();
            builder.AppendLine($"Quelle: {result.SourceReference}");
            builder.AppendLine($"Status: {StatusText(result.Status)}");
            if (result.Status == ValidationStatus.Invalid)
            {
                builder.AppendLine($"Grund: {result.InvalidReason}");
                continue;
            }

            AppendComparisons(builder, "Endergebnisse", result.FinalResults.Concat(result.Metrics));
            AppendComparisons(builder, "Zwischenergebnisse", result.IntermediateResults);
            if (result.MissingWarningCodes.Count > 0)
            {
                builder.AppendLine();
                builder.AppendLine("Fehlende erwartete Warnungen:");
                foreach (var code in result.MissingWarningCodes)
                {
                    builder.AppendLine($"- `{code}`");
                }
            }
        }

        await File.WriteAllTextAsync(path, builder.ToString(), Encoding.UTF8, cancellationToken);
    }

    private static void AppendComparisons(
        StringBuilder builder,
        string title,
        IEnumerable<MetricComparison> comparisons)
    {
        builder.AppendLine();
        builder.AppendLine(title);
        builder.AppendLine();
        builder.AppendLine("| Name | Soll | Ist | Differenz | Toleranz | Einheit | Status | Quelle |");
        builder.AppendLine("| --- | ---: | ---: | ---: | ---: | --- | --- | --- |");

        var any = false;
        foreach (var comparison in comparisons)
        {
            any = true;
            builder.AppendLine(
                $"| {Escape(comparison.Name)} | {comparison.Expected:G12} | {comparison.ActualText} | {comparison.Difference:G12} | {comparison.Tolerance:G12} | {Escape(comparison.Unit)} | {(comparison.Passed ? "OK" : "Fehler")} | {Escape(comparison.SourceReference)} |");
        }

        if (!any)
        {
            builder.AppendLine("| Keine |  |  |  |  |  |  |  |");
        }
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

    private static string Escape(string value)
    {
        return value.Replace("|", "\\|").Replace("\r", " ").Replace("\n", " ");
    }
}
