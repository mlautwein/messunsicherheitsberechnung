namespace Messunsicherheit.Domain.Gum;

/// <summary>
/// Wertet einen <see cref="ExpressionNode"/>-AST deterministisch und
/// kultur-invariant aus (Welle 2, Teil A). Variablen werden ueber die
/// uebergebene Belegung aufgeloest; Konstanten und Funktionen aus dem
/// geschlossenen Katalog von <see cref="ExpressionParser"/>. Es findet KEIN
/// dynamischer Code statt. Division durch Null und unbekannte Variablen werden
/// als <see cref="GumExpressionException"/> mit punktiertem Code gemeldet.
/// </summary>
public static class ExpressionEvaluator
{
    public static double Evaluate(ExpressionNode node, IReadOnlyDictionary<string, double> variables)
    {
        ArgumentNullException.ThrowIfNull(node);
        ArgumentNullException.ThrowIfNull(variables);

        return node switch
        {
            NumberNode n => n.Value,
            ConstantNode c => ResolveConstant(c.Name),
            VariableNode v => ResolveVariable(v.Name, variables),
            NegateNode neg => -Evaluate(neg.Operand, variables),
            BinaryNode b => EvaluateBinary(b, variables),
            FunctionNode f => EvaluateFunction(f, variables),
            _ => throw new GumExpressionException(
                GumErrorCodes.ExpressionInvalid, $"Unbekannter Knotentyp '{node.GetType().Name}'.")
        };
    }

    private static double ResolveConstant(string name) => name switch
    {
        "pi" => Math.PI,
        "e" => Math.E,
        _ => throw new GumExpressionException(
            GumErrorCodes.ExpressionUnknownSymbol, $"Unbekannte Konstante '{name}'.")
    };

    private static double ResolveVariable(string name, IReadOnlyDictionary<string, double> variables)
    {
        if (variables.TryGetValue(name, out var value))
        {
            return value;
        }
        throw new GumExpressionException(
            GumErrorCodes.ExpressionUnknownSymbol, $"Unbekanntes Symbol '{name}'.");
    }

    private static double EvaluateBinary(BinaryNode node, IReadOnlyDictionary<string, double> variables)
    {
        var left = Evaluate(node.Left, variables);
        var right = Evaluate(node.Right, variables);
        return node.Operator switch
        {
            BinaryOperator.Add => left + right,
            BinaryOperator.Subtract => left - right,
            BinaryOperator.Multiply => left * right,
            BinaryOperator.Divide => Divide(left, right),
            BinaryOperator.Power => Math.Pow(left, right),
            _ => throw new GumExpressionException(
                GumErrorCodes.ExpressionInvalid, $"Unbekannter Operator '{node.Operator}'.")
        };
    }

    private static double Divide(double left, double right)
    {
        if (right == 0.0)
        {
            throw new GumExpressionException(
                GumErrorCodes.ExpressionDivideByZero, "Division durch Null.");
        }
        return left / right;
    }

    private static double EvaluateFunction(FunctionNode node, IReadOnlyDictionary<string, double> variables)
    {
        var a = Evaluate(node.Arguments[0], variables);
        return node.Name switch
        {
            "sqrt" => Math.Sqrt(a),
            "ln" => Math.Log(a),
            "log10" => Math.Log10(a),
            "exp" => Math.Exp(a),
            "abs" => Math.Abs(a),
            "sin" => Math.Sin(a),
            "cos" => Math.Cos(a),
            "tan" => Math.Tan(a),
            "pow" => Math.Pow(a, Evaluate(node.Arguments[1], variables)),
            _ => throw new GumExpressionException(
                GumErrorCodes.ExpressionUnsupportedFunction, $"Funktion '{node.Name}' wird nicht unterstuetzt.")
        };
    }
}
