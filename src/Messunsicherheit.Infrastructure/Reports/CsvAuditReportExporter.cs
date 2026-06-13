using System.Globalization;
using System.Text;
using Messunsicherheit.Application.Ports;
using Messunsicherheit.Application.Reports;

namespace Messunsicherheit.Infrastructure.Reports;

public sealed class CsvAuditReportExporter : IReportExporter
{
    public string Format => "Excel-kompatible CSV";
    public string FileExtension => ".csv";

    public async Task ExportAsync(string path, AuditReport report, CancellationToken cancellationToken = default)
    {
        var builder = new StringBuilder();
        builder.AppendLine("Section;Key;Value;Unit");
        Append(builder, "Project", "Name", report.Project.Name, "");
        Append(builder, "Project", "Laboratory", report.Project.Laboratory, "");
        Append(builder, "Project", "Method", report.Project.Method.MethodName, "");
        Append(builder, "Profile", "Id", report.Result.CalculationProfileId, "");
        Append(builder, "Profile", "Name", report.ProfileDisplayName, "");
        Append(builder, "Profile", "MethodKind", report.Result.MethodKind, "");
        Append(builder, "Result", "ReportedValue", report.Result.ReportedValue, report.Result.Unit);
        Append(builder, "Result", "PrecisionStandardUncertainty", report.Result.PrecisionStandardUncertainty, report.Result.Unit);
        Append(builder, "Result", "BiasStandardUncertainty", report.Result.BiasStandardUncertainty, report.Result.Unit);
        Append(builder, "Result", "CombinedStandardUncertainty", report.Result.CombinedStandardUncertainty, report.Result.Unit);
        Append(builder, "Result", "ExpandedUncertainty", report.Result.ExpandedUncertainty, report.Result.Unit);
        Append(builder, "Result", "ResidualExpandedUncertainty", report.Result.ResidualExpandedUncertainty, report.Result.Unit);
        Append(builder, "Result", "RelativeUncertaintyPercent", report.Result.RelativeUncertaintyPercent, "%");

        foreach (var warning in report.Warnings)
        {
            Append(builder, "Warning", warning.Code, warning.Message, warning.Severity.ToString());
        }

        foreach (var step in report.Trace)
        {
            Append(builder, "Trace", step.StepId, step.Output, step.Unit);
        }

        await File.WriteAllTextAsync(path, builder.ToString(), Encoding.UTF8, cancellationToken);
    }

    private static void Append(StringBuilder builder, string section, string key, object? value, string unit)
    {
        builder.Append(Escape(section));
        builder.Append(';');
        builder.Append(Escape(key));
        builder.Append(';');
        builder.Append(Escape(Convert.ToString(value, CultureInfo.InvariantCulture) ?? ""));
        builder.Append(';');
        builder.Append(Escape(unit));
        builder.AppendLine();
    }

    private static string Escape(string value)
    {
        var escaped = value.Replace("\"", "\"\"");
        return escaped.Contains(';') || escaped.Contains('"') || escaped.Contains('\n')
            ? $"\"{escaped}\""
            : escaped;
    }
}
