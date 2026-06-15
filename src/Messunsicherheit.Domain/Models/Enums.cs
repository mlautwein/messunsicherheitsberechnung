namespace Messunsicherheit.Domain.Models;

public enum PrecisionDataMode
{
    Replicates,
    PooledGroups,
    Ranges
}

public enum BiasDataMode
{
    None,
    SingleReference,
    MultipleReferences,
    Recovery,
    ExternalQualityControl
}

public enum BiasCorrectionMode
{
    NoCorrection,
    CorrectedResult,
    MethodCorrection
}

public enum UncertaintyPresentation
{
    Absolute,
    Relative
}

public enum UncertaintyMode
{
    Absolute,
    Relative,
    Auto
}

public enum UncertaintyMethodKind
{
    TopDown,
    GumGuf,
    GumMonteCarlo,
    Hybrid
}

/// <summary>
/// Unsicherheitstyp einer GUM-Eingangsgroesse (GUM/JCGM 100): Type A = statistisch
/// ermittelt, Type B = sonstige Information, Hybrid = gemischt. GUM-Welle 1:
/// rein beschreibend, ohne Auswertung.
/// </summary>
public enum UncertaintyType
{
    TypeA,
    TypeB,
    Hybrid
}

/// <summary>
/// Form des Monte-Carlo-Ueberdeckungsintervalls (JCGM 101): symmetrisch um den
/// Schaetzwert oder kuerzestes Intervall. GUM-Welle 1: nur erfasst, nie berechnet.
/// </summary>
public enum McIntervalType
{
    Symmetric,
    Shortest
}

public enum WarningSeverity
{
    Info,
    Warning,
    Error
}
