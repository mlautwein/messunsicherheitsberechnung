namespace Messunsicherheit.Domain.Gum;

/// <summary>
/// Deterministischer, qualitativ hochwertiger PRNG (xoshiro256**), aus einem
/// 64-bit-Seed per SplitMix64 initialisiert (Monte-Carlo, Welle 3). Bewusst
/// <b>kein</b> <c>System.Random</c>/<c>Random.Shared</c> als Vertrag: gleicher
/// Seed + gleiche Aufrufreihenfolge ⇒ bit-identische Sequenz (Reproduzierbarkeit,
/// JCGM 101 §7.1).
///
/// Thread-Sicherheit: die Instanz haelt veraenderlichen Zustand und ist NICHT
/// fuer parallele Nutzung gedacht; jeder Simulationslauf erzeugt seine eigene
/// Instanz. Da kein Zustand geteilt wird, sind parallele Laeufe voneinander
/// unabhaengig und reproduzierbar.
/// </summary>
public sealed class Rng
{
    private ulong _s0, _s1, _s2, _s3;
    private double _cachedGaussian;
    private bool _hasCachedGaussian;

    public Rng(long seed)
    {
        // SplitMix64-Streuung des Seeds auf die vier Zustandsworte.
        var z = unchecked((ulong)seed);
        _s0 = SplitMix64(ref z);
        _s1 = SplitMix64(ref z);
        _s2 = SplitMix64(ref z);
        _s3 = SplitMix64(ref z);
    }

    private static ulong SplitMix64(ref ulong z)
    {
        unchecked
        {
            z += 0x9E3779B97F4A7C15UL;
            var r = z;
            r = (r ^ (r >> 30)) * 0xBF58476D1CE4E5B9UL;
            r = (r ^ (r >> 27)) * 0x94D049BB133111EBUL;
            return r ^ (r >> 31);
        }
    }

    private static ulong Rotl(ulong x, int k) => (x << k) | (x >> (64 - k));

    private ulong NextUInt64()
    {
        unchecked
        {
            var result = Rotl(_s1 * 5UL, 7) * 9UL;
            var t = _s1 << 17;
            _s2 ^= _s0;
            _s3 ^= _s1;
            _s1 ^= _s2;
            _s0 ^= _s3;
            _s2 ^= t;
            _s3 = Rotl(_s3, 45);
            return result;
        }
    }

    /// <summary>Gleichverteilt in [0, 1) mit 53 signifikanten Bits.</summary>
    public double NextDouble() => (NextUInt64() >> 11) * (1.0 / 9007199254740992.0); // 2^53

    /// <summary>Standardnormalverteilt N(0,1) ueber Box-Muller (mit Cache).</summary>
    public double NextGaussian()
    {
        if (_hasCachedGaussian)
        {
            _hasCachedGaussian = false;
            return _cachedGaussian;
        }

        // u1 strikt > 0, damit log definiert ist.
        double u1;
        do
        {
            u1 = NextDouble();
        } while (u1 <= double.Epsilon);
        var u2 = NextDouble();

        var mag = Math.Sqrt(-2.0 * Math.Log(u1));
        var angle = 2.0 * Math.PI * u2;
        _cachedGaussian = mag * Math.Sin(angle);
        _hasCachedGaussian = true;
        return mag * Math.Cos(angle);
    }
}
