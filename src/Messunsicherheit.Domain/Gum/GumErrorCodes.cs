namespace Messunsicherheit.Domain.Gum;

/// <summary>
/// Punktierte Fehlercodes der GUM/GUF-Auswertung (Welle 2). Konsistent zur
/// bestehenden Namespacing-Konvention (<c>precision.*</c>, <c>bias.*</c>,
/// <c>curve.*</c>). Diese Codes brechen die Auswertung ab (Severity Error) und
/// werden im Engine-Antwort-Envelope als <c>error.code</c> gefuehrt.
/// </summary>
public static class GumErrorCodes
{
    // --- Formelparser/-evaluator (Teil A) ---
    public const string ExpressionInvalid = "gum.expression.invalid";
    public const string ExpressionUnknownSymbol = "gum.expression.unknown_symbol";
    public const string ExpressionDivideByZero = "gum.expression.divide_by_zero";
    public const string ExpressionUnsupportedFunction = "gum.expression.unsupported_function";

    // --- Modellvalidierung (Teil F) ---
    public const string ModelMissingEquation = "gum.model.missing_equation";
    public const string ModelNoInputs = "gum.model.no_inputs";
    public const string ModelDuplicateSymbol = "gum.model.duplicate_symbol";
    public const string ModelUndefinedSymbol = "gum.model.undefined_symbol";
}
