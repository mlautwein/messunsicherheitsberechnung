using Messunsicherheit.Domain.Formulas;
using Messunsicherheit.Domain.Models;

namespace Messunsicherheit.Domain.Services;

public interface IUncertaintyCalculator
{
    UncertaintyResult Calculate(UncertaintyProject project, CalculationProfile profile);
}

public sealed class UncertaintyCalculator : IUncertaintyCalculator
{
    private readonly IUncertaintyFormulaSet _formulas;

    public UncertaintyCalculator()
        : this(new DefaultUncertaintyFormulaSet())
    {
    }

    public UncertaintyCalculator(IUncertaintyFormulaSet formulas)
    {
        _formulas = formulas;
    }

    public UncertaintyResult Calculate(UncertaintyProject project, CalculationProfile profile)
    {
        ArgumentNullException.ThrowIfNull(project);
        ArgumentNullException.ThrowIfNull(profile);

        var warnings = new List<DomainWarning>();
        var trace = new List<CalculationTraceEntry>();
        var unit = ResolveUnit(project);
        ValidateUnits(project, unit, warnings);

        var precision = CalculatePrecision(project.PrecisionData, profile, unit, warnings, trace);
        var bias = CalculateBias(project.BiasData, profile, unit, warnings, trace);
        var additional = CalculateAdditionalComponents(project.AdditionalComponents, unit, warnings, trace, profile);

        var combined = Run(
            _formulas.CombinedStandardUncertainty,
            new CombinedStandardUncertaintyInput(
                precision.StandardUncertainty,
                bias.StandardUncertainty,
                additional.StandardUncertainties),
            profile,
            "combined-standard-uncertainty",
            unit,
            warnings,
            trace);

        var expanded = Run(
            _formulas.ExpandedUncertainty,
            new ExpandedUncertaintyInput(combined.StandardUncertainty, profile.CoverageFactor),
            profile,
            "expanded-uncertainty",
            unit,
            warnings,
            trace);

        var correctionApplied = project.BiasData.CorrectionMode != BiasCorrectionMode.NoCorrection;
        StandardUncertaintyEstimate? residualCombined = null;
        ExpandedUncertaintyEstimate? residualExpanded = null;
        if (correctionApplied)
        {
            residualCombined = Run(
                _formulas.ResidualStandardUncertainty,
                new ResidualStandardUncertaintyInput(
                    precision.StandardUncertainty,
                    bias.ResidualStandardUncertainty,
                    additional.StandardUncertainties),
                profile,
                "residual-standard-uncertainty",
                unit,
                warnings,
                trace);

            residualExpanded = Run(
                _formulas.ExpandedUncertainty,
                new ExpandedUncertaintyInput(residualCombined.StandardUncertainty, profile.CoverageFactor),
                profile,
                "residual-expanded-uncertainty",
                unit,
                warnings,
                trace);
        }

        var reportedStandard = residualCombined?.StandardUncertainty ?? combined.StandardUncertainty;
        var reportedExpanded = residualExpanded?.ExpandedUncertainty ?? expanded.ExpandedUncertainty;
        var reportedValue = ResolveReportedValue(project.ResultContext, bias, correctionApplied);
        var selectedPresentation = SelectPresentation(project.Method, profile, reportedValue, warnings);

        AddRangeAndLimitWarnings(project, profile, reportedValue, reportedExpanded, warnings);

        var relative = Run(
            _formulas.RelativeUncertainty,
            new RelativeUncertaintyInput(reportedExpanded, reportedValue, selectedPresentation),
            profile,
            "relative-uncertainty",
            unit,
            warnings,
            trace);

        return new UncertaintyResult
        {
            CalculationProfileId = profile.Id,
            MethodKind = UncertaintyMethodKind.TopDown,
            PrecisionStandardUncertainty = Round(precision.StandardUncertainty, profile.Rounding.StandardUncertaintyDigits, profile),
            BiasStandardUncertainty = Round(bias.StandardUncertainty, profile.Rounding.StandardUncertaintyDigits, profile),
            BiasResidualStandardUncertainty = Round(bias.ResidualStandardUncertainty, profile.Rounding.StandardUncertaintyDigits, profile),
            CombinedStandardUncertainty = Round(combined.StandardUncertainty, profile.Rounding.StandardUncertaintyDigits, profile),
            ExpandedUncertainty = Round(expanded.ExpandedUncertainty, profile.Rounding.StandardUncertaintyDigits, profile),
            ResidualCombinedStandardUncertainty = residualCombined is null
                ? null
                : Round(residualCombined.StandardUncertainty, profile.Rounding.StandardUncertaintyDigits, profile),
            ResidualExpandedUncertainty = residualExpanded is null
                ? null
                : Round(residualExpanded.ExpandedUncertainty, profile.Rounding.StandardUncertaintyDigits, profile),
            ReportedStandardUncertainty = Round(reportedStandard, profile.Rounding.StandardUncertaintyDigits, profile),
            ReportedExpandedUncertainty = Round(reportedExpanded, profile.Rounding.StandardUncertaintyDigits, profile),
            AbsoluteUncertainty = Round(reportedExpanded, profile.Rounding.StandardUncertaintyDigits, profile),
            RelativeUncertaintyPercent = relative.RelativePercent is null
                ? null
                : Round(relative.RelativePercent.Value, profile.Rounding.RelativePercentDigits, profile),
            SelectedPresentation = selectedPresentation,
            ReportedValue = Round(reportedValue, project.ResultContext.DecimalPlaces, profile),
            CorrectedResult = correctionApplied
                ? Round(reportedValue, project.ResultContext.DecimalPlaces, profile)
                : null,
            CoverageFactor = profile.CoverageFactor,
            Unit = unit,
            Rounding = CreateRoundingSummary(project, profile),
            Warnings = warnings,
            Trace = trace
        };
    }

    private StandardUncertaintyEstimate CalculatePrecision(
        PrecisionDataSet data,
        CalculationProfile profile,
        string unit,
        List<DomainWarning> warnings,
        List<CalculationTraceEntry> trace)
    {
        var measurementCount = CountPrecisionMeasurements(data);
        if (measurementCount < profile.MinimumPrecisionReplicates)
        {
            warnings.Add(new DomainWarning
            {
                Code = "precision.too-few-values",
                Severity = WarningSeverity.Warning,
                Message = $"Praezisionsdaten enthalten {measurementCount} Werte; Profil fordert mindestens {profile.MinimumPrecisionReplicates}."
            });
        }

        try
        {
            return data.Mode switch
            {
                PrecisionDataMode.Replicates => Run(
                    _formulas.SampleStandardDeviation,
                    new SampleStandardDeviationInput(data.Replicates),
                    profile,
                    "precision-replicates",
                    unit,
                    warnings,
                    trace),
                PrecisionDataMode.PooledGroups => Run(
                    _formulas.PooledStandardDeviation,
                    new PooledStandardDeviationInput(data.Groups),
                    profile,
                    "precision-pooled",
                    unit,
                    warnings,
                    trace),
                PrecisionDataMode.Ranges => Run(
                    _formulas.RangeStandardDeviation,
                    new RangeStandardDeviationInput(data.Ranges),
                    profile,
                    "precision-ranges",
                    unit,
                    warnings,
                    trace),
                _ => throw new InvalidOperationException($"Unsupported precision mode {data.Mode}.")
            };
        }
        catch (Exception ex) when (ex is ArgumentException or InvalidOperationException)
        {
            warnings.Add(new DomainWarning
            {
                Code = "precision.invalid-data",
                Severity = WarningSeverity.Error,
                Message = ex.Message
            });

            return new StandardUncertaintyEstimate
            {
                StandardUncertainty = 0.0,
                Unit = unit
            };
        }
    }

    private BiasEstimate CalculateBias(
        BiasDataSet data,
        CalculationProfile profile,
        string unit,
        List<DomainWarning> warnings,
        List<CalculationTraceEntry> trace)
    {
        if (data.Mode == BiasDataMode.None || data.References.Count == 0)
        {
            warnings.Add(new DomainWarning
            {
                Code = "bias.no-data",
                Severity = WarningSeverity.Warning,
                Message = "Keine Bias-/Richtigkeitsdaten vorhanden; Bias-Komponente wird mit 0 angesetzt."
            });
            return new BiasEstimate
            {
                StandardUncertainty = 0.0,
                ResidualStandardUncertainty = 0.0,
                ObservedBias = 0.0,
                Unit = unit
            };
        }

        var totalReferenceMeasurements = data.References.Sum(reference => reference.ObservedValues.Count);
        if (totalReferenceMeasurements < profile.MinimumBiasReplicates)
        {
            warnings.Add(new DomainWarning
            {
                Code = "bias.too-few-values",
                Severity = WarningSeverity.Warning,
                Message = $"Biasdaten enthalten {totalReferenceMeasurements} Werte; Profil fordert mindestens {profile.MinimumBiasReplicates}."
            });
        }

        try
        {
            return data.References.Count == 1
                ? Run(
                    _formulas.SingleReferenceBias,
                    new SingleReferenceBiasInput(data.References[0]),
                    profile,
                    "bias-single-reference",
                    unit,
                    warnings,
                    trace)
                : Run(
                    _formulas.MultipleReferenceBias,
                    new MultipleReferenceBiasInput(data.References),
                    profile,
                    "bias-multiple-references",
                    unit,
                    warnings,
                    trace);
        }
        catch (Exception ex) when (ex is ArgumentException or InvalidOperationException)
        {
            warnings.Add(new DomainWarning
            {
                Code = "bias.invalid-data",
                Severity = WarningSeverity.Error,
                Message = ex.Message
            });

            return new BiasEstimate
            {
                StandardUncertainty = 0.0,
                ResidualStandardUncertainty = 0.0,
                ObservedBias = 0.0,
                Unit = unit
            };
        }
    }

    private static TOutput Run<TInput, TOutput>(
        IFormula<TInput, TOutput> formula,
        TInput input,
        CalculationProfile profile,
        string stepId,
        string unit,
        List<DomainWarning> warnings,
        List<CalculationTraceEntry> trace)
    {
        var result = formula.Calculate(input, new FormulaCalculationContext
        {
            Profile = profile,
            StepId = stepId,
            Unit = unit
        });
        warnings.AddRange(result.Warnings);
        trace.Add(result.AuditTrail);
        return result.Output;
    }

    private static int CountPrecisionMeasurements(PrecisionDataSet data)
    {
        return data.Mode switch
        {
            PrecisionDataMode.Replicates => data.Replicates.Count,
            PrecisionDataMode.PooledGroups => data.Groups.Sum(group => group.Values.Count),
            PrecisionDataMode.Ranges => data.Ranges.Sum(range => range.ReplicateCount),
            _ => 0
        };
    }

    private static AdditionalComponentsEstimate CalculateAdditionalComponents(
        IReadOnlyList<AdditionalUncertaintyComponent> components,
        string unit,
        List<DomainWarning> warnings,
        List<CalculationTraceEntry> trace,
        CalculationProfile profile)
    {
        foreach (var component in components.Where(component => component.StandardUncertainty < 0))
        {
            warnings.Add(new DomainWarning
            {
                Code = "additional.negative-uncertainty",
                Severity = WarningSeverity.Error,
                Message = $"Zusatzkomponente '{component.Name}' ist negativ."
            });
        }

        var validComponents = components.Where(component => component.StandardUncertainty >= 0).ToList();
        if (validComponents.Count > 0)
        {
            var context = new FormulaCalculationContext
            {
                Profile = profile,
                StepId = "additional-components",
                Unit = unit
            };

            trace.Add(FormulaTrace.Create(
                context,
                "combination.additional-components",
                validComponents.ToDictionary(
                    component => component.Name,
                    component => context.Format(component.StandardUncertainty, component.Unit)),
                new Dictionary<string, string>(),
                string.Join("; ", validComponents.Select(component => context.Format(component.StandardUncertainty, component.Unit))),
                unit));
        }

        foreach (var component in validComponents.Where(component => !string.IsNullOrWhiteSpace(component.Unit) && component.Unit != unit))
        {
            warnings.Add(new DomainWarning
            {
                Code = "additional.unit-mismatch",
                Severity = WarningSeverity.Warning,
                Message = $"Zusatzkomponente '{component.Name}' nutzt Einheit '{component.Unit}', Ergebnis nutzt '{unit}'."
            });
        }

        return new AdditionalComponentsEstimate
        {
            StandardUncertainties = validComponents.Select(component => component.StandardUncertainty).ToList(),
            Unit = unit
        };
    }

    private static double ResolveReportedValue(ResultContext context, BiasEstimate bias, bool correctionApplied)
    {
        if (context.CorrectedValue is not null)
        {
            return context.CorrectedValue.Value;
        }

        return correctionApplied
            ? context.MeasuredValue - bias.ObservedBias
            : context.MeasuredValue;
    }

    private static UncertaintyPresentation SelectPresentation(
        MeasurementMethod method,
        CalculationProfile profile,
        double reportedValue,
        List<DomainWarning> warnings)
    {
        if (method.UncertaintyMode == UncertaintyMode.Absolute)
        {
            return UncertaintyPresentation.Absolute;
        }

        if (method.UncertaintyMode == UncertaintyMode.Relative)
        {
            return UncertaintyPresentation.Relative;
        }

        var range = method.ConcentrationRanges.FirstOrDefault(item => item.Contains(reportedValue));
        if (range is null)
        {
            warnings.Add(new DomainWarning
            {
                Code = "range.no-concentration-range",
                Severity = WarningSeverity.Warning,
                Message = "Ergebnis liegt in keinem konfigurierten Konzentrationsbereich; Profil-Default wird verwendet."
            });
            return profile.DefaultPresentation;
        }

        if (range.SwitchConcentration is not null)
        {
            return reportedValue < range.SwitchConcentration
                ? UncertaintyPresentation.Absolute
                : UncertaintyPresentation.Relative;
        }

        return range.UncertaintyPresentation;
    }

    private static void AddRangeAndLimitWarnings(
        UncertaintyProject project,
        CalculationProfile profile,
        double reportedValue,
        double expandedUncertainty,
        List<DomainWarning> warnings)
    {
        var calibrationRange = project.Method.CalibrationRange;
        if (calibrationRange is not null && !calibrationRange.Contains(reportedValue))
        {
            warnings.Add(new DomainWarning
            {
                Code = "range.outside-calibration",
                Severity = WarningSeverity.Error,
                Message = "Ergebnis liegt ausserhalb des Kennlinien-/Funktionsbereichs."
            });
        }

        foreach (var range in project.Method.ConcentrationRanges.Where(range => range.Contains(reportedValue)))
        {
            var edgeDistance = Math.Min(reportedValue - range.Lower, range.Upper - reportedValue);
            if (range.Width > 0 && edgeDistance <= range.Width * profile.RangeWarningFraction)
            {
                warnings.Add(new DomainWarning
                {
                    Code = "range.near-edge",
                    Severity = WarningSeverity.Info,
                    Message = $"Ergebnis liegt nahe am Rand des Konzentrationsbereichs '{range.Name}'."
                });
            }
        }

        if (project.ResultContext.ReportingLimit is null)
        {
            return;
        }

        var limit = project.ResultContext.ReportingLimit.Value;
        var lower = reportedValue - expandedUncertainty;
        var upper = reportedValue + expandedUncertainty;
        if (limit >= lower && limit <= upper)
        {
            warnings.Add(new DomainWarning
            {
                Code = "limit.inside-uncertainty-interval",
                Severity = WarningSeverity.Warning,
                Message = "Grenzwert liegt innerhalb des erweiterten Unsicherheitsintervalls."
            });
        }
    }

    private static string ResolveUnit(UncertaintyProject project)
    {
        if (!string.IsNullOrWhiteSpace(project.ResultContext.Unit))
        {
            return project.ResultContext.Unit;
        }

        if (!string.IsNullOrWhiteSpace(project.Method.Unit))
        {
            return project.Method.Unit;
        }

        return project.PrecisionData.Unit;
    }

    private static void ValidateUnits(UncertaintyProject project, string resultUnit, List<DomainWarning> warnings)
    {
        AddUnitWarning("precision.unit-mismatch", "Praezisionsdaten", project.PrecisionData.Unit, resultUnit, warnings);
        AddUnitWarning("bias.unit-mismatch", "Biasdaten", project.BiasData.Unit, resultUnit, warnings);

        foreach (var reference in project.BiasData.References)
        {
            AddUnitWarning(
                "bias.reference-unit-mismatch",
                $"Referenz '{reference.Name}'",
                reference.Unit,
                resultUnit,
                warnings);
        }
    }

    private static void AddUnitWarning(
        string code,
        string label,
        string candidateUnit,
        string resultUnit,
        List<DomainWarning> warnings)
    {
        if (string.IsNullOrWhiteSpace(candidateUnit)
            || string.IsNullOrWhiteSpace(resultUnit)
            || candidateUnit == resultUnit)
        {
            return;
        }

        warnings.Add(new DomainWarning
        {
            Code = code,
            Severity = WarningSeverity.Warning,
            Message = $"{label} nutzen Einheit '{candidateUnit}', Ergebnis nutzt '{resultUnit}'. Es erfolgt keine automatische Umrechnung."
        });
    }

    private static double Round(double value, int digits, CalculationProfile profile)
    {
        return Math.Round(value, digits, profile.Rounding.MidpointRounding);
    }

    private static string CreateRoundingSummary(UncertaintyProject project, CalculationProfile profile)
    {
        return $"standardUncertaintyDigits={profile.Rounding.StandardUncertaintyDigits}; "
            + $"relativePercentDigits={profile.Rounding.RelativePercentDigits}; "
            + $"resultDecimalPlaces={project.ResultContext.DecimalPlaces}; "
            + $"midpoint={profile.Rounding.MidpointRounding}";
    }
}
