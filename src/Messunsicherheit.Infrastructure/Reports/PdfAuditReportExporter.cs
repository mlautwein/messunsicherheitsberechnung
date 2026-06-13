using System.Globalization;
using System.Text;
using Messunsicherheit.Application.Explanation;
using Messunsicherheit.Application.Ports;
using Messunsicherheit.Application.Reports;

namespace Messunsicherheit.Infrastructure.Reports;

public sealed class PdfAuditReportExporter : IReportExporter
{
    private const int LinesPerPage = 48;

    public string Format => "PDF";
    public string FileExtension => ".pdf";

    public async Task ExportAsync(string path, AuditReport report, CancellationToken cancellationToken = default)
    {
        var lines = BuildLines(report);
        var bytes = BuildPdf(lines);
        await File.WriteAllBytesAsync(path, bytes, cancellationToken);
    }

    private static IReadOnlyList<string> BuildLines(AuditReport report)
    {
        var lines = new List<string>
        {
            "Messunsicherheit - auditierbarer Bericht",
            $"Bericht-ID: {report.ReportId}",
            $"Erzeugt UTC: {report.GeneratedAt:O}",
            $"Projekt: {report.Project.Name}",
            $"Labor: {report.Project.Laboratory}",
            $"Bearbeiter: {report.Project.Analyst}",
            $"Methode: {report.Project.Method.MethodName}",
            $"Parameter/Matrix: {report.Project.Method.Parameter} / {report.Project.Method.Matrix}",
            $"Profil: {report.ProfileDisplayName}",
            $"Profilbasis: {report.ProfileBasis}",
            $"Methodenart: {report.Result.MethodKind}",
            "",
            "Ergebnis",
            $"Wert: {FormatNumber(report.Result.ReportedValue)} {report.Result.Unit}",
            $"u Praezision: {FormatNumber(report.Result.PrecisionStandardUncertainty)} {report.Result.Unit}",
            $"u Bias: {FormatNumber(report.Result.BiasStandardUncertainty)} {report.Result.Unit}",
            $"u kombiniert: {FormatNumber(report.Result.CombinedStandardUncertainty)} {report.Result.Unit}",
            $"U erweitert: {FormatNumber(report.Result.ExpandedUncertainty)} {report.Result.Unit}",
            $"U berichtet: {FormatNumber(report.Result.ReportedExpandedUncertainty)} {report.Result.Unit}",
            $"Relativ: {(report.Result.RelativeUncertaintyPercent is null ? "n/a" : FormatNumber(report.Result.RelativeUncertaintyPercent.Value) + " %")}",
            $"Darstellung: {report.Result.SelectedPresentation}",
            ""
        };

        if (report.Result.ResidualExpandedUncertainty is not null)
        {
            lines.Add($"Rest-U erweitert: {FormatNumber(report.Result.ResidualExpandedUncertainty.Value)} {report.Result.Unit}");
            lines.Add("");
        }

        lines.Add("Warnungen");
        if (report.Warnings.Count == 0)
        {
            lines.Add("Keine Warnungen.");
        }
        else
        {
            lines.AddRange(report.Warnings.Select(warning => $"{warning.Severity}: {warning.Code} - {warning.Message}"));
        }

        lines.Add("");
        lines.Add("Rechenweg");
        foreach (var step in report.Trace)
        {
            lines.Add($"{step.StepId}: {step.FormulaName} [{step.FormulaId}]");
            lines.Add($"  Quelle: {step.SourceReference}");
            lines.Add($"  Ausgabe: {step.Output}");
            if (step.IntermediateResults.Count > 0)
            {
                lines.Add($"  Zwischenwerte: {string.Join(", ", step.IntermediateResults.Select(pair => pair.Key + "=" + pair.Value))}");
            }
        }

        if (report.Explanation.Items.Count > 0)
        {
            lines.Add("");
            var explanationSection = CalculationExplanationRenderers.ToPdfReportSection(report.Explanation);
            lines.AddRange(explanationSection.Lines);
        }

        return lines.Select(ToPdfSafeText).ToList();
    }

    private static byte[] BuildPdf(IReadOnlyList<string> lines)
    {
        var pages = lines.Chunk(LinesPerPage).ToList();
        var objects = new List<string>();
        var catalogId = 1;
        var pagesId = 2;
        var fontId = 3;
        var firstPageId = 4;

        objects.Add($"<< /Type /Catalog /Pages {pagesId} 0 R >>");
        objects.Add("PAGES_PLACEHOLDER");
        objects.Add("<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>");

        var pageIds = new List<int>();
        for (var index = 0; index < pages.Count; index++)
        {
            var pageId = firstPageId + index * 2;
            var contentId = pageId + 1;
            pageIds.Add(pageId);
            var content = BuildPageContent(pages[index]);
            objects.Add($"<< /Type /Page /Parent {pagesId} 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 {fontId} 0 R >> >> /Contents {contentId} 0 R >>");
            objects.Add($"<< /Length {Encoding.ASCII.GetByteCount(content)} >>\nstream\n{content}\nendstream");
        }

        objects[pagesId - 1] = $"<< /Type /Pages /Kids [{string.Join(" ", pageIds.Select(id => $"{id} 0 R"))}] /Count {pageIds.Count} >>";

        var builder = new StringBuilder();
        builder.AppendLine("%PDF-1.4");
        var offsets = new List<int> { 0 };
        for (var index = 0; index < objects.Count; index++)
        {
            offsets.Add(Encoding.ASCII.GetByteCount(builder.ToString()));
            builder.AppendLine($"{index + 1} 0 obj");
            builder.AppendLine(objects[index]);
            builder.AppendLine("endobj");
        }

        var xrefOffset = Encoding.ASCII.GetByteCount(builder.ToString());
        builder.AppendLine("xref");
        builder.AppendLine($"0 {objects.Count + 1}");
        builder.AppendLine("0000000000 65535 f ");
        foreach (var offset in offsets.Skip(1))
        {
            builder.AppendLine($"{offset:0000000000} 00000 n ");
        }

        builder.AppendLine("trailer");
        builder.AppendLine($"<< /Size {objects.Count + 1} /Root {catalogId} 0 R >>");
        builder.AppendLine("startxref");
        builder.AppendLine(xrefOffset.ToString(CultureInfo.InvariantCulture));
        builder.AppendLine("%%EOF");

        return Encoding.ASCII.GetBytes(builder.ToString());
    }

    private static string BuildPageContent(IEnumerable<string> lines)
    {
        var builder = new StringBuilder();
        builder.AppendLine("BT");
        builder.AppendLine("/F1 10 Tf");
        builder.AppendLine("50 800 Td");
        foreach (var line in lines)
        {
            builder.AppendLine($"({EscapePdfString(line)}) Tj");
            builder.AppendLine("0 -14 Td");
        }

        builder.AppendLine("ET");
        return builder.ToString();
    }

    private static string EscapePdfString(string value)
    {
        return value
            .Replace("\\", "\\\\")
            .Replace("(", "\\(")
            .Replace(")", "\\)");
    }

    private static string ToPdfSafeText(string value)
    {
        var builder = new StringBuilder(value.Length);
        foreach (var character in value)
        {
            builder.Append(character <= 127 ? character : '?');
        }

        return builder.ToString();
    }

    private static string FormatNumber(double value)
    {
        return value.ToString("G12", CultureInfo.InvariantCulture);
    }
}
