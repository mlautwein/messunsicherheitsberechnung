using Messunsicherheit.Application.Reports;

namespace Messunsicherheit.Application.Ports;

public interface IReportExporter
{
    string Format { get; }
    string FileExtension { get; }
    Task ExportAsync(string path, AuditReport report, CancellationToken cancellationToken = default);
}

