namespace Messunsicherheit.Application.Reports;

public sealed record RenderedReportDocument(
    string Format,
    string Variant,
    string ContentType,
    string ContentEncoding,
    string Content,
    long Bytes,
    IReadOnlyList<ReportPreviewSection> Sections);

public sealed record ReportPreviewSection(
    string Id,
    string Title,
    string Kind,
    IReadOnlyList<ReportPreviewRow> Rows,
    string? Text = null);

public sealed record ReportPreviewRow(
    string Label,
    string Value,
    string? Unit = null);
