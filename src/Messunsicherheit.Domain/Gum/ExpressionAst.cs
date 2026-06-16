namespace Messunsicherheit.Domain.Gum;

/// <summary>
/// Abstrakter Syntaxbaum (AST) der Messgleichung. Bewusst minimal und
/// geschlossen: Zahl, Konstante, Variable, unaeres Minus, Binaeroperator und
/// Funktionsaufruf. Keine benutzerdefinierten Funktionen, kein .NET-Zugriff,
/// kein <c>eval</c>. Der Baum ist rein deklarativ; die Auswertung erfolgt in
/// <see cref="ExpressionEvaluator"/>.
/// </summary>
public abstract record ExpressionNode;

/// <summary>Numerisches Literal (kultur-invariant geparst).</summary>
public sealed record NumberNode(double Value) : ExpressionNode;

/// <summary>Benannte Konstante (<c>pi</c>, <c>e</c>).</summary>
public sealed record ConstantNode(string Name) : ExpressionNode;

/// <summary>Variablenreferenz (= Symbol einer Eingangsgroesse).</summary>
public sealed record VariableNode(string Name) : ExpressionNode;

/// <summary>Unaeres Minus (unaeres Plus wird beim Parsen verworfen).</summary>
public sealed record NegateNode(ExpressionNode Operand) : ExpressionNode;

public enum BinaryOperator
{
    Add,
    Subtract,
    Multiply,
    Divide,
    Power
}

/// <summary>Binaere Operation <c>+ - * / ^</c>.</summary>
public sealed record BinaryNode(BinaryOperator Operator, ExpressionNode Left, ExpressionNode Right) : ExpressionNode;

/// <summary>
/// Aufruf einer der unterstuetzten Funktionen (siehe
/// <see cref="ExpressionEvaluator"/>). <see cref="Arguments"/> traegt 1 oder 2
/// Argumente (nur <c>pow</c> hat zwei).
/// </summary>
public sealed record FunctionNode(string Name, IReadOnlyList<ExpressionNode> Arguments) : ExpressionNode;
