using Messunsicherheit.Domain.Models;

namespace Messunsicherheit.Application.Explanation;

public sealed record CalculationExplanationDocument
{
    public string Title { get; init; } = "Explain Calculation";
    public string CalculationProfileId { get; init; } = "";
    public IReadOnlyList<CalculationExplanationItem> Items { get; init; } = [];
}

public sealed record CalculationExplanationItem
{
    public string ResultName { get; init; } = "";
    public string FormulaId { get; init; } = "";
    public string FormulaVersion { get; init; } = "";
    public string FormulaName { get; init; } = "";
    public string MathematicalNotation { get; init; } = "";
    public IReadOnlyList<VariableExplanation> Variables { get; init; } = [];
    public IReadOnlyList<ExplanationValue> InsertedValues { get; init; } = [];
    public IReadOnlyList<ExplanationValue> IntermediateResults { get; init; } = [];
    public string FinalResult { get; init; } = "";
    public string Unit { get; init; } = "";
    public string Rounding { get; init; } = "";
    public string SourceReference { get; init; } = "";
    public IReadOnlyList<DomainWarning> PlausibilityWarnings { get; init; } = [];
}

public sealed record VariableExplanation
{
    public string Name { get; init; } = "";
    public string Symbol { get; init; } = "";
    public string Meaning { get; init; } = "";
    public string UnitRole { get; init; } = "";
    public string Direction { get; init; } = "";
}

public sealed record ExplanationValue
{
    public string Name { get; init; } = "";
    public string Value { get; init; } = "";
}

public sealed record CalculationExplanationViewModel
{
    public string Title { get; init; } = "";
    public IReadOnlyList<CalculationExplanationItemViewModel> Items { get; init; } = [];
}

public sealed record CalculationExplanationItemViewModel
{
    public string Header { get; init; } = "";
    public string Formula { get; init; } = "";
    public IReadOnlyList<LabelValueViewModel> Variables { get; init; } = [];
    public IReadOnlyList<LabelValueViewModel> InsertedValues { get; init; } = [];
    public IReadOnlyList<LabelValueViewModel> IntermediateResults { get; init; } = [];
    public string FinalResult { get; init; } = "";
    public string Unit { get; init; } = "";
    public string Rounding { get; init; } = "";
    public string SourceReference { get; init; } = "";
    public IReadOnlyList<string> Warnings { get; init; } = [];
}

public sealed record LabelValueViewModel
{
    public string Label { get; init; } = "";
    public string Value { get; init; } = "";
}

public sealed record PdfReportSection
{
    public string Heading { get; init; } = "Explain Calculation";
    public IReadOnlyList<string> Lines { get; init; } = [];
}

