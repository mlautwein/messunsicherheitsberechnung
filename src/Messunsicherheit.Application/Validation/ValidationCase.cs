using System.Text.Json.Serialization;
using Messunsicherheit.Domain.Models;

namespace Messunsicherheit.Application.Validation;

public enum ValidationStatus
{
    Passed,
    Failed,
    Invalid
}

public sealed record ValidationCase
{
    public string Id { get; init; } = "";
    public string Name { get; init; } = "";
    public string Source { get; init; } = "";
    public string SourceReference { get; init; } = "";
    public UncertaintyProject Project { get; init; } = new();
    public IReadOnlyList<ExpectedMetric> ExpectedMetrics { get; init; } = [];
    public IReadOnlyList<ExpectedResultValue> ExpectedFinalResults { get; init; } = [];
    public IReadOnlyList<ExpectedTraceValue> ExpectedIntermediateResults { get; init; } = [];
    public IReadOnlyList<string> ExpectedWarningCodes { get; init; } = [];
}

public sealed record ValidationTestSuite
{
    public string SchemaVersion { get; init; } = "1.0";
    public string Id { get; init; } = "";
    public string Name { get; init; } = "";
    public string SourceReference { get; init; } = "";
    public IReadOnlyList<ValidationCase> Cases { get; init; } = [];
}

public sealed record ExpectedMetric
{
    public string Name { get; init; } = "";
    public double Expected { get; init; }
    public double Tolerance { get; init; }
    public string Unit { get; init; } = "";
    public string SourceReference { get; init; } = "";
}

public sealed record ExpectedResultValue
{
    public string Name { get; init; } = "";
    public double Expected { get; init; }
    public double Tolerance { get; init; }
    public string Unit { get; init; } = "";
    public string SourceReference { get; init; } = "";
}

public sealed record ExpectedTraceValue
{
    public string StepId { get; init; } = "";
    public string FormulaId { get; init; } = "";
    public string ValueKind { get; init; } = "intermediate";
    public string Name { get; init; } = "";
    public double Expected { get; init; }
    public double Tolerance { get; init; }
    public string Unit { get; init; } = "";
    public string SourceReference { get; init; } = "";
}

public sealed record ValidationRunResult
{
    public string CaseId { get; init; } = "";
    public string CaseName { get; init; } = "";
    public string SourceReference { get; init; } = "";
    public ValidationStatus Status { get; init; } = ValidationStatus.Passed;
    public bool Passed { get; init; }
    public string InvalidReason { get; init; } = "";
    public IReadOnlyList<MetricComparison> Metrics { get; init; } = [];
    public IReadOnlyList<MetricComparison> FinalResults { get; init; } = [];
    public IReadOnlyList<MetricComparison> IntermediateResults { get; init; } = [];
    public IReadOnlyList<string> MissingWarningCodes { get; init; } = [];
    [JsonIgnore]
    public IReadOnlyList<string> ExpectedWarningCodes { get; init; } = [];
    [JsonIgnore]
    public IReadOnlyList<string> ActualWarningCodes { get; init; } = [];
}

public sealed record MetricComparison
{
    public string Name { get; init; } = "";
    public double Expected { get; init; }
    public double Actual { get; init; }
    public string ActualText { get; init; } = "";
    public double Tolerance { get; init; }
    public double Difference { get; init; }
    public string Unit { get; init; } = "";
    public string SourceReference { get; init; } = "";
    public bool Passed { get; init; }
}

public sealed record ValidationReport
{
    public string ReportId { get; init; } = Guid.NewGuid().ToString("N");
    public DateTimeOffset GeneratedAt { get; init; } = DateTimeOffset.UtcNow;
    public string SuiteId { get; init; } = "";
    public string SuiteName { get; init; } = "";
    public string SourceReference { get; init; } = "";
    public ValidationStatus Status { get; init; } = ValidationStatus.Passed;
    public bool Passed { get; init; }
    public IReadOnlyList<string> SchemaErrors { get; init; } = [];
    public IReadOnlyList<ValidationRunResult> Results { get; init; } = [];
}
