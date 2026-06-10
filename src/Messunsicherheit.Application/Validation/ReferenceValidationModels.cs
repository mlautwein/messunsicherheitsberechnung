using System.Text.Json.Serialization;
using Messunsicherheit.Domain.Models;

namespace Messunsicherheit.Application.Validation;

/// <summary>
/// Kennzeichnet die Herkunft der Quelldaten eines Referenzfalls:
/// <see cref="Dummy"/> = Platzhalter/Template, <see cref="Reference"/> = reale
/// oeffentliche Referenzquelle, <see cref="HandCalculated"/> = internes
/// RC-Validierungsszenario mit handgerechneten Sollwerten (nicht oeffentlich).
/// </summary>
public enum ReferenceDataStatus
{
    Dummy,
    Reference,
    HandCalculated
}

public sealed record ReferenceSource
{
    public string Name { get; init; } = "";
    public string Version { get; init; } = "";
    public string DocumentReference { get; init; } = "";
    [JsonConverter(typeof(ReferenceDataStatusJsonConverter))]
    public ReferenceDataStatus DataStatus { get; init; } = ReferenceDataStatus.Dummy;
}

public sealed record ReferenceValidationSuite
{
    public string SchemaVersion { get; init; } = "1.0";
    public string Id { get; init; } = "";
    public string Name { get; init; } = "";
    public ReferenceSource Source { get; init; } = new();
    public IReadOnlyList<ReferenceValidationCase> Cases { get; init; } = [];
}

public sealed record ReferenceValidationCase
{
    public string Id { get; init; } = "";
    public string Name { get; init; } = "";
    public string Description { get; init; } = "";
    public UncertaintyProject Project { get; init; } = new();
    public IReadOnlyList<ExpectedResultValue> ExpectedFinalResults { get; init; } = [];
    public IReadOnlyList<ExpectedTraceValue> ExpectedIntermediateResults { get; init; } = [];
    public IReadOnlyList<string> ExpectedWarningCodes { get; init; } = [];
}

/// <summary>Ergebnis des Ladens einer einzelnen Referenz-Suite-Datei (inkl. Schemafehler).</summary>
public sealed record ReferenceSuiteLoad
{
    public string FileName { get; init; } = "";
    public ReferenceValidationSuite? Suite { get; init; }
    public IReadOnlyList<string> SchemaErrors { get; init; } = [];
}

public sealed record ReferenceSuiteResult
{
    public string FileName { get; init; } = "";
    public string SuiteId { get; init; } = "";
    public string SuiteName { get; init; } = "";
    public ReferenceSource Source { get; init; } = new();
    public ValidationStatus Status { get; init; } = ValidationStatus.Passed;
    public IReadOnlyList<string> SchemaErrors { get; init; } = [];
    public IReadOnlyList<ValidationRunResult> Results { get; init; } = [];
}

public sealed record ReferenceValidationReport
{
    public string ReportId { get; init; } = Guid.NewGuid().ToString("N");
    public DateTimeOffset GeneratedAt { get; init; } = DateTimeOffset.UtcNow;
    public ValidationStatus Status { get; init; } = ValidationStatus.Passed;
    public bool Passed { get; init; }
    public int SuiteCount { get; init; }
    public int CaseCount { get; init; }
    public int DummySuiteCount { get; init; }
    public IReadOnlyList<ReferenceSuiteResult> Suites { get; init; } = [];
}
