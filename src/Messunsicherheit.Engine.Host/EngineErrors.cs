using System.Net;

namespace Messunsicherheit.Engine.Host;

/// <summary>
/// Zentrale Engine-Fehlercodes. Werden sowohl im JSON-Response
/// (<c>error.code</c>) als auch im HTTP-Status verwendet.
/// </summary>
public static class EngineErrorCodes
{
    public const string RequestInvalidJson = "request.invalid_json";
    public const string ProjectInvalid = "project.invalid";
    public const string CalculationFailed = "calculation.failed";
    public const string ProfileUnknown = "profile.unknown";
    public const string ValidationFailed = "validation.failed";
    public const string ExportUnknownFormat = "export.unknown_format";
    public const string IoError = "io.error";
    public const string EngineInternal = "engine.internal";
    public const string MethodUnknown = "method.unknown";
    public const string ReferenceDirInvalid = "reference_dir.invalid";
}

public sealed record EngineError(string Code, string Message, IReadOnlyDictionary<string, object?>? Details = null)
{
    public int HttpStatus => Code switch
    {
        EngineErrorCodes.RequestInvalidJson => (int)HttpStatusCode.BadRequest,
        EngineErrorCodes.ProjectInvalid => (int)HttpStatusCode.UnprocessableEntity,
        EngineErrorCodes.CalculationFailed => (int)HttpStatusCode.UnprocessableEntity,
        EngineErrorCodes.ProfileUnknown => (int)HttpStatusCode.NotFound,
        EngineErrorCodes.ExportUnknownFormat => (int)HttpStatusCode.BadRequest,
        EngineErrorCodes.IoError => (int)HttpStatusCode.InternalServerError,
        EngineErrorCodes.MethodUnknown => (int)HttpStatusCode.NotFound,
        EngineErrorCodes.ReferenceDirInvalid => (int)HttpStatusCode.BadRequest,
        EngineErrorCodes.ValidationFailed => (int)HttpStatusCode.OK, // Inhalt enthaelt failed cases; Operation war erfolgreich
        _ => (int)HttpStatusCode.InternalServerError
    };
}
