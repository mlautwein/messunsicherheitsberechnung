using System.Text.Json;
using System.Text.Json.Nodes;
using Messunsicherheit.Application.Analysis;
using Messunsicherheit.Application.Explanation;
using Messunsicherheit.Application.Gum;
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
    private readonly Lazy<EvaluateUncertaintyCurveUseCase> _evaluateCurve;
    private readonly Lazy<EvaluateGumUncertaintyUseCase> _evaluateGum;
    private readonly Lazy<RunMonteCarloUseCase> _runMonteCarlo;
    private readonly Lazy<ValidationRunner> _validationRunner;
    private readonly Lazy<ReferenceValidationRepository> _referenceRepository;
    private readonly Lazy<ReferenceValidationRunner> _referenceRunner;
    private readonly Lazy<AuditReportBuilder> _reportBuilder;
    private readonly Lazy<AuditReportPreviewRenderer> _reportRenderer;
    private readonly IReadOnlyList<IReportExporter> _exporters;

    public EngineService(string formulaDirectory)
    {
        _formulaDirectory = formulaDirectory;
        _profiles = new Lazy<FileCalculationProfileRepository>(() => new FileCalculationProfileRepository(_formulaDirectory));
        _calculator = new Lazy<UncertaintyCalculator>(() => new UncertaintyCalculator());
        _calculate = new Lazy<CalculateUncertaintyUseCase>(() => new CalculateUncertaintyUseCase(_profiles.Value, _calculator.Value));
        _evaluateCurve = new Lazy<EvaluateUncertaintyCurveUseCase>(() => new EvaluateUncertaintyCurveUseCase(_profiles.Value, _calculator.Value));
        _evaluateGum = new Lazy<EvaluateGumUncertaintyUseCase>(() => new EvaluateGumUncertaintyUseCase());
        _runMonteCarlo = new Lazy<RunMonteCarloUseCase>(() => new RunMonteCarloUseCase());
        _validationRunner = new Lazy<ValidationRunner>(() => new ValidationRunner(_calculate.Value));
        _referenceRepository = new Lazy<ReferenceValidationRepository>(() => new ReferenceValidationRepository());
        _referenceRunner = new Lazy<ReferenceValidationRunner>(() => new ReferenceValidationRunner(_validationRunner.Value));
        _reportBuilder = new Lazy<AuditReportBuilder>(() => new AuditReportBuilder());
        _reportRenderer = new Lazy<AuditReportPreviewRenderer>(() => new AuditReportPreviewRenderer());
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

    /// <summary>
    /// Wertet die u(c)-Kurve ueber den angegebenen Bereich aus (Endpunkt
    /// <c>uncertainty:evaluate-curve</c>). Reine Top-down-Auswertung ueber
    /// Stuetzstellen; aendert die bestehende <c>calculate</c>-Semantik nicht.
    /// </summary>
    public Task<UncertaintyCurveResult> EvaluateCurveAsync(
        UncertaintyProject project,
        UncertaintyCurveRange range,
        CancellationToken cancellationToken)
    {
        ArgumentNullException.ThrowIfNull(project);
        ArgumentNullException.ThrowIfNull(range);
        return _evaluateCurve.Value.ExecuteAsync(project, range, cancellationToken);
    }

    /// <summary>
    /// GUM/GUF-Auswertung (Endpunkt <c>gum:evaluate</c>, Welle 2): lineare
    /// Unsicherheitsfortpflanzung nach JCGM 100 aus dem
    /// <c>project.measurementModel</c>. Voellig getrennt von der Top-down-
    /// Berechnung (<c>calculate</c>), die unveraendert bleibt. Synchron, da die
    /// GUF-Auswertung guenstig ist. Modell-/Ausdrucksfehler werden als
    /// <see cref="Messunsicherheit.Domain.Gum.GumModelException"/> bzw.
    /// <see cref="Messunsicherheit.Domain.Gum.GumExpressionException"/> geworfen.
    /// </summary>
    public GumEvaluation EvaluateGum(UncertaintyProject project)
    {
        ArgumentNullException.ThrowIfNull(project);
        return _evaluateGum.Value.Execute(project);
    }

    /// <summary>
    /// Monte-Carlo-Auswertung (Endpunkt <c>montecarlo:run</c>, Welle 3, JCGM 101):
    /// Verteilungspropagation durch das <c>project.measurementModel</c>. Voellig
    /// getrennt von Top-down (<c>calculate</c>) und GUF (<c>gum:evaluate</c>), die
    /// unveraendert bleiben. Synchron mit fester Stichprobenzahl (kein Async-Job).
    /// Modell-/Verteilungs-/Ausfuehrungsfehler werden als
    /// <see cref="Messunsicherheit.Domain.Gum.MonteCarloException"/> geworfen.
    /// </summary>
    public MonteCarloEvaluation RunMonteCarlo(UncertaintyProject project)
    {
        ArgumentNullException.ThrowIfNull(project);
        return _runMonteCarlo.Value.Execute(project);
    }

    /// <summary>
    /// Beschreibt ein Profil rein lesend (Endpunkt <c>profiles:describe</c>):
    /// Metadaten, unterstuetzte Modi, Feld- und Warncode-Hilfen sowie
    /// beschreibende Formel-Metadaten. Ohne <paramref name="profileId"/> wird
    /// das Default-Profil eines neuen Projekts beschrieben. Fuehrt KEINE
    /// Berechnung aus und interpretiert keine Formeln.
    /// </summary>
    public async Task<DescribeProfileResponse> DescribeProfileAsync(
        string? profileId,
        CancellationToken cancellationToken)
    {
        var id = string.IsNullOrWhiteSpace(profileId)
            ? new UncertaintyProject().CalculationProfileId
            : profileId.Trim();
        var profile = await _profiles.Value.LoadAsync(id, cancellationToken);
        return ProfileMetadataBuilder.Build(profile);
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
        // Export-Zielverzeichnis explizit pruefen, damit ein ungueltiger Pfad als
        // export_dir.invalid gemeldet wird (und nicht ueber einen generischen
        // IO-/DirectoryNotFound-Fehler als reference_dir.invalid).
        var exportDir = Path.GetDirectoryName(Path.GetFullPath(path));
        if (!string.IsNullOrEmpty(exportDir) && !Directory.Exists(exportDir))
        {
            throw new ExportDirectoryNotFoundException($"Export directory '{exportDir}' does not exist.");
        }
        var exporter = ResolveExporter(format);
        var (result, profile) = await CalculateAsync(project, cancellationToken);
        var report = _reportBuilder.Value.Build(project, profile, result);
        await exporter.ExportAsync(path, report, cancellationToken);
        var bytes = File.Exists(path) ? new FileInfo(path).Length : 0L;
        var profileHeader = new ProfileHeader(profile.Id, profile.DisplayName, profile.Basis);
        return new ExportReportResponse(
            path,
            exporter.Format,
            bytes,
            EngineResponseMetadata.BuildExportMetadata(project, profileHeader, result));
    }

    public async Task<RenderReportResponse> RenderReportAsync(
        UncertaintyProject project,
        string format,
        string? variant,
        CancellationToken cancellationToken)
    {
        ArgumentNullException.ThrowIfNull(project);

        var (result, profile) = await CalculateAsync(project, cancellationToken);
        var report = _reportBuilder.Value.Build(project, profile, result);
        var rendered = _reportRenderer.Value.Render(report, format, variant);
        var profileHeader = new ProfileHeader(profile.Id, profile.DisplayName, profile.Basis);

        return new RenderReportResponse(
            rendered.Format,
            rendered.Variant,
            rendered.ContentType,
            rendered.ContentEncoding,
            rendered.Content,
            rendered.Bytes,
            rendered.Sections,
            EngineResponseMetadata.BuildExportMetadata(project, profileHeader, result));
    }

    public async Task<UncertaintyProject> LoadProjectAsync(string path, CancellationToken cancellationToken)
    {
        var (project, _) = await LoadProjectWithMetadataAsync(path, cancellationToken);
        return project;
    }

    /// <summary>
    /// Laedt ein Projekt und die optional mitgespeicherten UI-Stammdaten
    /// (<c>uiMetadata</c>). Aeltere Projektdateien ohne dieses Feld liefern
    /// <c>null</c> zurueck (additiv, abwaertskompatibel). Eine fehlende Datei wirft
    /// <see cref="ProjectNotFoundException"/> (=> <c>project.not_found</c>).
    /// </summary>
    public async Task<(UncertaintyProject Project, UiMetadata? UiMetadata)> LoadProjectWithMetadataAsync(
        string path,
        CancellationToken cancellationToken)
    {
        if (!File.Exists(path))
        {
            throw new ProjectNotFoundException($"Project file '{path}' was not found.");
        }
        var json = await File.ReadAllTextAsync(path, cancellationToken);
        if (JsonNode.Parse(json) is not JsonObject root)
        {
            throw new InvalidOperationException("Project file is empty or invalid.");
        }

        // uiMetadata ist additiv und liegt als Geschwister-Feld neben den
        // Projektfeldern. Beim Deserialisieren des Projekts wird es ignoriert
        // (unbekannte Member werden uebersprungen).
        UiMetadata? uiMetadata = null;
        if (root.TryGetPropertyValue("uiMetadata", out var metaNode) && metaNode is not null)
        {
            uiMetadata = metaNode.Deserialize<UiMetadata>(JsonSerialization.Options);
        }

        var project = root.Deserialize<UncertaintyProject>(JsonSerialization.Options)
            ?? throw new InvalidOperationException("Project file is empty or invalid.");
        return (project, uiMetadata);
    }

    /// <summary>
    /// Speichert das Projekt <b>atomar</b>: zuerst in eine temporaere Datei im
    /// Zielverzeichnis (gleiches Dateisystem), auf Platte gezwungen, dann per
    /// atomarem Replace/Move auf den Zielpfad. Eine vorhandene Originaldatei wird
    /// dabei nach <c>&lt;pfad&gt;.bak</c> gesichert. Schlaegt irgendein Schritt fehl,
    /// bleibt die Originaldatei unveraendert und es bleiben keine Temp-Reste
    /// zurueck. Reine IO-Haerteung — keine Fachlogik.
    /// </summary>
    public async Task SaveProjectAsync(
        UncertaintyProject project,
        string path,
        CancellationToken cancellationToken,
        UiMetadata? uiMetadata = null)
    {
        ArgumentNullException.ThrowIfNull(project);
        if (string.IsNullOrWhiteSpace(path))
        {
            throw new ArgumentException("Pfad ist erforderlich.", nameof(path));
        }

        var json = SerializeProjectFile(project, uiMetadata);

        var fullPath = Path.GetFullPath(path);
        var directory = Path.GetDirectoryName(fullPath);
        if (string.IsNullOrEmpty(directory))
        {
            throw new ArgumentException($"Pfad hat kein Verzeichnis: {path}", nameof(path));
        }
        Directory.CreateDirectory(directory);

        // Temp-Datei im selben Verzeichnis -> gleiches Volume -> atomarer Rename moeglich.
        var tempPath = Path.Combine(directory, $".{Path.GetFileName(fullPath)}.{Guid.NewGuid():N}.tmp");

        try
        {
            // Ohne BOM serialisieren und vor dem Umbenennen auf die Platte zwingen.
            var bytes = new System.Text.UTF8Encoding(encoderShouldEmitUTF8Identifier: false).GetBytes(json);
            await using (var stream = new FileStream(
                tempPath, FileMode.CreateNew, FileAccess.Write, FileShare.None))
            {
                await stream.WriteAsync(bytes, cancellationToken);
                await stream.FlushAsync(cancellationToken);
                stream.Flush(flushToDisk: true);
            }

            if (File.Exists(fullPath))
            {
                // Atomar ersetzen und die alte Datei nach .bak sichern.
                var backupPath = fullPath + ".bak";
                try
                {
                    File.Replace(tempPath, fullPath, backupPath, ignoreMetadataErrors: true);
                }
                catch (Exception ex) when (ex is PlatformNotSupportedException or IOException)
                {
                    // Fallback fuer Dateisysteme ohne Replace-Unterstuetzung:
                    // erst die Sicherung erstellen, dann atomar ueberschreiben.
                    File.Copy(fullPath, backupPath, overwrite: true);
                    File.Move(tempPath, fullPath, overwrite: true);
                }
            }
            else
            {
                // Neue Datei: einfacher atomarer Rename, keine Sicherung noetig.
                File.Move(tempPath, fullPath);
            }
        }
        catch
        {
            TryDeleteFile(tempPath);
            throw;
        }
    }

    /// <summary>
    /// Serialisiert das Projekt fuer die Datei und mischt — falls vorhanden — die
    /// additiven UI-Stammdaten als Geschwister-Feld <c>uiMetadata</c> dazu. Ohne
    /// uiMetadata bleibt das Dateiformat byte-identisch zur bisherigen Ausgabe
    /// (Abwaertskompatibilitaet). Keine Fachlogik.
    /// </summary>
    private static string SerializeProjectFile(UncertaintyProject project, UiMetadata? uiMetadata)
    {
        if (uiMetadata is null)
        {
            return JsonSerializer.Serialize(project, JsonSerialization.Options);
        }
        if (JsonSerializer.SerializeToNode(project, JsonSerialization.Options) is not JsonObject node)
        {
            throw new InvalidOperationException("Projekt konnte nicht serialisiert werden.");
        }
        node["uiMetadata"] = JsonSerializer.SerializeToNode(uiMetadata, JsonSerialization.Options);
        return node.ToJsonString(JsonSerialization.Options);
    }

    private static void TryDeleteFile(string path)
    {
        try
        {
            if (File.Exists(path))
            {
                File.Delete(path);
            }
        }
        catch
        {
            // Best effort: ein zurueckgebliebener Temp-Rest darf das Speichern nicht maskieren.
        }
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
