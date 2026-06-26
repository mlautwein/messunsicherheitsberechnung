using System.Reflection;
using System.Text.Json;
using System.Text.Json.Serialization;
using Messunsicherheit.Application.Budget;
using Messunsicherheit.Application.Explanation;
using Messunsicherheit.Application.Reports;
using Messunsicherheit.Application.Validation;
using Messunsicherheit.Domain.Gum;
using Messunsicherheit.Domain.Models;

namespace Messunsicherheit.Engine.Host;

public static class EngineInfoProvider
{
    public const string SchemaVersion = "1.0";
    public const string Name = "Messunsicherheit";
    public static readonly string Version = ResolveVersion();

    private static string ResolveVersion()
    {
        var info = Assembly.GetExecutingAssembly()
            .GetCustomAttribute<AssemblyInformationalVersionAttribute>()?.InformationalVersion;
        if (string.IsNullOrWhiteSpace(info))
        {
            return "0.0.0";
        }
        var plusIdx = info.IndexOf('+');
        return plusIdx > 0 ? info[..plusIdx] : info;
    }
}

public sealed record EngineInfo(string Name, string Version);

public sealed record EngineResponse<T>(string SchemaVersion, EngineInfo Engine, T? Result, EngineErrorEnvelope? Error) where T : class
{
    public static EngineResponse<T> Ok(T result) =>
        new(EngineInfoProvider.SchemaVersion, new EngineInfo(EngineInfoProvider.Name, EngineInfoProvider.Version), result, null);

    public static EngineResponse<T> Fail(EngineError error) =>
        new(EngineInfoProvider.SchemaVersion, new EngineInfo(EngineInfoProvider.Name, EngineInfoProvider.Version), null, new EngineErrorEnvelope(error.Code, error.Message, error.Details));
}

public sealed record EngineErrorEnvelope(string Code, string Message, IReadOnlyDictionary<string, object?>? Details);

public static class EngineResponseMetadata
{
    public static IReadOnlyList<UncertaintyContribution> BuildContributions(
        UncertaintyProject project,
        UncertaintyResult result) =>
        UncertaintyBudgetContributionBuilder.Build(project, result);

    public static ExportMetadata BuildExportMetadata(
        UncertaintyProject project,
        ProfileHeader profile,
        UncertaintyResult result,
        ExportValidationSummary? validationSummary = null) =>
        new(
            BuildContributions(project, result),
            new ExportMethodMetadata(
                project.Name,
                project.Laboratory,
                project.Analyst,
                project.Method.MethodName,
                project.Method.Parameter,
                project.Method.Matrix,
                project.Method.Unit,
                profile.Id,
                profile.DisplayName,
                profile.Basis,
                result.MethodKind),
            validationSummary);

}

// --- Engine-versionierte Requests ---

/// <summary>
/// Rein beschreibende UI-Stammdaten (additiv, optional). Beeinflusst die
/// Berechnung nicht; wird beim Speichern/Laden mitgefuehrt.
/// DataProvenance kennzeichnet die Datenherkunft ("synthetic"/"real").
/// Null-Felder werden nicht serialisiert, damit Schema (string|absent) und
/// Dateiformat additiv bleiben.
/// </summary>
public sealed record UiMetadata(
    [property: JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingNull)] string? Description = null,
    [property: JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingNull)] string? Remarks = null,
    [property: JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingNull)] string? DataProvenance = null);

/// <summary>
/// Request fuer <c>profiles:describe</c> (additiv, rein lesend). Optionaler
/// <c>profileId</c>; ohne Angabe wird das Default-Profil eines neuen Projekts
/// beschrieben. Aendert keine Berechnung.
/// </summary>
public sealed record DescribeProfileRequest(
    [property: JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingNull)] string? ProfileId = null);

/// <summary>
/// Beschreibender Feldhinweis (Pflicht- bzw. Optionaleingabe) fuer die UI-Hilfe.
/// <c>UnitRole</c> ist additiv/optional und wird nur bei Wert serialisiert.
/// </summary>
public sealed record ProfileFieldDescriptor(
    string Key,
    string Label,
    string Description,
    [property: JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingNull)] string? UnitRole = null);

/// <summary>Beschreibender Formelparameter (gespiegelt aus dem Profil, nur lesend).</summary>
public sealed record ProfileFormulaParameter(
    string Name,
    string Symbol,
    string UnitRole,
    string Description);

/// <summary>
/// Rein beschreibende Formel-Metadaten aus dem Profil. Enthaelt KEINE
/// auswertbare Logik; das Frontend darf den Ausdruck nicht parsen.
/// </summary>
public sealed record ProfileFormulaMetadata(
    string Id,
    string Version,
    string Name,
    string Expression,
    string Description,
    IReadOnlyList<ProfileFormulaParameter> Inputs,
    IReadOnlyList<ProfileFormulaParameter> Intermediates,
    IReadOnlyList<ProfileFormulaParameter> Outputs,
    string Source,
    IReadOnlyList<string> Conditions,
    string Rounding);

/// <summary>
/// Antwort von <c>profiles:describe</c>: rein beschreibende Profil-Metadaten,
/// abgeleitet aus den vorhandenen Profil-/Formelquellen. Keine Berechnung,
/// keine Formelinterpretation. Die UI nutzt die Felder additiv mit statischem
/// Fallback; die Engine bleibt alleinige Quelle der Profil-Metadaten.
/// </summary>
public sealed record DescribeProfileResponse(
    string ProfileId,
    string ProfileName,
    string Version,
    UncertaintyMethodKind MethodKind,
    IReadOnlyList<string> SupportedPrecisionModes,
    IReadOnlyList<string> SupportedBiasModes,
    IReadOnlyList<string> SupportedCorrectionModes,
    IReadOnlyList<ProfileFieldDescriptor> RequiredInputs,
    IReadOnlyList<ProfileFieldDescriptor> OptionalInputs,
    IReadOnlyDictionary<string, string> FieldDescriptions,
    IReadOnlyDictionary<string, string> WarningCodeDescriptions,
    IReadOnlyList<ProfileFormulaMetadata> FormulaMetadata,
    // --- GUM-Welle-1-Vorbereitungsmetadaten (additiv, rein beschreibend) ---
    // Beschreiben, was das Datenmodell/die UI erfassen kann. Sie loesen KEINE
    // GUF-/Monte-Carlo-Berechnung aus; der Rechenkern bleibt TopDown.
    IReadOnlyList<UncertaintyMethodKind> SupportedMethodKinds,
    IReadOnlyList<string> SupportedDistributions,
    bool SupportsMeasurementModel,
    bool SupportsCorrelations,
    bool SupportsMonteCarlo,
    MonteCarloSettings DefaultMonteCarloSettings,
    IReadOnlyDictionary<string, string> DistributionDescriptions,
    IReadOnlyDictionary<string, string> MeasurementModelFieldDescriptions);

public sealed record CalculateRequest(UncertaintyProject Project);

public sealed record CalculateResponse(
    UncertaintyResult Result,
    ProfileHeader Profile,
    IReadOnlyList<DomainWarning> Warnings,
    IReadOnlyList<UncertaintyContribution> Contributions);

public sealed record ExplainRequest(UncertaintyProject Project, IReadOnlyList<string>? FormulaIds = null);

public sealed record ExplainResponse(CalculationExplanationDocument Explanation, ProfileHeader Profile);

public sealed record ValidateRequest(UncertaintyProject Project, string? ReferenceDir = null);

public sealed record ValidateResponse(
    ValidationReport? Report,
    ReferenceValidationReportLite? ReferenceReport,
    IReadOnlyList<ReferenceValidationSuiteDetails> ReferenceSuites);

public sealed record ExportReportRequest(UncertaintyProject Project, string Format, string Path);

public sealed record ExportReportResponse(
    string Path,
    string Format,
    long Bytes,
    ExportMetadata? Metadata = null);

/// <summary>
/// Request fuer <c>uncertainty:evaluate-curve</c> (additiv). Beschreibt das
/// Projekt und den abzufahrenden Bereich. <c>Mode</c> bewusst nicht enthalten:
/// die Kurve liefert pro Stuetzstelle immer absolute und relative Werte, ein
/// Darstellungsmodus ist fachlich aktuell nicht erforderlich.
/// </summary>
public sealed record EvaluateCurveRequest(UncertaintyProject Project, EvaluateCurveRange Range);

/// <summary>Konzentrations-/Messbereich der u(c)-Kurve.</summary>
public sealed record EvaluateCurveRange(double Min, double Max, int Points);

/// <summary>
/// Antwort von <c>uncertainty:evaluate-curve</c>. Reine Top-down-Auswertung; die
/// Engine ist alleinige Quelle der Werte. <c>CrossoverPoint</c> ist additiv und
/// wird nur serialisiert, wenn fachlich eindeutig bestimmbar.
/// </summary>
public sealed record EvaluateCurveResponse(
    string ProfileId,
    string ProfileVersion,
    string Unit,
    IReadOnlyList<CurvePointDto> Points,
    [property: JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingNull)] CurveCrossoverDto? CrossoverPoint,
    CurveFunctionSummaryDto FunctionSummary,
    IReadOnlyList<DomainWarning> Warnings);

public sealed record CurvePointDto(
    double X,
    double CombinedStandardUncertainty,
    double ExpandedUncertainty,
    // Bewusst immer serialisiert (auch null): das Schema fuehrt das Feld als
    // Pflichtfeld (nullableNumber). Der Standardserializer schreibt null mit.
    double? RelativeUncertaintyPercent);

public sealed record CurveCrossoverDto(double X, double AbsoluteValue, double RelativeValue);

public sealed record CurveFunctionSummaryDto(
    string AbsoluteExpression,
    string RelativeExpression,
    bool AbsoluteConstantAcrossRange,
    double? AbsoluteConstant,
    double? RelativeNumeratorPercent);

// --- GUM/GUF (Welle 2): lineare Unsicherheitsfortpflanzung (JCGM 100) ---

/// <summary>
/// Request fuer <c>gum:evaluate</c> (additiv). Das Messmodell wird dem Projekt
/// entnommen (<c>project.measurementModel</c>); ein separater Body ist nicht
/// noetig. Loest ausschliesslich die GUF-Auswertung aus; die Top-down-Berechnung
/// bleibt unberuehrt.
/// </summary>
public sealed record GumEvaluateRequest(UncertaintyProject Project);

/// <summary>Ergebnisgroesse Y der GUF-Auswertung (Schaetzwert am Evaluierungspunkt).</summary>
public sealed record GumMeasurandDto(string Symbol, string Name, string Unit, double Value);

/// <summary>Numerischer Sensitivitaetskoeffizient c_i samt benutztem Evaluierungspunkt x_i (Trace).</summary>
public sealed record GumSensitivityDto(string Symbol, string Name, double SensitivityCoefficient, double EvaluationPoint);

/// <summary>Eine Zeile des Unsicherheitsbudgets (Teil D). Anteile summieren sich zu 100 % (u_c &gt; 0).</summary>
public sealed record GumBudgetEntryDto(
    string Symbol,
    string Name,
    double StandardUncertainty,
    double SensitivityCoefficient,
    double Contribution,
    double VarianceContribution,
    double VarianceSharePercent);

/// <summary>
/// Antwort von <c>gum:evaluate</c>. Erste echte GUF-Berechnung (JCGM 100, lineare
/// Fortpflanzung). <c>MethodKind</c> ist immer <c>GumGuf</c>;
/// <c>EffectiveDegreesOfFreedom</c> ist additiv/optional und wird nur
/// serialisiert, wenn ueber Welch-Satterthwaite bestimmbar. Es findet KEIN
/// Monte-Carlo, KEINE Korrelations- und KEINE Hybrid-Rechnung statt.
/// </summary>
public sealed record GumEvaluateResponse(
    UncertaintyMethodKind MethodKind,
    GumMeasurandDto Measurand,
    double StandardUncertainty,
    double ExpandedUncertainty,
    double CoverageFactor,
    [property: JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingNull)] double? EffectiveDegreesOfFreedom,
    string Equation,
    IReadOnlyList<GumSensitivityDto> SensitivityCoefficients,
    IReadOnlyList<GumBudgetEntryDto> UncertaintyBudget,
    IReadOnlyList<DomainWarning> Warnings);

// --- Monte Carlo (Welle 3): Verteilungspropagation (JCGM 101) ---

/// <summary>
/// Request fuer <c>montecarlo:run</c> (additiv). Das Messmodell inkl.
/// <c>monteCarloSettings</c> wird dem Projekt entnommen; keine weiteren
/// Pflichtparameter. Loest ausschliesslich die Monte-Carlo-Simulation aus;
/// Top-down- und GUF-Berechnung bleiben unberuehrt.
/// </summary>
public sealed record MonteCarloRunRequest(UncertaintyProject Project);

/// <summary>Ein Histogramm-Balken [LowerBound, UpperBound) der Ausgabeverteilung.</summary>
public sealed record MonteCarloHistogramBinDto(double LowerBound, double UpperBound, int Frequency);

/// <summary>95-%-Ueberdeckungsintervall (Quantile 2,5 % / 97,5 %).</summary>
public sealed record MonteCarloCoverageIntervalDto(double Lower, double Upper);

/// <summary>
/// Antwort von <c>montecarlo:run</c> (Welle 3, JCGM 101). <c>MethodKind</c> ist
/// immer <c>GumMonteCarlo</c>. Erweiterte Unsicherheit = halbe Breite des
/// 95-%-Intervalls. Das Histogramm wird vollstaendig serverseitig geliefert
/// (Default 50 Bins); die UI aggregiert nicht. Feste Stichprobenzahl, KEINE
/// adaptive Konvergenz, KEINE Async-Jobs.
/// </summary>
public sealed record MonteCarloRunResponse(
    UncertaintyMethodKind MethodKind,
    GumMeasurandDto Measurand,
    double Mean,
    double StandardUncertainty,
    double ExpandedUncertainty,
    MonteCarloCoverageIntervalDto CoverageInterval95,
    double Quantile2_5,
    double Quantile97_5,
    int SampleCount,
    long Seed,
    string Equation,
    IReadOnlyList<MonteCarloHistogramBinDto> Histogram,
    IReadOnlyList<DomainWarning> Warnings);

public sealed record RenderReportRequest(UncertaintyProject Project, string Format, string? Variant = null);

public sealed record RenderReportResponse(
    string Format,
    string Variant,
    string ContentType,
    string ContentEncoding,
    string Content,
    long Bytes,
    IReadOnlyList<ReportPreviewSection> Sections,
    ExportMetadata? Metadata = null);

public sealed record ProfileHeader(string Id, string DisplayName, string Basis);

public sealed record ExportMetadata(
    IReadOnlyList<UncertaintyContribution> BudgetData,
    ExportMethodMetadata Method,
    ExportValidationSummary? ValidationSummary);

public sealed record ExportMethodMetadata(
    string ProjectName,
    string Laboratory,
    string Analyst,
    string MethodName,
    string Parameter,
    string Matrix,
    string Unit,
    string ProfileId,
    string ProfileDisplayName,
    string ProfileBasis,
    UncertaintyMethodKind MethodKind);

public sealed record ExportValidationSummary(
    string Status,
    int TotalCount,
    int PassedCount,
    int FailedCount,
    int InvalidCount);

public sealed record ReferenceValidationReportLite(string Status, bool Passed, int SuiteCount, int CaseCount);

public sealed record ReferenceValidationSuiteDetails(
    string SuiteId,
    string SuiteName,
    string DataStatus,
    string Status,
    IReadOnlyList<ReferenceValidationCaseDetails> Cases,
    IReadOnlyList<string> SchemaErrors);

public sealed record ReferenceValidationCaseDetails(
    string CaseId,
    string CaseName,
    string Status,
    IReadOnlyList<ReferenceMetricComparisonDetails> MetricComparisons,
    IReadOnlyList<string> ExpectedWarningCodes,
    IReadOnlyList<string> ActualWarningCodes,
    string InvalidReason);

public sealed record ReferenceMetricComparisonDetails(
    string MetricName,
    double Expected,
    double Actual,
    double Tolerance,
    double Difference,
    bool Passed);

// --- Engine-Service-Ergebnisse (DTOs, die ueber die Schnittstelle gehen) ---

public sealed record EngineExceptionInfo(string Code, string Message);

internal static class EngineServiceResponse
{
    public static string Serialize<T>(EngineResponse<T> response) where T : class =>
        JsonSerializer.Serialize(response, EngineSerialization.Options);

    public static EngineResponse<T> FromException<T>(Exception ex, bool debug) where T : class
    {
        var code = ex switch
        {
            // GUM/GUF (Welle 2) + Monte Carlo (Welle 3): die punktierten Codes der
            // Modell-/Ausdrucks-/Simulationsfehler werden unveraendert durchgereicht.
            GumExpressionException g => g.Code,
            GumModelException m => m.Code,
            MonteCarloException mc => mc.Code,
            ProjectNotFoundException => EngineErrorCodes.ProjectNotFound,
            ExportDirectoryNotFoundException => EngineErrorCodes.ExportDirInvalid,
            ArgumentException => EngineErrorCodes.RequestInvalidJson,
            InvalidOperationException => EngineErrorCodes.CalculationFailed,
            FileNotFoundException => EngineErrorCodes.IoError,
            DirectoryNotFoundException => EngineErrorCodes.ReferenceDirInvalid,
            NotSupportedException => EngineErrorCodes.ExportUnknownFormat,
            _ => EngineErrorCodes.EngineInternal
        };
        var details = debug
            ? new Dictionary<string, object?> { ["type"] = ex.GetType().Name, ["stack"] = ex.StackTrace }
            : null;
        return EngineResponse<T>.Fail(new EngineError(code, ex.Message, details));
    }
}
