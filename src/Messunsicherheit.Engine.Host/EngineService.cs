using Messunsicherheit.Application.Explanation;
using Messunsicherheit.Application.Ports;
using Messunsicherheit.Application.Reports;
using Messunsicherheit.Application.UseCases;
using Messunsicherheit.Application.Validation;
using Messunsicherheit.Domain.Formulas;
using Messunsicherheit.Domain.Models;
using Messunsicherheit.Domain.Services;
using Messunsicherheit.Infrastructure;
using Messunsicherheit.Infrastructure.FormulaLibrary;
using Messunsicherheit.Infrastructure.Reports;
using Messunsicherheit.Infrastructure.Validation;

namespace Messunsicherheit.Engine.Host;

/// <summary>
/// Engine-Service-Schicht: transport- und UI-frei. Kapselt die bestehenden
/// Application-UseCases und Infrastructure-Adapter. Wird sowohl vom
/// HTTP-Loopback-Layer (TS-UI / CI) als auch vom CLI-One-Shot-Pfad benutzt.
/// Aendert keine Rechenkern-Semantik.
/// </summary>
public sealed class EngineService
{
    private readonly string _formulaDirectory;
    private readonly Lazy<FileCalculationProfileRepository> _profiles;
    private readonly Lazy<UncertaintyCalculator> _calculator;
    private readonly Lazy<CalculateUncertaintyUseCase> _calculate;
    private readonly Lazy<ValidationRunner> _validationRunner;
    private readonly Lazy<ReferenceValidationRepository> _referenceRepository;
    private readonly Lazy<ReferenceValidationRunner> _referenceRunner;
    private readonly Lazy<AuditReportBuilder> _reportBuilder;
    private readonly IReadOnlyList<IReportExporter> _exporters;

    public EngineService(string formulaDirectory)
    {
        _formulaDirectory = formulaDirectory;
        _profiles = new Lazy<FileCalculationProfileRepository>(() => new FileCalculationProfileRepository(_formulaDirectory));
        _calculator = new Lazy<UncertaintyCalculator>(() => new UncertaintyCalculator());
        _calculate = new Lazy<CalculateUncertaintyUseCase>(() => new CalculateUncertaintyUseCase(_profiles.Value, _calculator.Value));
        _validationRunner = new Lazy<ValidationRunner>(() => new ValidationRunner(_calculate.Value));
        _referenceRepository = new Lazy<ReferenceValidationRepository>(() => new ReferenceValidationRepository());
        _referenceRunner = new Lazy<ReferenceValidationRunner>(() => new ReferenceValidationRunner(_validationRunner.Value));
        _reportBuilder = new Lazy<AuditReportBuilder>(() => new AuditReportBuilder());
        _exporters = new IReportExporter[]
        {
            new JsonAuditReportExporter(),
            new PdfAuditReportExporter(),
            new CsvAuditReportExporter()
        };
    }

    public async Task<(UncertaintyResult Result, CalculationProfile Profile)> CalculateAsync(
        UncertaintyProject project,
        CancellationToken cancellationToken)
    {
        ArgumentNullException.ThrowIfNull(project);
        var profile = await _profiles.Value.LoadAsync(project.CalculationProfileId, cancellationToken);
        var result = await _calculate.Value.ExecuteAsync(project, cancellationToken);
        return (result, profile);
    }

    public async Task<(CalculationExplanationDocument Explanation, CalculationProfile Profile)> ExplainAsync(
        UncertaintyProject project,
        IReadOnlyList<string>? formulaIds,
        CancellationToken cancellationToken)
    {
        ArgumentNullException.ThrowIfNull(project);
        var profile = await _profiles.Value.LoadAsync(project.CalculationProfileId, cancellationToken);
        var (result, _) = await CalculateAsync(project, cancellationToken);
        var explanation = new CalculationExplanationService().Explain(result, profile, formulaIds);
        return (explanation, profile);
    }

    public async Task<(
        ValidationReport? Report,
        ReferenceValidationReportLite? ReferenceReport,
        IReadOnlyList<ReferenceValidationSuiteDetails> ReferenceSuites)> ValidateAsync(
        UncertaintyProject project,
        string? referenceDir,
        CancellationToken cancellationToken)
    {
        ArgumentNullException.ThrowIfNull(project);
        var schemaPath = ResolveSchemaPath();
        var suite = new ValidationTestSuite
        {
            Id = "engine-inline",
            Name = "Engine inline validation",
            SourceReference = project.CalculationProfileId,
            Cases = new List<ValidationCase>
            {
                new()
                {
                    Id = "engine-inline-001",
                    Name = "Inline-Projekt",
                    Source = "Engine",
                    Project = project
                }
            }
        };
        var report = await _validationRunner.Value.RunSuiteAsync(suite, cancellationToken);

        ReferenceValidationReportLite? referenceReport = null;
        IReadOnlyList<ReferenceValidationSuiteDetails> referenceSuites = [];
        if (!string.IsNullOrWhiteSpace(referenceDir))
        {
            if (!Directory.Exists(referenceDir))
            {
                throw new DirectoryNotFoundException($"Reference directory '{referenceDir}' does not exist.");
            }
            var loads = await _referenceRepository.Value.LoadAllAsync(referenceDir, schemaPath, cancellationToken);
            var reference = await _referenceRunner.Value.RunAsync(loads, cancellationToken);
            referenceReport = new ReferenceValidationReportLite(
                reference.Status.ToString(),
                reference.Passed,
                reference.SuiteCount,
                reference.CaseCount);
            referenceSuites = reference.Suites.Select(ToReferenceSuiteDetails).ToList();
        }

        return (report, referenceReport, referenceSuites);
    }

    public async Task<ExportReportResponse> ExportReportAsync(
        UncertaintyProject project,
        string format,
        string path,
        CancellationToken cancellationToken)
    {
        ArgumentNullException.ThrowIfNull(project);
        if (string.IsNullOrWhiteSpace(path))
        {
            throw new ArgumentException("Pfad ist erforderlich.", nameof(path));
        }
        var exporter = ResolveExporter(format);
        var (result, profile) = await CalculateAsync(project, cancellationToken);
        var report = _reportBuilder.Value.Build(project, profile, result);
        await exporter.ExportAsync(path, report, cancellationToken);
        var bytes = File.Exists(path) ? new FileInfo(path).Length : 0L;
        return new ExportReportResponse(path, exporter.Format, bytes);
    }

    public async Task<UncertaintyProject> LoadProjectAsync(string path, CancellationToken cancellationToken)
    {
        if (!File.Exists(path))
        {
            throw new FileNotFoundException($"Project file '{path}' was not found.");
        }
        var json = await File.ReadAllTextAsync(path, cancellationToken);
        var project = System.Text.Json.JsonSerializer.Deserialize<UncertaintyProject>(json, JsonSerialization.Options);
        return project ?? throw new InvalidOperationException("Project file is empty or invalid.");
    }

    public async Task SaveProjectAsync(UncertaintyProject project, string path, CancellationToken cancellationToken)
    {
        ArgumentNullException.ThrowIfNull(project);
        var json = System.Text.Json.JsonSerializer.Serialize(project, JsonSerialization.Options);
        await File.WriteAllTextAsync(path, json, cancellationToken);
    }

    private IReportExporter ResolveExporter(string format)
    {
        var normalized = format?.Trim().ToLowerInvariant() ?? "";
        return normalized switch
        {
            "json" => _exporters[0],
            "pdf" => _exporters[1],
            "csv" => _exporters[2],
            _ => throw new NotSupportedException($"Unbekanntes Report-Format '{format}'. Erlaubt: json, pdf, csv.")
        };
    }

    private static string ResolveSchemaPath()
    {
        var baseDir = AppContext.BaseDirectory;
        // Bevorzugt: das Reference-Validation-Schema. Faellt auf das generische
        // Validation-Testcase-Schema zurueck, falls nicht vorhanden.
        var candidates = new[]
        {
            Path.Combine(baseDir, "schemas", "reference-validation.schema.json"),
            Path.Combine(baseDir, "..", "..", "..", "..", "..", "schemas", "reference-validation.schema.json"),
            Path.Combine(baseDir, "schemas", "validation-testcase.schema.json"),
            Path.Combine(baseDir, "..", "..", "..", "..", "..", "schemas", "validation-testcase.schema.json"),
        };
        foreach (var c in candidates)
        {
            if (File.Exists(c)) return c;
        }
        return candidates[^1];
    }

    private static ReferenceValidationSuiteDetails ToReferenceSuiteDetails(ReferenceSuiteResult suite) =>
        new(
            suite.SuiteId,
            suite.SuiteName,
            ToDataStatusToken(suite.Source.DataStatus),
            suite.Status.ToString(),
            suite.Results.Select(ToReferenceCaseDetails).ToList(),
            suite.SchemaErrors);

    private static ReferenceValidationCaseDetails ToReferenceCaseDetails(ValidationRunResult result) =>
        new(
            result.CaseId,
            result.CaseName,
            result.Status.ToString(),
            result.FinalResults
                .Concat(result.Metrics)
                .Concat(result.IntermediateResults)
                .Select(ToReferenceMetricComparisonDetails)
                .ToList(),
            result.ExpectedWarningCodes,
            result.ActualWarningCodes,
            result.InvalidReason);

    private static ReferenceMetricComparisonDetails ToReferenceMetricComparisonDetails(MetricComparison comparison) =>
        new(
            comparison.Name,
            comparison.Expected,
            comparison.Actual,
            comparison.Tolerance,
            comparison.Difference,
            comparison.Passed);

    private static string ToDataStatusToken(ReferenceDataStatus status) =>
        status switch
        {
            ReferenceDataStatus.Dummy => "dummy",
            ReferenceDataStatus.Reference => "reference",
            ReferenceDataStatus.HandCalculated => "hand-calculated",
            _ => status.ToString()
        };
}
