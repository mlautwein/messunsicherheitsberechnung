namespace Messunsicherheit.Application.Validation;

/// <summary>
/// Batch-Runner fuer Referenzvalidierungsfaelle. Nutzt den bestehenden
/// <see cref="ValidationRunner"/> fuer den Soll-Ist-Vergleich (inkl. Invalid-Behandlung
/// bei fehlendem Profil/unbekannter Metrik) und reichert das Ergebnis um die
/// Quellen-/Provenienz-Informationen der Referenzfaelle an. Schema-ungueltige
/// Dateien werden nicht gerechnet, sondern mit Status Invalid und Begruendung berichtet.
/// </summary>
public sealed class ReferenceValidationRunner
{
    private readonly ValidationRunner _inner;

    public ReferenceValidationRunner(ValidationRunner inner)
    {
        _inner = inner;
    }

    public async Task<ReferenceValidationReport> RunAsync(
        IReadOnlyList<ReferenceSuiteLoad> loads,
        CancellationToken cancellationToken = default)
    {
        var suiteResults = new List<ReferenceSuiteResult>();
        var caseCount = 0;
        var dummySuiteCount = 0;

        foreach (var load in loads)
        {
            if (load.SchemaErrors.Count > 0 || load.Suite is null)
            {
                suiteResults.Add(new ReferenceSuiteResult
                {
                    FileName = load.FileName,
                    SuiteId = load.Suite?.Id ?? load.FileName,
                    SuiteName = load.Suite?.Name ?? load.FileName,
                    Source = load.Suite?.Source ?? new ReferenceSource(),
                    Status = ValidationStatus.Invalid,
                    SchemaErrors = load.SchemaErrors.Count > 0
                        ? load.SchemaErrors
                        : ["Suite konnte nicht geladen werden."],
                    Results = []
                });
                continue;
            }

            var suite = load.Suite;
            if (suite.Source.DataStatus == ReferenceDataStatus.Dummy)
            {
                dummySuiteCount++;
            }

            caseCount += suite.Cases.Count;
            var validationCases = suite.Cases.Select(referenceCase => ToValidationCase(suite.Source, referenceCase)).ToList();
            var results = await _inner.RunAsync(validationCases, cancellationToken);

            suiteResults.Add(new ReferenceSuiteResult
            {
                FileName = load.FileName,
                SuiteId = suite.Id,
                SuiteName = suite.Name,
                Source = suite.Source,
                Status = AggregateStatus(results),
                Results = results
            });
        }

        var overall = AggregateSuiteStatus(suiteResults);
        return new ReferenceValidationReport
        {
            Status = overall,
            Passed = overall == ValidationStatus.Passed,
            SuiteCount = suiteResults.Count,
            CaseCount = caseCount,
            DummySuiteCount = dummySuiteCount,
            Suites = suiteResults
        };
    }

    private static ValidationCase ToValidationCase(ReferenceSource source, ReferenceValidationCase referenceCase)
    {
        var provenance = $"{source.Name} {source.Version} | {source.DocumentReference} [{source.DataStatus}]";
        return new ValidationCase
        {
            Id = referenceCase.Id,
            Name = referenceCase.Name,
            Source = source.Name,
            SourceReference = provenance,
            Project = referenceCase.Project,
            ExpectedFinalResults = referenceCase.ExpectedFinalResults,
            ExpectedIntermediateResults = referenceCase.ExpectedIntermediateResults,
            ExpectedWarningCodes = referenceCase.ExpectedWarningCodes
        };
    }

    private static ValidationStatus AggregateStatus(IReadOnlyList<ValidationRunResult> results)
    {
        if (results.Any(result => result.Status == ValidationStatus.Invalid))
        {
            return ValidationStatus.Invalid;
        }

        return results.Any(result => result.Status == ValidationStatus.Failed)
            ? ValidationStatus.Failed
            : ValidationStatus.Passed;
    }

    private static ValidationStatus AggregateSuiteStatus(IReadOnlyList<ReferenceSuiteResult> suites)
    {
        if (suites.Any(suite => suite.Status == ValidationStatus.Invalid))
        {
            return ValidationStatus.Invalid;
        }

        return suites.Any(suite => suite.Status == ValidationStatus.Failed)
            ? ValidationStatus.Failed
            : ValidationStatus.Passed;
    }
}
