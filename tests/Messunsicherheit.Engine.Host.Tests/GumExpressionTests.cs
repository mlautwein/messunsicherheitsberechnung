using System.Globalization;
using Messunsicherheit.Domain.Gum;
using Xunit;

namespace Messunsicherheit.Engine.Host.Tests;

/// <summary>
/// Tests fuer den GUM-Formelparser, den Evaluator und die GUF-Mathematik
/// (Welle 2, Teil A/B). Deterministisch und kultur-invariant.
/// </summary>
public sealed class GumExpressionTests
{
    private static double Eval(string expr, IReadOnlyDictionary<string, double>? vars = null) =>
        ExpressionEvaluator.Evaluate(ExpressionParser.Parse(expr), vars ?? new Dictionary<string, double>());

    // ---------------------------------------------------------------- Parser

    [Fact]
    public void Precedence_MultiplicationBeforeAddition()
    {
        Assert.Equal(7.0, Eval("a + b * c", new Dictionary<string, double> { ["a"] = 1, ["b"] = 2, ["c"] = 3 }));
    }

    [Fact]
    public void Power_IsRightAssociative()
    {
        Assert.Equal(512.0, Eval("2 ^ 3 ^ 2")); // 2^(3^2) = 2^9
    }

    [Fact]
    public void Parentheses_OverridePrecedence()
    {
        Assert.Equal(9.0, Eval("(a + b) * c", new Dictionary<string, double> { ["a"] = 1, ["b"] = 2, ["c"] = 3 }));
    }

    [Fact]
    public void UnaryMinus_Works()
    {
        Assert.Equal(-5.0, Eval("-x", new Dictionary<string, double> { ["x"] = 5 }));
        Assert.Equal(2.0, Eval("3 + -x", new Dictionary<string, double> { ["x"] = 1 }));
    }

    [Theory]
    [InlineData("sqrt(16)", 4.0)]
    [InlineData("pow(2, 10)", 1024.0)]
    [InlineData("log10(1000)", 3.0)]
    [InlineData("exp(0)", 1.0)]
    [InlineData("abs(0 - 3)", 3.0)]
    [InlineData("sin(0)", 0.0)]
    [InlineData("cos(0)", 1.0)]
    [InlineData("tan(0)", 0.0)]
    public void Functions_Evaluate(string expr, double expected)
    {
        Assert.Equal(expected, Eval(expr), 9);
    }

    [Fact]
    public void Constants_PiAndE()
    {
        Assert.Equal(Math.PI, Eval("pi"), 12);
        Assert.Equal(1.0, Eval("ln(e)"), 12);
    }

    [Theory]
    [InlineData("1.5", 1.5)]
    [InlineData("1e3", 1000.0)]
    [InlineData("2.5E-1", 0.25)]
    [InlineData(".5", 0.5)]
    public void Numbers_ParseCultureInvariant(string expr, double expected)
    {
        var prev = CultureInfo.CurrentCulture;
        try
        {
            // Auch unter de-DE (Dezimalkomma) bleibt der Punkt der Dezimaltrenner.
            CultureInfo.CurrentCulture = new CultureInfo("de-DE");
            Assert.Equal(expected, Eval(expr), 12);
        }
        finally
        {
            CultureInfo.CurrentCulture = prev;
        }
    }

    [Fact]
    public void NormalizeEquation_StripsLeftHandSide()
    {
        Assert.Equal("a + b", ExpressionParser.NormalizeEquation("y = a + b"));
        Assert.Equal("m / V", ExpressionParser.NormalizeEquation("m / V"));
    }

    [Fact]
    public void CollectVariables_ExcludesConstantsAndFunctions()
    {
        var vars = ExpressionParser.CollectVariables(ExpressionParser.Parse("a + sqrt(b) + pi"));
        Assert.Equal(new[] { "a", "b" }, vars.OrderBy(v => v, StringComparer.Ordinal).ToArray());
    }

    // ----------------------------------------------------------- Parser errors

    [Theory]
    [InlineData("1 +")]
    [InlineData("(1")]
    [InlineData("@")]
    [InlineData("1 2")]
    public void InvalidSyntax_ThrowsExpressionInvalid(string expr)
    {
        var ex = Assert.Throws<GumExpressionException>(() => ExpressionParser.Parse(expr));
        Assert.Equal(GumErrorCodes.ExpressionInvalid, ex.Code);
    }

    [Fact]
    public void UnsupportedFunction_ThrowsUnsupportedFunction()
    {
        var ex = Assert.Throws<GumExpressionException>(() => ExpressionParser.Parse("foo(1)"));
        Assert.Equal(GumErrorCodes.ExpressionUnsupportedFunction, ex.Code);
    }

    [Theory]
    [InlineData("pow(2)")]
    [InlineData("sqrt(1, 2)")]
    public void WrongArity_ThrowsExpressionInvalid(string expr)
    {
        var ex = Assert.Throws<GumExpressionException>(() => ExpressionParser.Parse(expr));
        Assert.Equal(GumErrorCodes.ExpressionInvalid, ex.Code);
    }

    // -------------------------------------------------------- Evaluator errors

    [Fact]
    public void UnknownVariable_ThrowsUnknownSymbol()
    {
        var ex = Assert.Throws<GumExpressionException>(
            () => Eval("x", new Dictionary<string, double>()));
        Assert.Equal(GumErrorCodes.ExpressionUnknownSymbol, ex.Code);
    }

    [Fact]
    public void DivideByZero_ThrowsDivideByZero()
    {
        var ex = Assert.Throws<GumExpressionException>(() => Eval("1 / 0"));
        Assert.Equal(GumErrorCodes.ExpressionDivideByZero, ex.Code);
    }

    // ------------------------------------------------------------- GufMath

    [Fact]
    public void CentralDifference_MatchesAnalyticDerivative()
    {
        // f(x) = x^2 -> f'(3) = 6
        var node = ExpressionParser.Parse("x ^ 2");
        var point = new Dictionary<string, double> { ["x"] = 3 };
        var c = GufMath.CentralDifference(v => ExpressionEvaluator.Evaluate(node, v), point, "x");
        Assert.Equal(6.0, c, 6);
    }

    [Fact]
    public void CentralDifference_LinearIsExactlyOne()
    {
        // f = a + b -> ∂f/∂a = 1 (bit-exakt dank Zweierpotenz-Schrittweite).
        var node = ExpressionParser.Parse("a + b");
        var point = new Dictionary<string, double> { ["a"] = 10, ["b"] = 20 };
        var c = GufMath.CentralDifference(v => ExpressionEvaluator.Evaluate(node, v), point, "a");
        Assert.Equal(1.0, c);
    }

    [Fact]
    public void CombineStandardUncertainty_Pythagorean()
    {
        Assert.Equal(5.0, GufMath.CombineStandardUncertainty(new[] { 3.0, 4.0 }));
    }

    [Fact]
    public void WelchSatterthwaite_TwoEqualContributions()
    {
        // u_c² = 1+1 = 2, u_c⁴ = 4; denom = 1/4 + 1/4 = 0.5; ν_eff = 8.
        var uc = Math.Sqrt(2.0);
        var nu = GufMath.WelchSatterthwaite(uc, new[] { (1.0, (double?)4.0), (1.0, (double?)4.0) });
        Assert.NotNull(nu);
        Assert.Equal(8.0, nu!.Value, 9);
    }

    [Fact]
    public void WelchSatterthwaite_NoDegreesOfFreedom_ReturnsNull()
    {
        var nu = GufMath.WelchSatterthwaite(5.0, new[] { (3.0, (double?)null), (4.0, (double?)null) });
        Assert.Null(nu);
    }
}
