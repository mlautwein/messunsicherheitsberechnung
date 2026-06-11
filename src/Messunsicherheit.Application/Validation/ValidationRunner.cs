using Messunsicherheit.Application.UseCases;
using Messunsicherheit.Domain.Formulas;
using Messunsicherheit.Domain.Models;
using System.Globalization;
using System.Text.Json;
using System.Text.Json.Serialization;
using System.Text.RegularExpressions;

namespace Messunsicherheit.Application.Validation;

public sealed class ValidationRunner
{
    private readonly CalculateUncertaintyUseCase _calculate;

    public ValidationRunner(CalculateUncertaintyUseCase calculate)
    {
        _calculate = calculate;
    }

    private static readonly JsonSerializerOptions SuiteJsonOptions = CreateSuiteJsonOptions();

    public async Task<IReadOnlyList<ValidationRunResult>> RunAsync(
        IEnumerable<ValidationCase> cases,
        CancellationToken cancellationToken = default)
    {
        var results = new List<ValidationRunResult>();
        foreach (var validationCase in cases)
        {
            results.Add(await RunCaseAsync(validationCase, cancellationToken));
        }

        return results;
    }

    public async Task<ValidationReport> RunSuiteAsync(
        ValidationTestSuite suite,
        CancellationToken cancellationToken = default)
    {
        var results = await RunAsync(suite.Cases, cancellationToken);
        return BuildReport(suite.Id, suite.Name, suite.SourceReference, [], results);
    }

    /// <summary>
    /// Prueft die Suite zuerst strukturell gegen das JSON-Schema. Bei Schemafehlern
    /// wird die Suite NICHT gerechnet; der Bericht erhaelt Status Invalid samt
    /// Begruendungen. Andernfalls werden die Faelle regulaer ausgewertet.
    /// </summary>
    public async Task<ValidationReport> RunSuiteFromJsonAsync(
        string suiteJson,
        string schemaJson,
        CancellationToken cancellationToken = default)
    {
        var schemaErrors = ValidationSchemaValidator.Validate(suiteJson, schemaJson);
        if (schemaErrors.Count > 0)
        {
            return BuildReport("", "", "", schemaErrors, []);
        }

        ValidationTestSuite suite;
        try
        {
            suite = JsonSerializer.Deserialize<ValidationTestSuite>(suiteJson, SuiteJsonOptions)
                ?? throw new InvalidOperationException("Suite ist leer.");
        }
        catch (Exception ex) when (ex is JsonException or InvalidOperationException)
        {
            return BuildReport("", "", "", [$"Suite trotz Schemapruefung nicht ladbar: {ex.Message}"], []);
        }

        var results = await RunAsync(suite.Cases, cancellationToken);
        return BuildReport(suite.Id, suite.Name, suite.SourceReference, [], results);
    }

    private async Task<ValidationRunResult> RunCaseAsync(
        ValidationCase validationCase,
        CancellationToken cancellationToken)
    {
        var sourceReference = string.IsNullOrWhiteSpace(validationCase.SourceReference)
            ? validationCase.Source
            : validationCase.SourceReference;

        try
        {
            var result = await _calculate.ExecuteAsync(validationCase.Project, cancellationToken);
            var metrics = validationCase.ExpectedMetrics.Select(metric => Compare(metric, result)).ToList();
            var finalResults = validationCase.ExpectedFinalResults.Select(expected => Compare(expected, result)).ToList();
            var intermediateResults = validationCase.ExpectedIntermediateResults.Select(expected => Compare(expected, result.Trace)).ToList();
            var actualWarningCodes = result.Warnings
                .Select(warning => warning.Code)
                .Where(code => !string.IsNullOrWhiteSpace(code))
                .Distinct(StringComparer.OrdinalIgnoreCase)
                .ToList();
            var actualWarningCodeSet = actualWarningCodes.ToHashSet(StringComparer.OrdinalIgnoreCase);
            var missingWarnings = validationCase.ExpectedWarningCodes
                .Where(code => !actualWarningCodeSet.Contains(code))
                .ToList();

            var passed = metrics.All(metric => metric.Passed)
                && finalResults.All(metric => metric.Passed)
                && intermediateResults.All(metric => metric.Passed)
                && missingWarnings.Count == 0;

            return new ValidationRunResult
            {
                CaseId = validationCase.Id,
                CaseName = validationCase.Name,
                SourceReference = sourceReference,
                Status = passed ? ValidationStatus.Passed : ValidationStatus.Failed,
                Passed = passed,
                Metrics = metrics,
                FinalResults = finalResults,
                IntermediateResults = intermediateResults,
                MissingWarningCodes = missingWarnings,
                ExpectedWarningCodes = validationCase.ExpectedWarningCodes,
                ActualWarningCodes = actualWarningCodes
            };
        }
        catch (FileNotFoundException ex)
        {
            // Fehlendes Berechnungsprofil: Testfall ist nicht auswertbar -> invalid, nicht gerechnet/bewertet.
            return Invalid(validationCase, sourceReference, $"Berechnungsprofil nicht gefunden: {ex.Message}");
        }
        catch (InvalidOperationException ex)
        {
            // Unbekannte/fehlende Metrik o. ae. strukturelle Auswertungsfehler -> invalid mit Begruendung.
            return Invalid(validationCase, sourceReference, $"Testfall nicht auswertbar: {ex.Message}");
        }
    }

    private static ValidationRunResult Invalid(ValidationCase validationCase, string sourceReference, string reason)
    {
        return new ValidationRunResult
        {
            CaseId = validationCase.Id,
            CaseName = validationCase.Name,
            SourceReference = sourceReference,
            Status = ValidationStatus.Invalid,
            Passed = false,
            InvalidReason = reason,
            ExpectedWarningCodes = validationCase.ExpectedWarningCodes,
            ActualWarningCodes = []
        };
    }

    private static ValidationReport BuildReport(
        string suiteId,
        string suiteName,
        string sourceReference,
        IReadOnlyList<string> schemaErrors,
        IReadOnlyList<ValidationRunResult> results)
    {
        ValidationStatus status;
        if (schemaErrors.Count > 0 || results.Any(result => result.Status == ValidationStatus.Invalid))
        {
            status = ValidationStatus.Invalid;
        }
        else if (results.Any(result => result.Status == ValidationStatus.Failed))
        {
            status = ValidationStatus.Failed;
        }
        else
        {
            status = ValidationStatus.Passed;
        }

        return new ValidationReport
        {
            SuiteId = suiteId,
            SuiteName = suiteName,
            SourceReference = sourceReference,
            Status = status,
            Passed = status == ValidationStatus.Passed,
            SchemaErrors = schemaErrors,
            Results = results
        };
    }

    private static JsonSerializerOptions CreateSuiteJsonOptions()
    {
        var options = new JsonSerializerOptions
        {
            PropertyNamingPolicy = JsonNamingPolicy.CamelCase,
            PropertyNameCaseInsensitive = true
        };
        options.Converters.Add(new JsonStringEnumConverter());
        return options;
    }

    private static MetricComparison Compare(ExpectedMetric expected, UncertaintyResult result)
    {
        var actual = ResolveMetric(expected.Name, result);
        return CreateComparison(expected.Name, expected.Expected, actual, expected.Tolerance, expected.Unit, expected.SourceReference);
    }

    private static MetricComparison Compare(ExpectedResultValue expected, UncertaintyResult result)
    {
        var actual = ResolveMetric(expected.Name, result);
        return CreateComparison(expected.Name, expected.Expected, actual, expected.Tolerance, expected.Unit, expected.SourceReference);
    }

    private static MetricComparison Compare(ExpectedTraceValue expected, IReadOnlyList<CalculationTraceEntry> trace)
    {
        var step = trace.FirstOrDefault(item =>
            (!string.IsNullOrWhiteSpace(expected.StepId) && item.StepId.Equals(expected.StepId, StringComparison.OrdinalIgnoreCase))
            || (!string.IsNullOrWhiteSpace(expected.FormulaId) && item.FormulaId.Equals(expected.FormulaId, StringComparison.OrdinalIgnoreCase)));

        if (step is null)
        {
            return new MetricComparison
            {
                Name = CreateTraceComparisonName(expected),
                Expected = expected.Expected,
                Actual = double.NaN,
                ActualText = "Trace-Schritt nicht gefunden",
                Tolerance = expected.Tolerance,
                Difference = double.NaN,
                Unit = expected.Unit,
                SourceReference = expected.SourceReference,
                Passed = false
            };
        }

        var actualText = ResolveTraceValueText(step, expected);
        var actual = TryParseFirstNumber(actualText, out var parsed)
            ? parsed
            : double.NaN;
        return CreateComparison(
            CreateTraceComparisonName(expected),
            expected.Expected,
            actual,
            expected.Tolerance,
            expected.Unit,
            expected.SourceReference,
            actualText);
    }

    private static MetricComparison CreateComparison(
        string name,
        double expected,
        double actual,
        double tolerance,
        string unit,
        string sourceReference,
        string? actualText = null)
    {
        var difference = actual - expected;
        return new MetricComparison
        {
            Name = name,
            Expected = expected,
            Actual = actual,
            ActualText = actualText ?? actual.ToString("G12", CultureInfo.InvariantCulture),
            Tolerance = tolerance,
            Difference = difference,
            Unit = unit,
            SourceReference = sourceReference,
            Passed = !double.IsNaN(actual) && Math.Abs(difference) <= tolerance
        };
    }

    private static double ResolveMetric(string name, UncertaintyResult result)
    {
        return name switch
        {
            "precisionStandardUncertainty" => result.PrecisionStandardUncertainty,
            "biasStandardUncertainty" => result.BiasStandardUncertainty,
            "biasResidualStandardUncertainty" => result.BiasResidualStandardUncertainty,
            "combinedStandardUncertainty" => result.CombinedStandardUncertainty,
            "expandedUncertainty" => result.ExpandedUncertainty,
            "residualCombinedStandardUncertainty" => result.ResidualCombinedStandardUncertainty ?? double.NaN,
            "residualExpandedUncertainty" => result.ResidualExpandedUncertainty ?? double.NaN,
            "reportedStandardUncertainty" => result.ReportedStandardUncertainty,
            "reportedExpandedUncertainty" => result.ReportedExpandedUncertainty,
            "absoluteUncertainty" => result.AbsoluteUncertainty,
            "relativeUncertaintyPercent" => result.RelativeUncertaintyPercent ?? double.NaN,
            "reportedValue" => result.ReportedValue,
            _ => throw new InvalidOperationException($"Unknown validation metric '{name}'.")
        };
    }

    private static string ResolveTraceValueText(CalculationTraceEntry step, ExpectedTraceValue expected)
    {
        return expected.ValueKind.ToLowerInvariant() switch
        {
            "input" => step.Inputs.TryGetValue(expected.Name, out var value) ? value : "",
            "intermediate" => step.IntermediateResults.TryGetValue(expected.Name, out var value) ? value : "",
            "output" => step.Output,
            _ => ""
        };
    }

    private static string CreateTraceComparisonName(ExpectedTraceValue expected)
    {
        var step = !string.IsNullOrWhiteSpace(expected.StepId) ? expected.StepId : expected.FormulaId;
        return $"{step}.{expected.ValueKind}.{expected.Name}";
    }

    private static bool TryParseFirstNumber(string value, out double number)
    {
        number = double.NaN;
        var match = Regex.Match(value, @"[-+]?\d+(?:[\.,]\d+)?(?:[eE][-+]?\d+)?");
        if (!match.Success)
        {
            return false;
        }

        return double.TryParse(
            match.Value.Replace(',', '.'),
            NumberStyles.Float,
            CultureInfo.InvariantCulture,
            out number);
    }
}
