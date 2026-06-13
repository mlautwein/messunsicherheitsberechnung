using System.Globalization;
using System.Text;
using System.Text.Json;
using Messunsicherheit.Application.Budget;
using Messunsicherheit.Application.Reports;

namespace Messunsicherheit.Infrastructure.Reports;

public sealed class AuditReportPreviewRenderer
{
    public RenderedReportDocument Render(AuditReport report, string format, string? variant)
    {
        ArgumentNullException.ThrowIfNull(report);

        var normalizedFormat = NormalizeFormat(format);
        var normalizedVariant = NormalizeVariant(variant);
        var sections = BuildSections(report, normalizedVariant);

        return normalizedFormat switch
        {
            "json" => BuildJson(report, normalizedVariant, sections),
            "csv" => BuildCsv(normalizedVariant, sections),
            "pdf" => BuildPdf(normalizedVariant, sections),
            _ => throw new NotSupportedException($"Unbekanntes Report-Format '{format}'. Erlaubt: json, pdf, csv.")
        };
    }

    private static RenderedReportDocument BuildJson(
        AuditReport report,
        string variant,
        IReadOnlyList<ReportPreviewSection> sections)
    {
        object payload = variant switch
        {
            "management" => (object)new
            {
                report.ReportId,
                report.GeneratedAt,
                Variant = variant,
                Project = new
                {
                    report.Project.Name,
                    report.Project.Laboratory,
                    report.Project.Analyst,
                    report.Project.Method.MethodName,
                    report.Project.Method.Parameter,
                    report.Project.Method.Matrix,
                    report.Project.Method.Unit
                },
                Profile = new { report.Result.CalculationProfileId, report.ProfileDisplayName, report.ProfileBasis },
                Result = new
                {
                    report.Result.ReportedValue,
                    report.Result.ReportedStandardUncertainty,
                    report.Result.ReportedExpandedUncertainty,
                    report.Result.CoverageFactor,
                    report.Result.RelativeUncertaintyPercent,
                    report.Result.Unit,
                    report.Result.SelectedPresentation
                },
                WarningStatus = new
                {
                    Count = report.Warnings.Count,
                    HighestSeverity = HighestWarningSeverity(report)
                },
                Budget = BuildBudgetRows(report).Take(5).ToList(),
                Sections = sections
            },
            "technical" => (object)new
            {
                report.ReportId,
                report.GeneratedAt,
                Variant = variant,
                report.ProfileDisplayName,
                report.ProfileBasis,
                report.Result,
                report.Warnings,
                Budget = BuildBudgetRows(report),
                report.Trace,
                report.Explanation,
                Sections = sections
            },
            _ => (object)new
            {
                report.ReportId,
                report.GeneratedAt,
                Variant = variant,
                report.Project,
                report.Result,
                report.ProfileDisplayName,
                report.ProfileBasis,
                report.Trace,
                report.Warnings,
                report.Explanation,
                Budget = BuildBudgetRows(report),
                Sections = sections
            }
        };

        var content = JsonSerializer.Serialize(payload, JsonSerialization.Options);
        return new RenderedReportDocument(
            "JSON",
            variant,
            "application/json",
            "utf-8",
            content,
            Encoding.UTF8.GetByteCount(content),
            sections);
    }

    private static RenderedReportDocument BuildCsv(
        string variant,
        IReadOnlyList<ReportPreviewSection> sections)
    {
        var builder = new StringBuilder();
        builder.AppendLine("Section;Key;Value;Unit");
        foreach (var section in sections)
        {
            foreach (var row in section.Rows)
            {
                AppendCsv(builder, section.Title, row.Label, row.Value, row.Unit ?? "");
            }

            if (!string.IsNullOrWhiteSpace(section.Text))
            {
                foreach (var line in SplitLines(section.Text))
                {
                    AppendCsv(builder, section.Title, "Text", line, "");
                }
            }
        }

        var content = builder.ToString();
        return new RenderedReportDocument(
            "CSV",
            variant,
            "text/csv",
            "utf-8",
            content,
            Encoding.UTF8.GetByteCount(content),
            sections);
    }

    private static RenderedReportDocument BuildPdf(
        string variant,
        IReadOnlyList<ReportPreviewSection> sections)
    {
        var lines = new List<string>();
        foreach (var section in sections)
        {
            if (lines.Count > 0)
            {
                lines.Add("");
            }

            lines.Add(section.Title);
            foreach (var row in section.Rows)
            {
                lines.Add(string.IsNullOrWhiteSpace(row.Unit)
                    ? $"{row.Label}: {row.Value}"
                    : $"{row.Label}: {row.Value} {row.Unit}");
            }

            if (!string.IsNullOrWhiteSpace(section.Text))
            {
                lines.AddRange(SplitLines(section.Text));
            }
        }

        var bytes = TextPdf.Build(lines);
        return new RenderedReportDocument(
            "PDF",
            variant,
            "application/pdf",
            "base64",
            Convert.ToBase64String(bytes),
            bytes.LongLength,
            sections);
    }

    private static IReadOnlyList<ReportPreviewSection> BuildSections(AuditReport report, string variant) =>
        variant switch
        {
            "management" => BuildManagementSections(report),
            "technical" => BuildTechnicalSections(report),
            _ => BuildFullSections(report)
        };

    private static IReadOnlyList<ReportPreviewSection> BuildFullSections(AuditReport report)
    {
        var sections = new List<ReportPreviewSection>
        {
            CoverSection(report, "Auditbericht"),
            ResultSection(report),
            BudgetSection(report),
            InputSection(report),
            WarningSection(report),
            TraceSection(report),
            ExplanationSection(report)
        };
        return sections;
    }

    private static IReadOnlyList<ReportPreviewSection> BuildTechnicalSections(AuditReport report)
    {
        var sections = new List<ReportPreviewSection>
        {
            CoverSection(report, "Technischer Bericht"),
            ResultSection(report),
            BudgetSection(report),
            WarningSection(report),
            TraceSection(report),
            ExplanationSection(report)
        };
        return sections;
    }

    private static IReadOnlyList<ReportPreviewSection> BuildManagementSections(AuditReport report)
    {
        var sections = new List<ReportPreviewSection>
        {
            new(
                "management-summary",
                "Management-Zusammenfassung",
                "summary",
                new[]
                {
                    Row("Projekt", report.Project.Name),
                    Row("Methode", report.Project.Method.MethodName),
                    Row("Parameter", report.Project.Method.Parameter),
                    Row("Matrix", report.Project.Method.Matrix),
                    Row("Erweiterte Unsicherheit", FormatNumber(report.Result.ReportedExpandedUncertainty), report.Result.Unit),
                    Row("k-Faktor", FormatNumber(report.Result.CoverageFactor)),
                    Row("Warnstatus", report.Warnings.Count == 0 ? "Keine Warnungen" : $"{report.Warnings.Count} Warnungen ({HighestWarningSeverity(report)})")
                }),
            ResultSection(report),
            BudgetSection(report, take: 5),
            WarningSection(report),
            new(
                "method-profile",
                "Methode und Profil",
                "metadata",
                new[]
                {
                    Row("Labor", report.Project.Laboratory),
                    Row("Bearbeiter", report.Project.Analyst),
                    Row("Profil", report.ProfileDisplayName),
                    Row("Profilbasis", report.ProfileBasis),
                    Row("Bericht-ID", report.ReportId),
                    Row("Erzeugt UTC", report.GeneratedAt.ToString("O", CultureInfo.InvariantCulture))
                })
        };
        return sections;
    }

    private static ReportPreviewSection CoverSection(AuditReport report, string title) =>
        new(
            "cover",
            title,
            "metadata",
            new[]
            {
                Row("Bericht-ID", report.ReportId),
                Row("Erzeugt UTC", report.GeneratedAt.ToString("O", CultureInfo.InvariantCulture)),
                Row("Projekt", report.Project.Name),
                Row("Labor", report.Project.Laboratory),
                Row("Bearbeiter", report.Project.Analyst),
                Row("Methode", report.Project.Method.MethodName),
                Row("Parameter", report.Project.Method.Parameter),
                Row("Matrix", report.Project.Method.Matrix),
                Row("Einheit", report.Project.Method.Unit),
                Row("Profil", report.ProfileDisplayName),
                Row("Profilbasis", report.ProfileBasis)
            });

    private static ReportPreviewSection ResultSection(AuditReport report)
    {
        var rows = new List<ReportPreviewRow>
        {
            Row("Wert", FormatNumber(report.Result.ReportedValue), report.Result.Unit),
            Row("u Praezision", FormatNumber(report.Result.PrecisionStandardUncertainty), report.Result.Unit),
            Row("u Bias", FormatNumber(report.Result.BiasStandardUncertainty), report.Result.Unit),
            Row("u kombiniert", FormatNumber(report.Result.CombinedStandardUncertainty), report.Result.Unit),
            Row("U erweitert", FormatNumber(report.Result.ExpandedUncertainty), report.Result.Unit),
            Row("U berichtet", FormatNumber(report.Result.ReportedExpandedUncertainty), report.Result.Unit),
            Row("k-Faktor", FormatNumber(report.Result.CoverageFactor)),
            Row("Darstellung", report.Result.SelectedPresentation.ToString())
        };

        if (report.Result.RelativeUncertaintyPercent is not null)
        {
            rows.Add(Row("Relative Unsicherheit", FormatNumber(report.Result.RelativeUncertaintyPercent.Value), "%"));
        }

        if (report.Result.ResidualExpandedUncertainty is not null)
        {
            rows.Add(Row("Rest-U erweitert", FormatNumber(report.Result.ResidualExpandedUncertainty.Value), report.Result.Unit));
        }

        return new ReportPreviewSection("result", "Ergebnis", "result", rows);
    }

    private static ReportPreviewSection BudgetSection(AuditReport report, int? take = null)
    {
        var budget = BuildBudgetRows(report);
        if (take is not null)
        {
            budget = budget.Take(take.Value).ToList();
        }

        return new ReportPreviewSection("budget", "Unsicherheitsbudget", "budget", budget);
    }

    private static ReportPreviewSection InputSection(AuditReport report)
    {
        var rows = new List<ReportPreviewRow>
        {
            Row("Praezisionsmodus", report.Project.PrecisionData.Mode.ToString()),
            Row("Biasmodus", report.Project.BiasData.Mode.ToString()),
            Row("Korrekturmodus", report.Project.BiasData.CorrectionMode.ToString()),
            Row("Zusatzkomponenten", report.Project.AdditionalComponents.Count.ToString(CultureInfo.InvariantCulture))
        };

        foreach (var component in report.Project.AdditionalComponents)
        {
            rows.Add(Row(
                string.IsNullOrWhiteSpace(component.Name) ? "Zusatzkomponente" : $"Zusatzkomponente {component.Name}",
                FormatNumber(component.StandardUncertainty),
                component.Unit ?? report.Project.Method.Unit));
        }

        return new ReportPreviewSection("input-data", "Eingabestruktur", "input", rows);
    }

    private static ReportPreviewSection WarningSection(AuditReport report)
    {
        if (report.Warnings.Count == 0)
        {
            return new ReportPreviewSection(
                "warnings",
                "Warnungen",
                "warnings",
                new[] { Row("Status", "Keine Warnungen") });
        }

        var rows = report.Warnings
            .Select((warning, index) => Row(
                $"Warnung {index + 1}",
                $"{warning.Severity}: {warning.Code} - {warning.Message}"))
            .ToList();

        return new ReportPreviewSection("warnings", "Warnungen", "warnings", rows);
    }

    private static ReportPreviewSection TraceSection(AuditReport report)
    {
        if (report.Trace.Count == 0)
        {
            return new ReportPreviewSection(
                "trace",
                "Rechenweg",
                "trace",
                new[] { Row("Status", "Kein Rechenweg vorhanden") });
        }

        var builder = new StringBuilder();
        foreach (var step in report.Trace)
        {
            builder.AppendLine($"{step.StepId}: {step.FormulaName} [{step.FormulaId}]");
            builder.AppendLine($"Quelle: {step.SourceReference}");
            builder.AppendLine($"Ausgabe: {step.Output} {step.Unit}".TrimEnd());
            if (step.Inputs.Count > 0)
            {
                builder.AppendLine($"Eingaben: {string.Join(", ", step.Inputs.Select(pair => pair.Key + "=" + pair.Value))}");
            }

            if (step.IntermediateResults.Count > 0)
            {
                builder.AppendLine($"Zwischenwerte: {string.Join(", ", step.IntermediateResults.Select(pair => pair.Key + "=" + pair.Value))}");
            }

            builder.AppendLine();
        }

        return new ReportPreviewSection(
            "trace",
            "Rechenweg",
            "trace",
            new[] { Row("Schritte", report.Trace.Count.ToString(CultureInfo.InvariantCulture)) },
            builder.ToString().TrimEnd());
    }

    private static ReportPreviewSection ExplanationSection(AuditReport report)
    {
        if (report.Explanation.Items.Count == 0)
        {
            return new ReportPreviewSection(
                "explanation",
                "Formelerlaeuterung",
                "explanation",
                new[] { Row("Status", "Keine Formelerlaeuterung vorhanden") });
        }

        var builder = new StringBuilder();
        foreach (var item in report.Explanation.Items)
        {
            builder.AppendLine($"{item.ResultName}: {item.FormulaName} [{item.FormulaId}]");
            if (!string.IsNullOrWhiteSpace(item.MathematicalNotation))
            {
                builder.AppendLine(item.MathematicalNotation);
            }

            builder.AppendLine($"Ergebnis: {item.FinalResult} {item.Unit}".TrimEnd());
            if (!string.IsNullOrWhiteSpace(item.SourceReference))
            {
                builder.AppendLine($"Quelle: {item.SourceReference}");
            }

            builder.AppendLine();
        }

        return new ReportPreviewSection(
            "explanation",
            "Formelerlaeuterung",
            "explanation",
            new[] { Row("Formeln", report.Explanation.Items.Count.ToString(CultureInfo.InvariantCulture)) },
            builder.ToString().TrimEnd());
    }

    private static IReadOnlyList<ReportPreviewRow> BuildBudgetRows(AuditReport report)
    {
        return UncertaintyBudgetContributionBuilder.Build(report.Project, report.Result)
            .Select(contribution => Row(
                $"{contribution.Label} ({contribution.Category})",
                $"{FormatNumber(contribution.StandardUncertainty)}; Varianz {FormatNumber(contribution.VarianceContribution)}; Anteil {FormatNumber(contribution.RelativeContributionPercent)} %",
                report.Result.Unit))
            .ToList();
    }

    private static string HighestWarningSeverity(AuditReport report)
    {
        if (report.Warnings.Count == 0)
        {
            return "None";
        }

        if (report.Warnings.Any(warning => warning.Severity.ToString() == "Error"))
        {
            return "Error";
        }

        if (report.Warnings.Any(warning => warning.Severity.ToString() == "Warning"))
        {
            return "Warning";
        }

        return "Info";
    }

    private static ReportPreviewRow Row(string label, string value, string? unit = null) =>
        new(label, value, unit);

    private static string NormalizeFormat(string format)
    {
        var normalized = format?.Trim().ToLowerInvariant() ?? "";
        return normalized is "json" or "pdf" or "csv"
            ? normalized
            : throw new NotSupportedException($"Unbekanntes Report-Format '{format}'. Erlaubt: json, pdf, csv.");
    }

    private static string NormalizeVariant(string? variant)
    {
        var normalized = string.IsNullOrWhiteSpace(variant)
            ? "full"
            : variant.Trim().ToLowerInvariant();
        return normalized is "full" or "technical" or "management"
            ? normalized
            : throw new ArgumentException($"Unbekannte Berichtsvariante '{variant}'. Erlaubt: full, technical, management.");
    }

    private static void AppendCsv(StringBuilder builder, string section, string key, string value, string unit)
    {
        builder.Append(EscapeCsv(section));
        builder.Append(';');
        builder.Append(EscapeCsv(key));
        builder.Append(';');
        builder.Append(EscapeCsv(value));
        builder.Append(';');
        builder.Append(EscapeCsv(unit));
        builder.AppendLine();
    }

    private static string EscapeCsv(string value)
    {
        var escaped = value.Replace("\"", "\"\"");
        return escaped.Contains(';') || escaped.Contains('"') || escaped.Contains('\n')
            ? $"\"{escaped}\""
            : escaped;
    }

    private static IEnumerable<string> SplitLines(string value) =>
        value.Replace("\r\n", "\n").Split('\n');

    private static string FormatNumber(double value) =>
        value.ToString("G12", CultureInfo.InvariantCulture);
}
