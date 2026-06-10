using System.Globalization;
using System.Text;

namespace Messunsicherheit.Infrastructure.Reports;

/// <summary>
/// Minimaler, abhaengigkeitsfreier Text-zu-PDF-Writer (ASCII, Helvetica, A4).
/// Bewusst eigenstaendig, damit bestehende Exporter unveraendert bleiben.
/// </summary>
internal static class TextPdf
{
    private const int LinesPerPage = 48;

    public static byte[] Build(IReadOnlyList<string> lines)
    {
        var pages = lines.Select(ToSafe).Chunk(LinesPerPage).ToList();
        if (pages.Count == 0)
        {
            pages.Add([" "]);
        }

        const int catalogId = 1;
        const int pagesId = 2;
        const int fontId = 3;
        const int firstPageId = 4;

        var objects = new List<string>
        {
            $"<< /Type /Catalog /Pages {pagesId} 0 R >>",
            "PAGES_PLACEHOLDER",
            "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>"
        };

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

    private static string ToSafe(string value)
    {
        var builder = new StringBuilder(value.Length);
        foreach (var character in value)
        {
            builder.Append(character <= 127 ? character : '?');
        }

        return builder.ToString();
    }
}
