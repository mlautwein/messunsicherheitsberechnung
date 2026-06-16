namespace Messunsicherheit.Domain.Gum;

/// <summary>
/// Fehler beim Parsen/Auswerten der Messgleichung (Teil A). Traegt einen
/// punktierten <see cref="Code"/> aus <see cref="GumErrorCodes"/>, damit der
/// Engine-Host ihn unveraendert in den Antwort-Envelope schreiben kann.
/// </summary>
public sealed class GumExpressionException : Exception
{
    public GumExpressionException(string code, string message) : base(message)
    {
        Code = code;
    }

    public string Code { get; }
}

/// <summary>
/// Fehler bei der Validierung des Messmodells (Teil F), z. B. fehlende Gleichung,
/// keine Eingangsgroessen, doppelte oder unbekannte Symbole. Traegt einen
/// punktierten <see cref="Code"/> aus <see cref="GumErrorCodes"/>.
/// </summary>
public sealed class GumModelException : Exception
{
    public GumModelException(string code, string message) : base(message)
    {
        Code = code;
    }

    public string Code { get; }
}
