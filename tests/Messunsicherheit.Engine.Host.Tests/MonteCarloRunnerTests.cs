using Messunsicherheit.Domain.Gum;
using Messunsicherheit.Domain.Models;
using Xunit;

namespace Messunsicherheit.Engine.Host.Tests;

/// <summary>
/// Monte-Carlo-Kern (Welle 3, JCGM 101): RNG-Reproduzierbarkeit, Verteilungs-
/// statistik, Histogramm und Quantile. Deterministisch (fester Seed).
/// </summary>
public sealed class MonteCarloRunnerTests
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

    private static MonteCarloOutcome RunIdentity(string distribution, int n, long seed)
    {
        var ast = ExpressionParser.Parse("y = x");
        return MonteCarloRunner.Run(ast, new[] { Input("x", 10.0, 2.0, distribution) }, n, seed);
    }

    // -------------------------------------------------------------- RNG

    [Fact]
    public void Rng_SameSeed_SameSequence()
    {
        var a = new Rng(42);
        var b = new Rng(42);
        for (var i = 0; i < 1000; i++)
        {
            Assert.Equal(a.NextDouble(), b.NextDouble());
        }
    }

    [Fact]
    public void Rng_DifferentSeed_DiffersAndStaysInUnitInterval()
    {
        var a = new Rng(1);
        var b = new Rng(2);
        var differs = false;
        for (var i = 0; i < 1000; i++)
        {
            var va = a.NextDouble();
            var vb = b.NextDouble();
            Assert.InRange(va, 0.0, 1.0);
            if (va != vb)
            {
                differs = true;
            }
        }
        Assert.True(differs);
    }

    // ------------------------------------------------- Determinismus (Teil K.1)

    [Fact]
    public void Run_SameSeed_IdenticalResult()
    {
        var a = RunIdentity("Normal", 20_000, 777);
        var b = RunIdentity("Normal", 20_000, 777);

        Assert.Equal(a.Mean, b.Mean);
        Assert.Equal(a.StandardUncertainty, b.StandardUncertainty);
        Assert.Equal(a.Quantile2_5, b.Quantile2_5);
        Assert.Equal(a.Quantile97_5, b.Quantile97_5);
        Assert.True(a.Histogram.SequenceEqual(b.Histogram));
    }

    // ------------------------------------------------- Verteilungen (Teil K.2-4)

    [Theory]
    [InlineData("Normal")]
    [InlineData("Rectangular")]
    [InlineData("Triangular")]
    [InlineData("UShaped")]
    public void Run_Distribution_ReproducesMeanAndStd(string distribution)
    {
        // y = x (Identitaet): Ausgabestatistik == Eingangsstatistik.
        var r = RunIdentity(distribution, 200_000, 2024);
        Assert.Equal(10.0, r.Mean, 1);   // Mittelwert ~ 10 (Toleranz 0.05 in 1 Nachkommastelle)
        Assert.InRange(r.StandardUncertainty, 1.8, 2.2); // ~ 2
    }

    [Fact]
    public void Run_Rectangular_StaysWithinHalfWidth()
    {
        // Rechteck: alle Werte in [x-a, x+a], a = u·√3.
        var r = RunIdentity("Rectangular", 50_000, 5);
        var a = 2.0 * Math.Sqrt(3.0);
        Assert.True(r.Histogram[0].LowerBound >= 10.0 - a - 1e-9);
        Assert.True(r.Histogram[^1].UpperBound <= 10.0 + a + 1e-9);
    }

    // ------------------------------------------------- Histogramm (Teil K.5)

    [Fact]
    public void Histogram_SumEqualsSampleCount()
    {
        var r = RunIdentity("Normal", 37_000, 11);
        Assert.Equal(MonteCarloRunner.DefaultHistogramBins, r.Histogram.Count);
        Assert.Equal(r.SampleCount, r.Histogram.Sum(b => b.Frequency));
        Assert.Equal(37_000, r.SampleCount);
    }

    // ------------------------------------------------- Quantile (Teil K.6)

    [Fact]
    public void Quantiles_AreSortedAndBracketTheMean()
    {
        var r = RunIdentity("Normal", 100_000, 99);
        Assert.True(r.Quantile2_5 < r.Quantile97_5);
        Assert.InRange(r.Mean, r.Quantile2_5, r.Quantile97_5);
        // Erweiterte Unsicherheit = halbe Intervallbreite > 0.
        Assert.True(r.ExpandedUncertainty > 0);
        Assert.Equal((r.Quantile97_5 - r.Quantile2_5) / 2.0, r.ExpandedUncertainty, 9);
    }
}
