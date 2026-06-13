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

public enum WarningSeverity
{
    Info,
    Warning,
    Error
}
