namespace Messunsicherheit.Domain.Gum;

/// <summary>
/// Punktierte Fehlercodes der Monte-Carlo-Auswertung (Welle 3, JCGM 101).
/// Konsistent zur Namespacing-Konvention; brechen die Auswertung ab.
/// </summary>
public static class MonteCarloErrorCodes
{
    public const string ModelMissingEquation = "mc.model.missing_equation";
    public const string ModelNoInputs = "mc.model.no_inputs";
    public const string DistributionUnsupported = "mc.distribution.unsupported";
    public const string SampleCountInvalid = "mc.sample_count.invalid";
    public const string ExecutionFailed = "mc.execution.failed";
}

/// <summary>
/// Fehler der Monte-Carlo-Auswertung. Traegt einen punktierten <see cref="Code"/>
/// aus <see cref="MonteCarloErrorCodes"/>.
/// </summary>
public sealed class MonteCarloException : Exception
{
    public MonteCarloException(string code, string message) : base(message)
    {
        Code = code;
    }

    public string Code { get; }
}
