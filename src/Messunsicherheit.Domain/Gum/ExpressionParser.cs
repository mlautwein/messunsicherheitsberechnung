using System.Globalization;

namespace Messunsicherheit.Domain.Gum;

/// <summary>
/// Kleiner, sicherer, deterministischer Ausdrucks-Parser fuer GUM-Messgleichungen
/// (Welle 2, Teil A). Erzeugt einen <see cref="ExpressionNode"/>-AST ueber einer
/// bewusst kleinen Grammatik:
///
/// <code>
/// expression := term (('+' | '-') term)*
/// term       := power (('*' | '/') power)*
/// power      := unary ('^' power)?          // rechts-assoziativ
/// unary      := ('+' | '-') unary | primary
/// primary    := number | constant | variable
///             | function '(' expression (',' expression)? ')'
///             | '(' expression ')'
/// </code>
///
/// Unterstuetzt nur die Operatoren <c>+ - * / ^</c> und Klammern, die Funktionen
/// <c>sqrt, pow, ln, log10, exp, abs, sin, cos, tan</c> sowie die Konstanten
/// <c>pi</c> und <c>e</c>. Es gibt KEIN <c>eval</c>, KEINEN dynamischen Code und
/// KEINEN .NET-Zugriff. Zahlen werden kultur-invariant (Dezimalpunkt) geparst.
/// Fehler werden als <see cref="GumExpressionException"/> mit punktiertem Code
/// gemeldet.
/// </summary>
public static class ExpressionParser
{
    /// <summary>Geschlossener Katalog der zulaessigen Funktionen und ihrer Stelligkeit.</summary>
    public static readonly IReadOnlyDictionary<string, int> SupportedFunctions =
        new Dictionary<string, int>(StringComparer.Ordinal)
        {
            ["sqrt"] = 1,
            ["pow"] = 2,
            ["ln"] = 1,
            ["log10"] = 1,
            ["exp"] = 1,
            ["abs"] = 1,
            ["sin"] = 1,
            ["cos"] = 1,
            ["tan"] = 1,
        };

    /// <summary>Geschlossener Katalog der zulaessigen Konstanten.</summary>
    public static readonly IReadOnlySet<string> SupportedConstants =
        new HashSet<string>(StringComparer.Ordinal) { "pi", "e" };

    /// <summary>
    /// Parst eine Messgleichung. Eine optionale linke Seite (<c>Y = ...</c>) wird
    /// am ersten <c>=</c> abgetrennt; geparst wird ausschliesslich die rechte
    /// Seite (der eigentliche Ausdruck <c>f</c>).
    /// </summary>
    public static ExpressionNode Parse(string expression)
    {
        var rhs = NormalizeEquation(expression);
        if (string.IsNullOrWhiteSpace(rhs))
        {
            throw new GumExpressionException(GumErrorCodes.ExpressionInvalid, "Der Ausdruck ist leer.");
        }

        var tokens = Tokenize(rhs);
        var parser = new Parser(tokens);
        var node = parser.ParseExpression();
        parser.ExpectEnd();
        return node;
    }

    /// <summary>
    /// Trennt eine optionale linke Seite (<c>Y = ...</c>) ab und liefert den
    /// auszuwertenden Ausdruck (rechte Seite). Ohne <c>=</c> ist der gesamte
    /// String der Ausdruck.
    /// </summary>
    public static string NormalizeEquation(string equation)
    {
        if (equation is null)
        {
            return "";
        }
        var idx = equation.IndexOf('=');
        return (idx >= 0 ? equation[(idx + 1)..] : equation).Trim();
    }

    /// <summary>
    /// Sammelt alle Variablensymbole (keine Konstanten/Funktionen) des Baums.
    /// Dient der Modellvalidierung (unbekannte Symbole).
    /// </summary>
    public static IReadOnlyCollection<string> CollectVariables(ExpressionNode node)
    {
        var set = new HashSet<string>(StringComparer.Ordinal);
        Collect(node, set);
        return set;

        static void Collect(ExpressionNode n, HashSet<string> acc)
        {
            switch (n)
            {
                case VariableNode v:
                    acc.Add(v.Name);
                    break;
                case NegateNode neg:
                    Collect(neg.Operand, acc);
                    break;
                case BinaryNode b:
                    Collect(b.Left, acc);
                    Collect(b.Right, acc);
                    break;
                case FunctionNode f:
                    foreach (var arg in f.Arguments)
                    {
                        Collect(arg, acc);
                    }
                    break;
            }
        }
    }

    // ---------------------------------------------------------------------
    // Tokenizer
    // ---------------------------------------------------------------------

    private enum TokenType { Number, Identifier, Operator, LeftParen, RightParen, Comma, End }

    private readonly record struct Token(TokenType Type, string Text, double Number);

    private static List<Token> Tokenize(string input)
    {
        var tokens = new List<Token>();
        var i = 0;
        while (i < input.Length)
        {
            var c = input[i];
            if (char.IsWhiteSpace(c))
            {
                i++;
                continue;
            }

            if (char.IsDigit(c) || (c == '.' && i + 1 < input.Length && char.IsDigit(input[i + 1])))
            {
                var start = i;
                while (i < input.Length && (char.IsDigit(input[i]) || input[i] == '.'))
                {
                    i++;
                }
                // Optionaler Exponent (1e5, 2.5E-3). Nur greifen, wenn ein
                // Vorzeichen/Ziffer folgt — sonst ist 'e' die Konstante.
                if (i < input.Length && (input[i] == 'e' || input[i] == 'E'))
                {
                    var j = i + 1;
                    if (j < input.Length && (input[j] == '+' || input[j] == '-'))
                    {
                        j++;
                    }
                    if (j < input.Length && char.IsDigit(input[j]))
                    {
                        i = j;
                        while (i < input.Length && char.IsDigit(input[i]))
                        {
                            i++;
                        }
                    }
                }
                var text = input[start..i];
                if (!double.TryParse(text, NumberStyles.Float, CultureInfo.InvariantCulture, out var value))
                {
                    throw new GumExpressionException(
                        GumErrorCodes.ExpressionInvalid, $"Ungueltige Zahl '{text}'.");
                }
                tokens.Add(new Token(TokenType.Number, text, value));
                continue;
            }

            if (char.IsLetter(c) || c == '_')
            {
                var start = i;
                while (i < input.Length && (char.IsLetterOrDigit(input[i]) || input[i] == '_'))
                {
                    i++;
                }
                tokens.Add(new Token(TokenType.Identifier, input[start..i], 0));
                continue;
            }

            switch (c)
            {
                case '+':
                case '-':
                case '*':
                case '/':
                case '^':
                    tokens.Add(new Token(TokenType.Operator, c.ToString(), 0));
                    i++;
                    break;
                case '(':
                    tokens.Add(new Token(TokenType.LeftParen, "(", 0));
                    i++;
                    break;
                case ')':
                    tokens.Add(new Token(TokenType.RightParen, ")", 0));
                    i++;
                    break;
                case ',':
                    tokens.Add(new Token(TokenType.Comma, ",", 0));
                    i++;
                    break;
                default:
                    throw new GumExpressionException(
                        GumErrorCodes.ExpressionInvalid, $"Unerwartetes Zeichen '{c}'.");
            }
        }

        tokens.Add(new Token(TokenType.End, "", 0));
        return tokens;
    }

    // ---------------------------------------------------------------------
    // Recursive-descent Parser
    // ---------------------------------------------------------------------

    private sealed class Parser
    {
        private readonly List<Token> _tokens;
        private int _pos;

        public Parser(List<Token> tokens)
        {
            _tokens = tokens;
        }

        private Token Current => _tokens[_pos];

        public void ExpectEnd()
        {
            if (Current.Type != TokenType.End)
            {
                throw new GumExpressionException(
                    GumErrorCodes.ExpressionInvalid,
                    $"Unerwartetes Token '{Current.Text}' nach dem Ausdrucksende.");
            }
        }

        public ExpressionNode ParseExpression()
        {
            var left = ParseTerm();
            while (Current.Type == TokenType.Operator && (Current.Text == "+" || Current.Text == "-"))
            {
                var op = Current.Text == "+" ? BinaryOperator.Add : BinaryOperator.Subtract;
                _pos++;
                var right = ParseTerm();
                left = new BinaryNode(op, left, right);
            }
            return left;
        }

        private ExpressionNode ParseTerm()
        {
            var left = ParsePower();
            while (Current.Type == TokenType.Operator && (Current.Text == "*" || Current.Text == "/"))
            {
                var op = Current.Text == "*" ? BinaryOperator.Multiply : BinaryOperator.Divide;
                _pos++;
                var right = ParsePower();
                left = new BinaryNode(op, left, right);
            }
            return left;
        }

        private ExpressionNode ParsePower()
        {
            var baseNode = ParseUnary();
            if (Current.Type == TokenType.Operator && Current.Text == "^")
            {
                _pos++;
                // rechts-assoziativ: 2^3^2 = 2^(3^2)
                var exponent = ParsePower();
                return new BinaryNode(BinaryOperator.Power, baseNode, exponent);
            }
            return baseNode;
        }

        private ExpressionNode ParseUnary()
        {
            if (Current.Type == TokenType.Operator && (Current.Text == "+" || Current.Text == "-"))
            {
                var minus = Current.Text == "-";
                _pos++;
                var operand = ParseUnary();
                return minus ? new NegateNode(operand) : operand;
            }
            return ParsePrimary();
        }

        private ExpressionNode ParsePrimary()
        {
            switch (Current.Type)
            {
                case TokenType.Number:
                {
                    var value = Current.Number;
                    _pos++;
                    return new NumberNode(value);
                }
                case TokenType.LeftParen:
                {
                    _pos++;
                    var inner = ParseExpression();
                    Expect(TokenType.RightParen, ")");
                    return inner;
                }
                case TokenType.Identifier:
                {
                    var name = Current.Text;
                    _pos++;
                    if (Current.Type == TokenType.LeftParen)
                    {
                        return ParseFunctionCall(name);
                    }
                    if (SupportedConstants.Contains(name))
                    {
                        return new ConstantNode(name);
                    }
                    return new VariableNode(name);
                }
                default:
                    throw new GumExpressionException(
                        GumErrorCodes.ExpressionInvalid,
                        $"Unerwartetes Token '{Current.Text}'.");
            }
        }

        private ExpressionNode ParseFunctionCall(string name)
        {
            if (!SupportedFunctions.TryGetValue(name, out var arity))
            {
                throw new GumExpressionException(
                    GumErrorCodes.ExpressionUnsupportedFunction,
                    $"Funktion '{name}' wird nicht unterstuetzt.");
            }

            Expect(TokenType.LeftParen, "(");
            var args = new List<ExpressionNode> { ParseExpression() };
            while (Current.Type == TokenType.Comma)
            {
                _pos++;
                args.Add(ParseExpression());
            }
            Expect(TokenType.RightParen, ")");

            if (args.Count != arity)
            {
                throw new GumExpressionException(
                    GumErrorCodes.ExpressionInvalid,
                    $"Funktion '{name}' erwartet {arity} Argument(e), erhalten {args.Count}.");
            }
            return new FunctionNode(name, args);
        }

        private void Expect(TokenType type, string text)
        {
            if (Current.Type != type)
            {
                throw new GumExpressionException(
                    GumErrorCodes.ExpressionInvalid,
                    $"Erwartet '{text}', erhalten '{Current.Text}'.");
            }
            _pos++;
        }
    }
}
