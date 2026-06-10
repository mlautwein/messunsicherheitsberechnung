using System.Collections.ObjectModel;
using System.Globalization;
using Messunsicherheit.Application.Reports;
using Messunsicherheit.Application.UseCases;
using Messunsicherheit.Application.Validation;
using Messunsicherheit.Desktop.Services;
using Messunsicherheit.Domain.Formulas;
using Messunsicherheit.Domain.Models;
using Messunsicherheit.Domain.Services;
using Messunsicherheit.Infrastructure.FormulaLibrary;
using Messunsicherheit.Infrastructure.Persistence;
using Messunsicherheit.Infrastructure.Reports;
using Messunsicherheit.Infrastructure.Validation;

namespace Messunsicherheit.Desktop.ViewModels;

public sealed class ProjectWorkspaceViewModel : ViewModelBase
{
    private readonly DesktopStorageService _storage;
    private readonly JsonProjectRepository _projectRepository = new();
    private readonly AuditReportBuilder _reportBuilder = new();

    private FileCalculationProfileRepository _profiles;
    private CalculateUncertaintyUseCase _calculate;
    private AuditReport? _currentReport;
    private CalculationProfile? _currentProfile;
    private ValidationTestSuite? _currentValidationSuite;
    private ValidationReport? _currentValidationReport;
    private string? _currentProjectPath;

    private string _status = "Bereit.";
    private string _exportStatus = "";
    private string _validationTestCasePath = "";
    private string _validationSourceLabel = "Keine Testfall-Datei importiert.";

    public ProjectWorkspaceViewModel(DesktopStorageService storage)
    {
        _storage = storage;
        _profiles = new FileCalculationProfileRepository(_storage.FormulaDirectory);
        _calculate = new CalculateUncertaintyUseCase(_profiles, new UncertaintyCalculator());
        LoadDummyData();
    }

    public ObservableCollection<ProjectListItemViewModel> Projects { get; } = [];
    public ObservableCollection<string> WarningRows { get; } = [];
    public ObservableCollection<TraceRow> TraceRows { get; } = [];
    public ObservableCollection<ValidationCaseRow> ValidationRows { get; } = [];

    public string ProfileLabel => $"Profil: {_storage.Settings.FormulaProfileId}";
    public string StorageLocationLabel => _storage.Settings.Location == LocalStorageLocation.AppData
        ? $"AppData: {_storage.DataDirectory}"
        : $"Neben EXE: {_storage.DataDirectory}";

    public string ProjectName { get; set; } = "";
    public string Laboratory { get; set; } = "";
    public string Analyst { get; set; } = "";
    public string MethodName { get; set; } = "";
    public string Parameter { get; set; } = "";
    public string Matrix { get; set; } = "";
    public string Unit { get; set; } = "mg/L";
    public string RangeLower { get; set; } = "0";
    public string RangeUpper { get; set; } = "100";
    public string ReportingLimit { get; set; } = "";
    public string MeasuredValue { get; set; } = "10.15";
    public bool ApplyBiasCorrection { get; set; }
    public string PrecisionValues { get; set; } = "";
    public string ReferenceObservedValues { get; set; } = "";
    public string ReferenceValue { get; set; } = "";
    public string ReferenceStandardUncertainty { get; set; } = "";
    public string AdditionalComponentsText { get; set; } = "";

    public string ReportedValueLabel { get; private set; } = "-";
    public string CombinedUncertaintyLabel { get; private set; } = "-";
    public string ExpandedUncertaintyLabel { get; private set; } = "-";
    public string PrecisionUncertaintyLabel { get; private set; } = "-";
    public string BiasUncertaintyLabel { get; private set; } = "-";
    public string RelativeUncertaintyLabel { get; private set; } = "-";

    public string Status
    {
        get => _status;
        private set => SetProperty(ref _status, value);
    }

    public string ExportStatus
    {
        get => _exportStatus;
        private set => SetProperty(ref _exportStatus, value);
    }

    public string ValidationTestCasePath
    {
        get => _validationTestCasePath;
        set => SetProperty(ref _validationTestCasePath, value);
    }

    public string ValidationSourceLabel
    {
        get => _validationSourceLabel;
        private set => SetProperty(ref _validationSourceLabel, value);
    }

    public async Task InitializeAsync()
    {
        await _storage.LoadAsync();
        RecreateProfileRepository();
        RefreshProjectList();
        SetDefaultValidationPath();
        WarningRows.Clear();
        WarningRows.Add("Noch keine Berechnung ausgefuehrt.");
        OnPropertyChanged(nameof(ProfileLabel));
        OnPropertyChanged(nameof(StorageLocationLabel));
    }

    public void LoadDummyData()
    {
        ProjectName = "Dummy-Projekt Nitrat";
        Laboratory = "Beispiellabor";
        Analyst = "AQS";
        MethodName = "Dummy-Analysenverfahren";
        Parameter = "Nitrat";
        Matrix = "Wasser";
        Unit = "mg/L";
        RangeLower = "0";
        RangeUpper = "100";
        ReportingLimit = "10.5";
        MeasuredValue = "10.15";
        ApplyBiasCorrection = false;
        PrecisionValues = "10.0; 10.2; 9.8; 10.0";
        ReferenceObservedValues = "10.2; 10.1; 10.3";
        ReferenceValue = "10.0";
        ReferenceStandardUncertainty = "0.05";
        AdditionalComponentsText = "Probenvorbereitung=0.03";
        NotifyInputProperties();
        Status = "Dummy-Daten geladen.";
    }

    public void StartNewProject()
    {
        _currentProjectPath = null;
        LoadDummyData();
        ProjectName = "Neues Projekt";
        Laboratory = "";
        Analyst = "";
        NotifyInputProperties();
        Status = "Neues Projekt vorbereitet.";
    }

    public async Task SaveCurrentProjectAsync()
    {
        _storage.EnsureDirectories();
        var fileName = $"{SanitizeFileName(ProjectName)}.json";
        _currentProjectPath ??= Path.Combine(_storage.ProjectsDirectory, fileName);
        await _projectRepository.SaveAsync(_currentProjectPath, CreateProjectFromInput());
        RefreshProjectList();
        Status = "Projekt gespeichert.";
    }

    public async Task OpenProjectAsync(ProjectListItemViewModel? item)
    {
        if (item is null || string.IsNullOrWhiteSpace(item.Path))
        {
            Status = "Kein Projekt ausgewaehlt.";
            return;
        }

        var project = await _projectRepository.LoadAsync(item.Path);
        _currentProjectPath = item.Path;
        ApplyProject(project);
        Status = $"Projekt geladen: {project.Name}";
    }

    public async Task CalculateAsync()
    {
        try
        {
            Status = "Berechnung laeuft...";
            var project = CreateProjectFromInput();
            _currentProfile = await _profiles.LoadAsync(project.CalculationProfileId);
            var result = await _calculate.ExecuteAsync(project);
            _currentReport = _reportBuilder.Build(project, _currentProfile, result);

            UpdateResult(result);
            Status = "Berechnung abgeschlossen.";
        }
        catch (Exception ex)
        {
            Status = $"Fehler: {ex.Message}";
        }
    }

    public async Task ExportPdfAsync()
    {
        await EnsureReportAsync();
        var path = CreateReportPath(".pdf");
        await new PdfAuditReportExporter().ExportAsync(path, _currentReport!);
        ExportStatus = $"PDF exportiert: {path}";
    }

    public async Task ExportCsvAsync()
    {
        await EnsureReportAsync();
        var path = CreateReportPath(".csv");
        await new CsvAuditReportExporter().ExportAsync(path, _currentReport!);
        ExportStatus = $"CSV exportiert: {path}";
    }

    public async Task ExportJsonAsync()
    {
        await EnsureReportAsync();
        var path = CreateReportPath(".json");
        await new JsonAuditReportExporter().ExportAsync(path, _currentReport!);
        ExportStatus = $"JSON exportiert: {path}";
    }

    public async Task RunDummyValidationAsync()
    {
        ValidationRows.Clear();
        try
        {
            var project = CreateProjectFromInput();
            var runner = new ValidationRunner(_calculate);
            var results = await runner.RunAsync([
                new ValidationCase
                {
                    Id = "ui-dummy-001",
                    Name = "Dummy-Testfall",
                    Source = "Interner UI-Dummy",
                    Project = project,
                    ExpectedMetrics =
                    [
                        new ExpectedMetric
                        {
                            Name = "reportedExpandedUncertainty",
                            Expected = 0.5385,
                            Tolerance = 0.0002,
                            Unit = project.ResultContext.Unit
                        }
                    ]
                }
            ]);

            foreach (var result in results)
            {
                var details = string.Join("; ", result.Metrics.Select(metric =>
                    $"{metric.Name}: Ist {Format(metric.Actual)}, Soll {Format(metric.Expected)}, Tol {Format(metric.Tolerance)}"));
                ValidationRows.Add(new ValidationCaseRow(result.CaseName, result.Passed ? "Bestanden" : "Nicht bestanden", details));
            }

            Status = "Validierung abgeschlossen.";
        }
        catch (Exception ex)
        {
            ValidationRows.Add(new ValidationCaseRow("Dummy-Testfall", "Fehler", ex.Message));
            Status = $"Validierung fehlgeschlagen: {ex.Message}";
        }
    }

    public async Task ImportValidationSuiteAsync()
    {
        try
        {
            if (string.IsNullOrWhiteSpace(ValidationTestCasePath))
            {
                SetDefaultValidationPath();
            }

            var schemaPath = ResolveSchemaPath();
            if (File.Exists(schemaPath))
            {
                var suiteJson = await File.ReadAllTextAsync(ValidationTestCasePath);
                var schemaJson = await File.ReadAllTextAsync(schemaPath);
                var schemaErrors = ValidationSchemaValidator.Validate(suiteJson, schemaJson);
                if (schemaErrors.Count > 0)
                {
                    // Ungueltige Suite wird nicht importiert und damit nicht gerechnet.
                    _currentValidationSuite = null;
                    _currentValidationReport = null;
                    ValidationRows.Clear();
                    ValidationSourceLabel = "Ungueltige Testfall-Datei (Schemafehler).";
                    foreach (var schemaError in schemaErrors)
                    {
                        ValidationRows.Add(new ValidationCaseRow("Schemafehler", "Ungueltig", schemaError));
                    }

                    Status = "Import abgelehnt: Schemafehler.";
                    return;
                }
            }

            var repository = new JsonValidationCaseRepository();
            _currentValidationSuite = await repository.LoadSuiteAsync(ValidationTestCasePath);
            ValidationSourceLabel = $"{_currentValidationSuite.Name} ({_currentValidationSuite.Cases.Count} Testfall/Testfaelle)";
            ValidationRows.Clear();
            foreach (var validationCase in _currentValidationSuite.Cases)
            {
                ValidationRows.Add(new ValidationCaseRow(validationCase.Name, "Importiert", validationCase.SourceReference));
            }

            Status = "Validierungs-Testfall-Datei importiert.";
        }
        catch (Exception ex)
        {
            ValidationRows.Clear();
            ValidationRows.Add(new ValidationCaseRow("Import", "Fehler", ex.Message));
            Status = $"Import fehlgeschlagen: {ex.Message}";
        }
    }

    public async Task RunImportedValidationSuiteAsync()
    {
        try
        {
            if (_currentValidationSuite is null)
            {
                await ImportValidationSuiteAsync();
            }

            if (_currentValidationSuite is null)
            {
                return;
            }

            var runner = new ValidationRunner(_calculate);
            _currentValidationReport = await runner.RunSuiteAsync(_currentValidationSuite);
            PopulateValidationRows(_currentValidationReport);
            Status = _currentValidationReport.Passed
                ? "Validierung bestanden."
                : "Validierung mit Abweichungen abgeschlossen.";
        }
        catch (Exception ex)
        {
            ValidationRows.Clear();
            ValidationRows.Add(new ValidationCaseRow("Validierung", "Fehler", ex.Message));
            Status = $"Validierung fehlgeschlagen: {ex.Message}";
        }
    }

    public async Task ExportValidationReportAsync()
    {
        try
        {
            if (_currentValidationReport is null)
            {
                await RunImportedValidationSuiteAsync();
            }

            if (_currentValidationReport is null)
            {
                return;
            }

            _storage.EnsureDirectories();
            var stamp = DateTime.Now.ToString("yyyyMMdd-HHmmss", CultureInfo.InvariantCulture);
            var basename = $"validierungsbericht-{SanitizeFileName(_currentValidationReport.SuiteId)}-{stamp}";
            var exporter = new JsonValidationReportExporter();
            var jsonPath = Path.Combine(_storage.ValidationDirectory, $"{basename}.json");
            var markdownPath = Path.Combine(_storage.ValidationDirectory, $"{basename}.md");
            await exporter.ExportJsonAsync(jsonPath, _currentValidationReport);
            await exporter.ExportMarkdownAsync(markdownPath, _currentValidationReport);
            ExportStatus = $"Validierungsbericht exportiert: {jsonPath}";
            Status = "Validierungsbericht erzeugt.";
        }
        catch (Exception ex)
        {
            Status = $"Validierungsbericht fehlgeschlagen: {ex.Message}";
        }
    }

    public async Task ApplyStorageSettingsAsync(LocalStorageLocation location, string formulaDirectory)
    {
        await _storage.SaveAsync(_storage.Settings with
        {
            Location = location,
            FormulaDirectory = formulaDirectory
        });
        RecreateProfileRepository();
        RefreshProjectList();
        OnPropertyChanged(nameof(ProfileLabel));
        OnPropertyChanged(nameof(StorageLocationLabel));
        Status = "Einstellungen gespeichert.";
    }

    public void RefreshProjectList()
    {
        _storage.EnsureDirectories();
        Projects.Clear();
        foreach (var path in Directory.EnumerateFiles(_storage.ProjectsDirectory, "*.json").OrderByDescending(File.GetLastWriteTimeUtc))
        {
            Projects.Add(new ProjectListItemViewModel
            {
                Name = Path.GetFileNameWithoutExtension(path),
                Path = path,
                ModifiedAt = File.GetLastWriteTime(path).ToString("g", CultureInfo.CurrentCulture)
            });
        }
    }

    public string CreateProjectJsonPreview()
    {
        return $"Projekt: {ProjectName}\nMethode: {MethodName}\nParameter/Matrix: {Parameter} / {Matrix}\nEinheit: {Unit}";
    }

    private void RecreateProfileRepository()
    {
        _profiles = new FileCalculationProfileRepository(_storage.FormulaDirectory);
        _calculate = new CalculateUncertaintyUseCase(_profiles, new UncertaintyCalculator());
    }

    private void SetDefaultValidationPath()
    {
        var outputSamplePath = Path.Combine(AppContext.BaseDirectory, "samples", "validation", "dummy-validation-suite.json");
        if (File.Exists(outputSamplePath))
        {
            ValidationTestCasePath = outputSamplePath;
            return;
        }

        var repoSamplePath = Path.GetFullPath(Path.Combine(AppContext.BaseDirectory, "../../../../../samples/validation/dummy-validation-suite.json"));
        ValidationTestCasePath = repoSamplePath;
    }

    private static string ResolveSchemaPath()
    {
        var nextToExe = Path.Combine(AppContext.BaseDirectory, "schemas", "validation-testcase.schema.json");
        if (File.Exists(nextToExe))
        {
            return nextToExe;
        }

        return Path.GetFullPath(Path.Combine(AppContext.BaseDirectory, "../../../../../schemas/validation-testcase.schema.json"));
    }

    private void PopulateValidationRows(ValidationReport report)
    {
        ValidationRows.Clear();
        foreach (var result in report.Results)
        {
            var status = result.Status switch
            {
                ValidationStatus.Passed => "Bestanden",
                ValidationStatus.Failed => "Nicht bestanden",
                ValidationStatus.Invalid => "Ungueltig",
                _ => result.Status.ToString()
            };

            if (result.Status == ValidationStatus.Invalid)
            {
                ValidationRows.Add(new ValidationCaseRow(result.CaseName, status, result.InvalidReason));
                continue;
            }

            var finalSummary = string.Join("; ", result.FinalResults.Concat(result.Metrics).Select(metric =>
                $"{metric.Name}: Ist {metric.ActualText}, Soll {Format(metric.Expected)}, Tol {Format(metric.Tolerance)}"));
            var intermediateSummary = string.Join("; ", result.IntermediateResults.Select(metric =>
                $"{metric.Name}: Ist {metric.ActualText}, Soll {Format(metric.Expected)}, Tol {Format(metric.Tolerance)}"));
            var missingWarnings = result.MissingWarningCodes.Count == 0
                ? ""
                : $" Fehlende Warnungen: {string.Join(", ", result.MissingWarningCodes)}";

            ValidationRows.Add(new ValidationCaseRow(
                result.CaseName,
                status,
                $"{finalSummary} | Zwischenergebnisse: {intermediateSummary}{missingWarnings}"));
        }
    }

    private async Task EnsureReportAsync()
    {
        if (_currentReport is null)
        {
            await CalculateAsync();
        }
    }

    private UncertaintyProject CreateProjectFromInput()
    {
        var unit = Unit.Trim();
        var lower = ParseDouble(RangeLower);
        var upper = ParseDouble(RangeUpper);

        return new UncertaintyProject
        {
            Name = ProjectName,
            Laboratory = Laboratory,
            Analyst = Analyst,
            CalculationProfileId = _storage.Settings.FormulaProfileId,
            Method = new MeasurementMethod
            {
                MethodName = MethodName,
                Parameter = Parameter,
                Matrix = Matrix,
                Unit = unit,
                CalibrationRange = new NumericRange { Lower = lower, Upper = upper, Unit = unit },
                ConcentrationRanges =
                [
                    new ConcentrationRange
                    {
                        Name = "Arbeitsbereich",
                        Lower = lower,
                        Upper = upper,
                        Unit = unit,
                        UncertaintyPresentation = UncertaintyPresentation.Relative
                    }
                ],
                UncertaintyMode = UncertaintyMode.Auto
            },
            PrecisionData = new PrecisionDataSet
            {
                Mode = PrecisionDataMode.Replicates,
                Replicates = ParseDoubles(PrecisionValues),
                Unit = unit
            },
            BiasData = new BiasDataSet
            {
                Mode = BiasDataMode.SingleReference,
                CorrectionMode = ApplyBiasCorrection
                    ? BiasCorrectionMode.CorrectedResult
                    : BiasCorrectionMode.NoCorrection,
                References =
                [
                    new ReferenceMeasurement
                    {
                        Name = "Referenz",
                        ObservedValues = ParseDoubles(ReferenceObservedValues),
                        ReferenceValue = ParseDouble(ReferenceValue),
                        ReferenceStandardUncertainty = ParseDouble(ReferenceStandardUncertainty),
                        Unit = unit
                    }
                ],
                Unit = unit
            },
            AdditionalComponents = ParseAdditionalComponents(AdditionalComponentsText, unit),
            ResultContext = new ResultContext
            {
                MeasuredValue = ParseDouble(MeasuredValue),
                Unit = unit,
                ReportingLimit = string.IsNullOrWhiteSpace(ReportingLimit) ? null : ParseDouble(ReportingLimit),
                DecimalPlaces = 4
            }
        };
    }

    private void UpdateResult(UncertaintyResult result)
    {
        ReportedValueLabel = $"{Format(result.ReportedValue)} {result.Unit}";
        CombinedUncertaintyLabel = $"{Format(result.ReportedStandardUncertainty)} {result.Unit}";
        ExpandedUncertaintyLabel = $"{Format(result.ReportedExpandedUncertainty)} {result.Unit}";
        PrecisionUncertaintyLabel = $"{Format(result.PrecisionStandardUncertainty)} {result.Unit}";
        BiasUncertaintyLabel = $"{Format(result.BiasStandardUncertainty)} {result.Unit}";
        RelativeUncertaintyLabel = result.RelativeUncertaintyPercent is null
            ? "n/a"
            : $"{Format(result.RelativeUncertaintyPercent.Value)} %";

        OnPropertyChanged(nameof(ReportedValueLabel));
        OnPropertyChanged(nameof(CombinedUncertaintyLabel));
        OnPropertyChanged(nameof(ExpandedUncertaintyLabel));
        OnPropertyChanged(nameof(PrecisionUncertaintyLabel));
        OnPropertyChanged(nameof(BiasUncertaintyLabel));
        OnPropertyChanged(nameof(RelativeUncertaintyLabel));

        WarningRows.Clear();
        if (result.Warnings.Count == 0)
        {
            WarningRows.Add("Keine Warnungen.");
        }
        else
        {
            foreach (var warning in result.Warnings)
            {
                WarningRows.Add($"{warning.Severity}: {warning.Code} - {warning.Message}");
            }
        }

        TraceRows.Clear();
        foreach (var step in result.Trace)
        {
            TraceRows.Add(new TraceRow(
                $"{step.StepId} - {step.FormulaName}",
                step.SourceReference,
                $"Ausgabe: {step.Output}",
                step.IntermediateResults.Count == 0
                    ? ""
                    : string.Join(", ", step.IntermediateResults.Select(pair => $"{pair.Key}={pair.Value}"))));
        }
    }

    private void ApplyProject(UncertaintyProject project)
    {
        ProjectName = project.Name;
        Laboratory = project.Laboratory;
        Analyst = project.Analyst;
        MethodName = project.Method.MethodName;
        Parameter = project.Method.Parameter;
        Matrix = project.Method.Matrix;
        Unit = project.Method.Unit;
        RangeLower = project.Method.CalibrationRange?.Lower.ToString(CultureInfo.InvariantCulture) ?? "0";
        RangeUpper = project.Method.CalibrationRange?.Upper.ToString(CultureInfo.InvariantCulture) ?? "100";
        ReportingLimit = project.ResultContext.ReportingLimit?.ToString(CultureInfo.InvariantCulture) ?? "";
        MeasuredValue = project.ResultContext.MeasuredValue.ToString(CultureInfo.InvariantCulture);
        ApplyBiasCorrection = project.BiasData.CorrectionMode != BiasCorrectionMode.NoCorrection;
        PrecisionValues = string.Join("; ", project.PrecisionData.Replicates.Select(value => value.ToString(CultureInfo.InvariantCulture)));

        var firstReference = project.BiasData.References.FirstOrDefault();
        if (firstReference is not null)
        {
            ReferenceObservedValues = string.Join("; ", firstReference.ObservedValues.Select(value => value.ToString(CultureInfo.InvariantCulture)));
            ReferenceValue = firstReference.ReferenceValue.ToString(CultureInfo.InvariantCulture);
            ReferenceStandardUncertainty = firstReference.ReferenceStandardUncertainty.ToString(CultureInfo.InvariantCulture);
        }

        AdditionalComponentsText = string.Join("; ", project.AdditionalComponents.Select(component =>
            $"{component.Name}={component.StandardUncertainty.ToString(CultureInfo.InvariantCulture)}"));

        NotifyInputProperties();
    }

    private string CreateReportPath(string extension)
    {
        _storage.EnsureDirectories();
        var stamp = DateTime.Now.ToString("yyyyMMdd-HHmmss", CultureInfo.InvariantCulture);
        var name = $"{SanitizeFileName(ProjectName)}-{stamp}{extension}";
        return Path.Combine(_storage.ReportsDirectory, name);
    }

    private void NotifyInputProperties()
    {
        OnPropertyChanged(nameof(ProjectName));
        OnPropertyChanged(nameof(Laboratory));
        OnPropertyChanged(nameof(Analyst));
        OnPropertyChanged(nameof(MethodName));
        OnPropertyChanged(nameof(Parameter));
        OnPropertyChanged(nameof(Matrix));
        OnPropertyChanged(nameof(Unit));
        OnPropertyChanged(nameof(RangeLower));
        OnPropertyChanged(nameof(RangeUpper));
        OnPropertyChanged(nameof(ReportingLimit));
        OnPropertyChanged(nameof(MeasuredValue));
        OnPropertyChanged(nameof(ApplyBiasCorrection));
        OnPropertyChanged(nameof(PrecisionValues));
        OnPropertyChanged(nameof(ReferenceObservedValues));
        OnPropertyChanged(nameof(ReferenceValue));
        OnPropertyChanged(nameof(ReferenceStandardUncertainty));
        OnPropertyChanged(nameof(AdditionalComponentsText));
    }

    private static IReadOnlyList<double> ParseDoubles(string input)
    {
        return input
            .Split([';', '\n', '\r', '\t', ' '], StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries)
            .Select(ParseDouble)
            .ToList();
    }

    private static IReadOnlyList<AdditionalUncertaintyComponent> ParseAdditionalComponents(string input, string unit)
    {
        if (string.IsNullOrWhiteSpace(input))
        {
            return [];
        }

        return input
            .Split([';', '\n', '\r'], StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries)
            .Select((entry, index) =>
            {
                var parts = entry.Split('=', 2, StringSplitOptions.TrimEntries);
                var name = parts.Length == 2 && !string.IsNullOrWhiteSpace(parts[0])
                    ? parts[0]
                    : $"Zusatzkomponente {index + 1}";
                var valueText = parts.Length == 2 ? parts[1] : parts[0];
                return new AdditionalUncertaintyComponent
                {
                    Name = name,
                    StandardUncertainty = ParseDouble(valueText),
                    Unit = unit,
                    Source = "UI-Eingabe"
                };
            })
            .ToList();
    }

    private static double ParseDouble(string input)
    {
        var normalized = input.Trim().Replace(',', '.');
        return double.Parse(normalized, CultureInfo.InvariantCulture);
    }

    private static string Format(double value)
    {
        return value.ToString("G8", CultureInfo.InvariantCulture);
    }

    private static string SanitizeFileName(string value)
    {
        var invalid = Path.GetInvalidFileNameChars().ToHashSet();
        var chars = value
            .Where(character => !invalid.Contains(character))
            .ToArray();
        var sanitized = new string(chars).Trim();
        return string.IsNullOrWhiteSpace(sanitized) ? "projekt" : sanitized;
    }
}
