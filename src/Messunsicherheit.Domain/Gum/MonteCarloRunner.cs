using Messunsicherheit.Domain.Models;

namespace Messunsicherheit.Domain.Gum;

/// <summary>
/// Monte-Carlo-Kern (Welle 3, JCGM 101): zieht Stichproben der Eingangsgroessen,
/// wertet das Messmodell <c>Y = f(X1..Xn)</c> je Lauf aus und baut die
/// Ausgabeverteilung (Mittelwert, Standardunsicherheit, Quantile,
/// Ueberdeckungsintervall, Histogramm).
///
/// Vollstaendig serverseitig, deterministisch (fester Seed ⇒ reproduzierbar),
/// einthreadig pro Lauf (kein geteilter Zustand). Feste Stichprobenzahl, KEINE
/// adaptive Konvergenz, KEINE Async-Jobs, KEINE Background-Worker. Es wird KEIN
/// <c>eval</c>/dynamischer Code benutzt — die Auswertung laeuft ueber den
/// vorhandenen <see cref="ExpressionEvaluator"/>.
/// </summary>
public static class MonteCarloRunner
{
    /// <summary>Default-Stichprobenzahl, wenn keine Settings vorliegen (Teil F).</summary>
    public const int DefaultSampleCount = 100_000;

    /// <summary>Default-Histogrammaufloesung (Teil E).</summary>
    public const int DefaultHistogramBins = 50;

    /// <summary>Harte Obergrenze der Stichprobenzahl (Schutz vor Endlosrechnung).</summary>
    public const int MaxSampleCount = 10_000_000;

    /// <summary>Mindeststichprobenzahl fuer sinnvolle Statistik/Quantile.</summary>
    public const int MinSampleCount = 2;

    /// <summary>
    /// Fuehrt die Simulation aus. <paramref name="ast"/> ist die geparste
    /// Messgleichung, <paramref name="inputs"/> die (bereits validierten)
    /// Eingangsgroessen, <paramref name="sampleCount"/> die feste Laufzahl,
    /// <paramref name="seed"/> der Seed. Verteilungs-/Auswertungsfehler werden als
    /// <see cref="MonteCarloException"/> mit Code <c>mc.execution.failed</c>
    /// (bzw. <c>mc.distribution.unsupported</c>) gemeldet.
    /// </summary>
    public static MonteCarloOutcome Run(
        ExpressionNode ast,
        IReadOnlyList<InputQuantity> inputs,
        int sampleCount,
        long seed,
        int histogramBins = DefaultHistogramBins)
    {
        ArgumentNullException.ThrowIfNull(ast);
        ArgumentNullException.ThrowIfNull(inputs);

        var rng = new Rng(seed);
        var symbols = inputs.Select(i => (i.Symbol ?? "").Trim()).ToArray();
        var samples = new double[sampleCount];
        var vars = new Dictionary<string, double>(StringComparer.Ordinal);

        for (var r = 0; r < sampleCount; r++)
        {
            for (var i = 0; i < inputs.Count; i++)
            {
                vars[symbols[i]] = MonteCarloDistributions.Sample(
                    inputs[i].Distribution, inputs[i].Estimate, inputs[i].StandardUncertainty, rng);
            }

            double y;
            try
            {
                y = ExpressionEvaluator.Evaluate(ast, vars);
            }
            catch (GumExpressionException ex)
            {
                throw new MonteCarloException(
                    MonteCarloErrorCodes.ExecutionFailed,
                    $"Auswertung des Messmodells fehlgeschlagen: {ex.Message}");
            }

            if (!double.IsFinite(y))
            {
                throw new MonteCarloException(
                    MonteCarloErrorCodes.ExecutionFailed,
                    "Die Auswertung des Messmodells ergab keinen endlichen Wert.");
            }
            samples[r] = y;
        }

        return Summarize(samples, seed, histogramBins);
    }

    private static MonteCarloOutcome Summarize(double[] samples, long seed, int histogramBins)
    {
        var n = samples.Length;

        // Mittelwert.
        var sum = 0.0;
        foreach (var v in samples)
        {
            sum += v;
        }
        var mean = sum / n;

        // Standardunsicherheit = Stichproben-Standardabweichung (1/(n-1), JCGM 101).
        var ss = 0.0;
        foreach (var v in samples)
        {
            var d = v - mean;
            ss += d * d;
        }
        var std = n > 1 ? Math.Sqrt(ss / (n - 1)) : 0.0;

        // Quantile auf sortierter Stichprobe (lineare Interpolation, Typ 7).
        var sorted = (double[])samples.Clone();
        Array.Sort(sorted);
        var q025 = Quantile(sorted, 0.025);
        var q975 = Quantile(sorted, 0.975);
        var expanded = (q975 - q025) / 2.0;

        var histogram = BuildHistogram(sorted, histogramBins);

        return new MonteCarloOutcome(
            Mean: mean,
            StandardUncertainty: std,
            ExpandedUncertainty: expanded,
            Quantile2_5: q025,
            Quantile97_5: q975,
            SampleCount: n,
            Seed: seed,
            Histogram: histogram);
    }

    /// <summary>Quantil per linearer Interpolation (Typ 7) auf sortierten Werten.</summary>
    private static double Quantile(double[] sorted, double p)
    {
        var n = sorted.Length;
        if (n == 1)
        {
            return sorted[0];
        }
        var h = (n - 1) * p;
        var lo = (int)Math.Floor(h);
        var hi = Math.Min(lo + 1, n - 1);
        var frac = h - lo;
        return sorted[lo] + frac * (sorted[hi] - sorted[lo]);
    }

    /// <summary>
    /// Histogramm mit fester Binzahl ueber [min, max] der sortierten Stichprobe.
    /// Die Summe der Haeufigkeiten ist exakt die Stichprobenzahl. Entartet
    /// (min == max) wird der Bereich minimal aufgeweitet, damit die Bins definiert
    /// bleiben.
    /// </summary>
    private static IReadOnlyList<MonteCarloHistogramBin> BuildHistogram(double[] sorted, int bins)
    {
        var min = sorted[0];
        var max = sorted[^1];
        if (max <= min)
        {
            max = min + 1.0; // entarteter Fall: alle Werte gleich
        }

        var width = (max - min) / bins;
        var counts = new int[bins];
        foreach (var v in sorted)
        {
            var idx = (int)((v - min) / width);
            if (idx < 0)
            {
                idx = 0;
            }
            else if (idx >= bins)
            {
                idx = bins - 1; // Maximalwert faellt in den letzten Bin
            }
            counts[idx]++;
        }

        var result = new MonteCarloHistogramBin[bins];
        for (var i = 0; i < bins; i++)
        {
            result[i] = new MonteCarloHistogramBin(min + i * width, min + (i + 1) * width, counts[i]);
        }
        return result;
    }
}
