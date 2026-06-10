using Messunsicherheit.Application.Explanation;
using Messunsicherheit.Domain.Formulas;
using Messunsicherheit.Domain.Models;

namespace Messunsicherheit.Application.Reports;

public sealed record AuditReport
{
    public string ReportId { get; init; } = Guid.NewGuid().ToString("N");
    public DateTimeOffset GeneratedAt { get; init; } = DateTimeOffset.UtcNow;
    public UncertaintyProject Project { get; init; } = new();
    public UncertaintyResult Result { get; init; } = new();
    public string ProfileDisplayName { get; init; } = "";
    public string ProfileBasis { get; init; } = "";
    public IReadOnlyList<CalculationTraceEntry> Trace { get; init; } = [];
    public IReadOnlyList<DomainWarning> Warnings { get; init; } = [];
    public CalculationExplanationDocument Explanation { get; init; } = new();
}
