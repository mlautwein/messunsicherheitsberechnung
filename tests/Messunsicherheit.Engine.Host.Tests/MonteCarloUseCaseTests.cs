using Messunsicherheit.Application.Gum;
using Messunsicherheit.Domain.Gum;
using Messunsicherheit.Domain.Models;
using Xunit;

namespace Messunsicherheit.Engine.Host.Tests;

/// <summary>
/// Monte-Carlo-Auswertung (Welle 3, JCGM 101): Referenzfall gegen analytische
/// Erwartung, Default-Stichprobenzahl, Intervall-Konsistenz und Fehlerfaelle.
/// </summary>
public sealed class MonteCarloUseCaseTests
{
    private static InputQuantity Input(string symbol, double estimate, double u, string distribution) =>
        new()
        {
            Id = symbol,
            Symbol = symbol,
            Name = symbol,
            Unit = "u",
            Estimate = estimate,
            StandardUncertainty = u,
            Distribution = distribution,
        };

    private static MeasurementModel Model(string equation, MonteCarloSettings? settings, params InputQuantity[] inputs) =>
        new()
        {
            Id = "mm",
            Name = "Test",
            QuantitySymbol = "y",
            QuantityName = "Y",
            OutputUnit = "u",
            Equation = equation,
            InputQuantities = inputs,
            MonteCarloSettings = settings,
        };

    private static MonteCarloSettings Settings(int runs, int seed) =>
        new() { Runs = runs, Seed = seed, CoverageProbability = 0.95, IntervalType = McIntervalType.Symmetric };

    private static MonteCarloEvaluation Run(MeasurementModel model) =>
        new RunMonteCarloUseCase().Execute(new UncertaintyProject { MeasurementModel = model });

    // ----------------------------------------------- JCGM-101 Referenzfall (K.7)

    [Fact]
    public void Reference_AdditiveRectangularModel_MatchesAnalytic()
    {
        // Y = a + b + c + d, jede Rechteck mit u = 1 ; analytisch: mean = 0, u_c = 2.
        var model = Model(
            "y = a + b + c + d",
            Settings(200_000, 4242),
            Input("a", 0.0, 1.0, "Rectangular"),
            Input("b", 0.0, 1.0, "Rectangular"),
            Input("c", 0.0, 1.0, "Rectangular"),
            Input("d", 0.0, 1.0, "Rectangular"));

        var r = Run(model);

        Assert.Equal(0.0, r.Mean, 1);
        Assert.InRange(r.StandardUncertainty, 1.9, 2.1);
        // Intervall konsistent mit Quantilen, sortiert.
        Assert.Equal(r.Quantile2_5, r.CoverageInterval95.Lower, 9);
        Assert.Equal(r.Quantile97_5, r.CoverageInterval95.Upper, 9);
        Assert.True(r.CoverageInterval95.Lower < r.CoverageInterval95.Upper);
        Assert.Equal(200_000, r.SampleCount);
        Assert.Equal(4242, r.Seed);
        Assert.Equal("a + b + c + d", r.Equation);
    }

    [Fact]
    public void DefaultSampleCount_UsedWhenSettingsAbsent()
    {
        var model = Model("y = x", settings: null, Input("x", 5.0, 1.0, "Normal"));
        var r = Run(model);
        Assert.Equal(MonteCarloRunner.DefaultSampleCount, r.SampleCount);
        Assert.Equal(RunMonteCarloUseCase.DefaultSeed, r.Seed);
    }

    [Fact]
    public void Histogram_SumEqualsSampleCount()
    {
        var r = Run(Model("y = x", Settings(40_000, 7), Input("x", 5.0, 1.0, "Triangular")));
        Assert.Equal(r.SampleCount, r.Histogram.Sum(b => b.Frequency));
    }

    // ------------------------------------------------------- Fehlerfaelle (K.8)

    [Fact]
    public void MissingMeasurementModel_ThrowsMissingEquation()
    {
        var ex = Assert.Throws<MonteCarloException>(
            () => new RunMonteCarloUseCase().Execute(new UncertaintyProject()));
        Assert.Equal(MonteCarloErrorCodes.ModelMissingEquation, ex.Code);
    }

    [Fact]
    public void EmptyEquation_ThrowsMissingEquation()
    {
        var ex = Assert.Throws<MonteCarloException>(
            () => Run(Model("  ", Settings(1000, 1), Input("x", 1.0, 0.1, "Normal"))));
        Assert.Equal(MonteCarloErrorCodes.ModelMissingEquation, ex.Code);
    }

    [Fact]
    public void NoInputs_ThrowsNoInputs()
    {
        var ex = Assert.Throws<MonteCarloException>(() => Run(Model("y = x", Settings(1000, 1))));
        Assert.Equal(MonteCarloErrorCodes.ModelNoInputs, ex.Code);
    }

    [Fact]
    public void UnsupportedDistribution_ThrowsUnsupported()
    {
        var ex = Assert.Throws<MonteCarloException>(
            () => Run(Model("y = x", Settings(1000, 1), Input("x", 1.0, 0.1, "Empirical"))));
        Assert.Equal(MonteCarloErrorCodes.DistributionUnsupported, ex.Code);
    }

    [Fact]
    public void InvalidSampleCount_ThrowsSampleCountInvalid()
    {
        var ex = Assert.Throws<MonteCarloException>(
            () => Run(Model("y = x", Settings(0, 1), Input("x", 1.0, 0.1, "Normal"))));
        Assert.Equal(MonteCarloErrorCodes.SampleCountInvalid, ex.Code);
    }

    [Fact]
    public void UndefinedSymbol_ThrowsExecutionFailed()
    {
        var ex = Assert.Throws<MonteCarloException>(
            () => Run(Model("y = a + zzz", Settings(1000, 1), Input("a", 1.0, 0.1, "Normal"))));
        Assert.Equal(MonteCarloErrorCodes.ExecutionFailed, ex.Code);
    }
}
