using Messunsicherheit.Domain.Models;

namespace Messunsicherheit.Domain.Formulas;

public sealed record CalculationTraceEntry
{
    public string StepId { get; init; } = "";
    public string FormulaId { get; init; } = "";
    public string FormulaName { get; init; } = "";
    public string SourceReference { get; init; } = "";
    public IReadOnlyDictionary<string, string> Inputs { get; init; } = new Dictionary<string, string>();
    public IReadOnlyDictionary<string, string> IntermediateResults { get; init; } = new Dictionary<string, string>();
    public string Output { get; init; } = "";
    public string Unit { get; init; } = "";
    public string Rounding { get; init; } = "";
    public IReadOnlyList<string> Conditions { get; init; } = [];
    public IReadOnlyList<DomainWarning> Warnings { get; init; } = [];
}

