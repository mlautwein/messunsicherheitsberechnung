using System.Text.Json;
using Messunsicherheit.Application.Ports;
using Messunsicherheit.Application.Reports;

namespace Messunsicherheit.Infrastructure.Reports;

public sealed class JsonAuditReportExporter : IReportExporter
{
    public string Format => "JSON";
    public string FileExtension => ".json";

    public async Task ExportAsync(string path, AuditReport report, CancellationToken cancellationToken = default)
    {
        await using var stream = File.Create(path);
        await JsonSerializer.SerializeAsync(stream, report, JsonSerialization.Options, cancellationToken);
    }
}

