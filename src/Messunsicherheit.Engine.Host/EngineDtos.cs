using System.Reflection;
using System.Text.Json;
using Messunsicherheit.Application.Explanation;
using Messunsicherheit.Application.Reports;
using Messunsicherheit.Application.Validation;
using Messunsicherheit.Domain.Models;

namespace Messunsicherheit.Engine.Host;

public static class EngineInfoProvider
{
    public const string SchemaVersion = "1.0";
    public const string Name = "Messunsicherheit";
    public static readonly string Version = ResolveVersion();

    private static string ResolveVersion()
    {
        var info = Assembly.GetExecutingAssembly()
            .GetCustomAttribute<AssemblyInformationalVersionAttribute>()?.InformationalVersion;
        if (string.IsNullOrWhiteSpace(info))
        {
            return "0.0.0";
        }
        var plusIdx = info.IndexOf('+');
        return plusIdx > 0 ? info[..plusIdx] : info;
    }
}

public sealed record EngineInfo(string Name, string Version);

public sealed record EngineResponse<T>(string SchemaVersion, EngineInfo Engine, T? Result, EngineErrorEnvelope? Error) where T : class
{
    public static EngineResponse<T> Ok(T result) =>
        new(EngineInfoProvider.SchemaVersion, new EngineInfo(EngineInfoProvider.Name, EngineInfoProvider.Version), result, null);

    public static EngineResponse<T> Fail(EngineError error) =>
        new(EngineInfoProvider.SchemaVersion, new EngineInfo(EngineInfoProvider.Name, EngineInfoProvider.Version), null, new EngineErrorEnvelope(error.Code, error.Message, error.Details));
}

public sealed record EngineErrorEnvelope(string Code, string Message, IReadOnlyDictionary<string, object?>? Details);

// --- Engine-versionierte Requests ---

/// <summary>
/// Rein beschreibende UI-Stammdaten (additiv, optional). Beeinflusst die
/// Berechnung nicht; wird beim Speichern/Laden mitgefuehrt.
/// </summary>
public sealed record UiMetadata(string? Description = null, string? Remarks = null);

public sealed record CalculateRequest(UncertaintyProject Project);

public sealed record CalculateResponse(UncertaintyResult Result, ProfileHeader Profile, IReadOnlyList<DomainWarning> Warnings);

public sealed record ExplainRequest(UncertaintyProject Project, IReadOnlyList<string>? FormulaIds = null);

public sealed record ExplainResponse(CalculationExplanationDocument Explanation, ProfileHeader Profile);

public sealed record ValidateRequest(UncertaintyProject Project, string? ReferenceDir = null);

public sealed record ValidateResponse(
    ValidationReport? Report,
    ReferenceValidationReportLite? ReferenceReport,
    IReadOnlyList<ReferenceValidationSuiteDetails> ReferenceSuites);

public sealed record ExportReportRequest(UncertaintyProject Project, string Format, string Path);

public sealed record ExportReportResponse(string Path, string Format, long Bytes);

public sealed record ProfileHeader(string Id, string DisplayName, string Basis);

public sealed record ReferenceValidationReportLite(string Status, bool Passed, int SuiteCount, int CaseCount);

public sealed record ReferenceValidationSuiteDetails(
    string SuiteId,
    string SuiteName,
    string DataStatus,
    string Status,
    IReadOnlyList<ReferenceValidationCaseDetails> Cases,
    IReadOnlyList<string> SchemaErrors);

public sealed record ReferenceValidationCaseDetails(
    string CaseId,
    string CaseName,
    string Status,
    IReadOnlyList<ReferenceMetricComparisonDetails> MetricComparisons,
    IReadOnlyList<string> ExpectedWarningCodes,
    IReadOnlyList<string> ActualWarningCodes,
    string InvalidReason);

public sealed record ReferenceMetricComparisonDetails(
    string MetricName,
    double Expected,
    double Actual,
    double Tolerance,
    double Difference,
    bool Passed);

// --- Engine-Service-Ergebnisse (DTOs, die ueber die Schnittstelle gehen) ---

public sealed record EngineExceptionInfo(string Code, string Message);

internal static class EngineServiceResponse
{
    public static string Serialize<T>(EngineResponse<T> response) where T : class =>
        JsonSerializer.Serialize(response, EngineSerialization.Options);

    public static EngineResponse<T> FromException<T>(Exception ex, bool debug) where T : class
    {
        var code = ex switch
        {
            ProjectNotFoundException => EngineErrorCodes.ProjectNotFound,
            ExportDirectoryNotFoundException => EngineErrorCodes.ExportDirInvalid,
            ArgumentException => EngineErrorCodes.RequestInvalidJson,
            InvalidOperationException => EngineErrorCodes.CalculationFailed,
            FileNotFoundException => EngineErrorCodes.IoError,
            DirectoryNotFoundException => EngineErrorCodes.ReferenceDirInvalid,
            NotSupportedException => EngineErrorCodes.ExportUnknownFormat,
            _ => EngineErrorCodes.EngineInternal
        };
        var details = debug
            ? new Dictionary<string, object?> { ["type"] = ex.GetType().Name, ["stack"] = ex.StackTrace }
            : null;
        return EngineResponse<T>.Fail(new EngineError(code, ex.Message, details));
    }
}
