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
    // Additiv (P1 Vertragsbereinigung): fehlende Projektdatei bzw. ungueltiges
    // Export-Zielverzeichnis erhalten eigene, eindeutige Codes.
    public const string ProjectNotFound = "project.not_found";
    public const string ExportDirInvalid = "export_dir.invalid";
}

/// <summary>
/// Wird geworfen, wenn die zu ladende Projektdatei nicht existiert. Bewusst KEIN
/// <see cref="FileNotFoundException"/>-Erbe, damit eine fehlende Projektdatei
/// (<c>project.not_found</c>) klar von einem unbekannten Profil
/// (<c>profile.unknown</c>) unterschieden werden kann.
/// </summary>
public sealed class ProjectNotFoundException : Exception
{
    public ProjectNotFoundException(string message) : base(message) { }
}

/// <summary>
/// Wird geworfen, wenn das Zielverzeichnis eines Report-Exports nicht existiert.
/// Eigener Typ, damit Export-Pfadfehler (<c>export_dir.invalid</c>) nicht mit dem
/// Referenzverzeichnis der Validierung (<c>reference_dir.invalid</c>) kollidieren.
/// </summary>
public sealed class ExportDirectoryNotFoundException : Exception
{
    public ExportDirectoryNotFoundException(string message) : base(message) { }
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
        EngineErrorCodes.ProjectNotFound => (int)HttpStatusCode.NotFound,
        EngineErrorCodes.ExportDirInvalid => (int)HttpStatusCode.BadRequest,
        EngineErrorCodes.ValidationFailed => (int)HttpStatusCode.OK, // Inhalt enthaelt failed cases; Operation war erfolgreich
        _ => (int)HttpStatusCode.InternalServerError
    };
}
