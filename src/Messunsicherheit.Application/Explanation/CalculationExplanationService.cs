using Messunsicherheit.Domain.Formulas;
using Messunsicherheit.Domain.Models;

namespace Messunsicherheit.Application.Explanation;

public interface ICalculationExplanationService
{
    CalculationExplanationDocument Explain(
        UncertaintyResult result,
        CalculationProfile profile,
        IEnumerable<string>? formulaIds = null);
}

public sealed class CalculationExplanationService : ICalculationExplanationService
{
    public CalculationExplanationDocument Explain(
        UncertaintyResult result,
        CalculationProfile profile,
        IEnumerable<string>? formulaIds = null)
    {
        ArgumentNullException.ThrowIfNull(result);
        ArgumentNullException.ThrowIfNull(profile);

        var selectedFormulaIds = formulaIds?.ToHashSet(StringComparer.OrdinalIgnoreCase);
        var traceEntries = selectedFormulaIds is null
            ? result.Trace
            : result.Trace.Where(step => selectedFormulaIds.Contains(step.FormulaId)).ToList();

        return new CalculationExplanationDocument
        {
            CalculationProfileId = profile.Id,
            Items = traceEntries.Select(step => BuildItem(step, profile, result.Warnings)).ToList()
        };
    }

    private static CalculationExplanationItem BuildItem(
        CalculationTraceEntry step,
        CalculationProfile profile,
        IReadOnlyList<DomainWarning> calculationWarnings)
    {
        var formula = profile.FindFormula(step.FormulaId);

        // Variablen werden aus den Formelmetadaten erzeugt (nicht aus den Laufzeit-Trace-Schluesseln),
        // damit jede Variable Symbol/Bedeutung/Einheit aus dem Profil traegt und keine generischen
        // Platzhalter entstehen. Die konkreten Laufzeitwerte stehen weiterhin in InsertedValues und
        // IntermediateResults.
        var variables = new List<VariableExplanation>();
        variables.AddRange(formula.Inputs.Select(parameter => CreateVariable(parameter, "input")));
        variables.AddRange(formula.Intermediates.Select(parameter => CreateVariable(parameter, "intermediate")));
        variables.AddRange(formula.Outputs.Select(parameter => CreateVariable(parameter, "output")));

        var warnings = step.Warnings.Count > 0
            ? step.Warnings
            : MatchStepWarnings(step, calculationWarnings);

        return new CalculationExplanationItem
        {
            ResultName = ResolveResultName(step, formula),
            FormulaId = formula.Id,
            FormulaVersion = formula.Version,
            FormulaName = formula.Name,
            MathematicalNotation = string.IsNullOrWhiteSpace(formula.Expression)
                ? "Nicht konfiguriert"
                : formula.Expression,
            Variables = variables
                .GroupBy(variable => $"{variable.Direction}:{variable.Name}", StringComparer.OrdinalIgnoreCase)
                .Select(group => group.First())
                .ToList(),
            InsertedValues = step.Inputs
                .Select(pair => new ExplanationValue { Name = pair.Key, Value = pair.Value })
                .ToList(),
            IntermediateResults = step.IntermediateResults
                .Select(pair => new ExplanationValue { Name = pair.Key, Value = pair.Value })
                .ToList(),
            FinalResult = step.Output,
            Unit = step.Unit,
            Rounding = string.IsNullOrWhiteSpace(step.Rounding) ? "Nicht konfiguriert" : step.Rounding,
            SourceReference = string.IsNullOrWhiteSpace(step.SourceReference)
                ? formula.Source
                : step.SourceReference,
            PlausibilityWarnings = warnings
        };
    }

    private static VariableExplanation CreateVariable(FormulaParameterDefinition definition, string direction)
    {
        return new VariableExplanation
        {
            Name = definition.Name,
            Symbol = string.IsNullOrWhiteSpace(definition.Symbol) ? definition.Name : definition.Symbol,
            Meaning = string.IsNullOrWhiteSpace(definition.Description) ? definition.Name : definition.Description,
            UnitRole = definition.UnitRole,
            Direction = direction
        };
    }

    private static IReadOnlyList<DomainWarning> MatchStepWarnings(
        CalculationTraceEntry step,
        IReadOnlyList<DomainWarning> calculationWarnings)
    {
        var prefix = step.FormulaId.Split('.').FirstOrDefault() ?? "";
        return calculationWarnings
            .Where(warning => warning.Code.StartsWith(prefix, StringComparison.OrdinalIgnoreCase))
            .ToList();
    }

    private static string ResolveResultName(CalculationTraceEntry step, FormulaDefinition formula)
    {
        var outputName = formula.Outputs.FirstOrDefault()?.Name;
        if (!string.IsNullOrWhiteSpace(outputName))
        {
            return outputName;
        }

        return !string.IsNullOrWhiteSpace(formula.Name)
            ? formula.Name
            : step.StepId;
    }
}

