using Messunsicherheit.Domain.Gum;
using Messunsicherheit.Domain.Models;

namespace Messunsicherheit.Application.Gum;

/// <summary>
/// Monte-Carlo-Auswertung (Welle 3, JCGM 101): Verteilungspropagation durch das
/// Messmodell. Validiert das Modell, prueft die Verteilungen und die feste
/// Stichprobenzahl, fuehrt die Simulation vollstaendig serverseitig aus
/// (<see cref="MonteCarloRunner"/>) und baut das Ergebnis inkl. Histogramm.
///
/// Strikte Abgrenzungen: KEINE adaptive Konvergenz, KEINE Async-Jobs, KEINE
/// Korrelationen/Hybrid. Top-down- und GUF-Berechnung bleiben unveraendert;
/// dieser Use-Case ist additiv und wird nur ueber <c>montecarlo:run</c> erreicht.
/// </summary>
public sealed class RunMonteCarloUseCase
{
    /// <summary>Default-Seed, wenn die MonteCarloSettings fehlen (reproduzierbar).</summary>
    public const long DefaultSeed = 12345;

    public MonteCarloEvaluation Execute(UncertaintyProject project)
    {
        ArgumentNullException.ThrowIfNull(project);

        var model = project.MeasurementModel;
        if (model is null || string.IsNullOrWhiteSpace(model.Equation))
        {
            throw new MonteCarloException(
                MonteCarloErrorCodes.ModelMissingEquation,
                "Das Projekt enthaelt kein Messmodell mit einer Messgleichung.");
        }

        var inputs = model.InputQuantities;
        if (inputs.Count == 0)
        {
            throw new MonteCarloException(
                MonteCarloErrorCodes.ModelNoInputs,
                "Das Messmodell enthaelt keine Eingangsgroessen.");
        }

        // Verteilungen pruefen (fail fast, vor der teuren Simulation).
        foreach (var input in inputs)
        {
            if (!MonteCarloDistributions.IsSupported(input.Distribution))
            {
                throw new MonteCarloException(
                    MonteCarloErrorCodes.DistributionUnsupported,
                    $"Verteilung '{input.Distribution}' (Symbol '{input.Symbol}') wird fuer Monte-Carlo nicht unterstuetzt. "
                        + "Unterstuetzt: Normal, Rectangular, Triangular, UShaped.");
            }
        }

        var (sampleCount, seed) = ResolveSettings(model.MonteCarloSettings);

        // Gleichung parsen und Symbole pruefen. Parser-/Symbolfehler sind in
        // Welle 3 Ausfuehrungsfehler (das Modell ist nicht simulierbar).
        ExpressionNode ast;
        try
        {
            ast = ExpressionParser.Parse(model.Equation);
        }
        catch (GumExpressionException ex)
        {
            throw new MonteCarloException(MonteCarloErrorCodes.ExecutionFailed, ex.Message);
        }

        var symbols = new HashSet<string>(StringComparer.Ordinal);
        foreach (var input in inputs)
        {
            if (!symbols.Add((input.Symbol ?? "").Trim()))
            {
                throw new MonteCarloException(
                    MonteCarloErrorCodes.ExecutionFailed,
                    $"Das Symbol '{input.Symbol}' kommt mehrfach vor.");
            }
        }
        foreach (var variable in ExpressionParser.CollectVariables(ast))
        {
            if (!symbols.Contains(variable))
            {
                throw new MonteCarloException(
                    MonteCarloErrorCodes.ExecutionFailed,
                    $"Das Symbol '{variable}' aus der Gleichung ist keine Eingangsgroesse.");
            }
        }

        var outcome = MonteCarloRunner.Run(ast, inputs, sampleCount, seed);

        var measurand = new GumMeasurandResult(
            model.QuantitySymbol,
            model.QuantityName,
            model.OutputUnit,
            outcome.Mean);

        var warnings = new List<DomainWarning>
        {
            new()
            {
                Code = "mc.fixed-sample-count",
                Severity = WarningSeverity.Info,
                Message = $"Feste Stichprobenzahl {sampleCount} (JCGM 101, keine adaptive Konvergenz in dieser Stufe). "
                    + "95-%-Ueberdeckungsintervall probabilistisch symmetrisch (Quantile 2,5 % / 97,5 %)."
            }
        };

        return new MonteCarloEvaluation(
            Measurand: measurand,
            Mean: outcome.Mean,
            StandardUncertainty: outcome.StandardUncertainty,
            ExpandedUncertainty: outcome.ExpandedUncertainty,
            CoverageInterval95: new MonteCarloCoverageInterval(outcome.Quantile2_5, outcome.Quantile97_5),
            Quantile2_5: outcome.Quantile2_5,
            Quantile97_5: outcome.Quantile97_5,
            SampleCount: outcome.SampleCount,
            Seed: outcome.Seed,
            Equation: ExpressionParser.NormalizeEquation(model.Equation),
            Histogram: outcome.Histogram,
            Warnings: warnings);
    }

    private static (int SampleCount, long Seed) ResolveSettings(MonteCarloSettings? settings)
    {
        if (settings is null)
        {
            return (MonteCarloRunner.DefaultSampleCount, DefaultSeed);
        }

        var runs = settings.Runs;
        if (runs < MonteCarloRunner.MinSampleCount || runs > MonteCarloRunner.MaxSampleCount)
        {
            throw new MonteCarloException(
                MonteCarloErrorCodes.SampleCountInvalid,
                $"Ungueltige Stichprobenzahl {runs}. Erlaubt: {MonteCarloRunner.MinSampleCount}..{MonteCarloRunner.MaxSampleCount}.");
        }
        return (runs, settings.Seed);
    }
}
