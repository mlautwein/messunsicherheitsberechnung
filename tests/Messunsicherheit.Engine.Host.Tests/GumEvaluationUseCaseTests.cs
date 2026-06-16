using Messunsicherheit.Application.Gum;
using Messunsicherheit.Domain.Gum;
using Messunsicherheit.Domain.Models;
using Xunit;

namespace Messunsicherheit.Engine.Host.Tests;

/// <summary>
/// GUF-Auswertung (Welle 2): Referenzfaelle (Teil G) gegen analytische Erwartung,
/// Unsicherheitsbudget (Teil D), Welch-Satterthwaite (Teil C) und Validierung
/// (Teil F). Die zentrale Differenz reproduziert die analytische Ableitung
/// glatter Funktionen bis auf O(h²); Vergleiche daher mit Toleranz.
/// </summary>
public sealed class GumEvaluationUseCaseTests
{
    private static InputQuantity Input(string symbol, double estimate, double u, double? dof = null) =>
        new()
        {
            Id = symbol,
            Symbol = symbol,
            Name = symbol,
            Unit = "u",
            Estimate = estimate,
            StandardUncertainty = u,
            DegreesOfFreedom = dof,
        };

    private static GumEvaluation Run(string equation, params InputQuantity[] inputs)
    {
        var model = new MeasurementModel
        {
            Id = "mm",
            Name = "Test",
            QuantitySymbol = "y",
            QuantityName = "Y",
            OutputUnit = "u",
            Equation = equation,
            InputQuantities = inputs,
        };
        var project = new UncertaintyProject { MeasurementModel = model };
        return new EvaluateGumUncertaintyUseCase().Execute(project);
    }

    // ----------------------------------------------------- Referenzfaelle (G)

    [Fact]
    public void Reference_Identity_y_equals_x()
    {
        var r = Run("y = x", Input("x", 2.0, 0.5));
        Assert.Equal(2.0, r.Measurand.Value, 9);
        Assert.Equal(1.0, r.SensitivityCoefficients.Single().SensitivityCoefficient, 6);
        Assert.Equal(0.5, r.StandardUncertainty, 9);
        Assert.Equal(1.0, r.ExpandedUncertainty, 9); // k = 2
    }

    [Fact]
    public void Reference_Sum_y_equals_x_plus_z()
    {
        var r = Run("y = x + z", Input("x", 1.0, 3.0), Input("z", 2.0, 4.0));
        Assert.Equal(3.0, r.Measurand.Value, 9);
        Assert.Equal(5.0, r.StandardUncertainty, 9); // sqrt(9+16)
        Assert.All(r.SensitivityCoefficients, s => Assert.Equal(1.0, s.SensitivityCoefficient, 6));
    }

    [Fact]
    public void Reference_Product_y_equals_x_times_z()
    {
        var r = Run("y = x * z", Input("x", 3.0, 0.1), Input("z", 4.0, 0.2));
        Assert.Equal(12.0, r.Measurand.Value, 9);
        // c_x = z = 4, c_z = x = 3 ; u_c = sqrt((4*0.1)² + (3*0.2)²) = sqrt(0.52)
        Assert.Equal(Math.Sqrt(0.52), r.StandardUncertainty, 6);
    }

    [Fact]
    public void Reference_Quotient_y_equals_x_over_z()
    {
        var r = Run("y = x / z", Input("x", 8.0, 0.1), Input("z", 2.0, 0.05));
        Assert.Equal(4.0, r.Measurand.Value, 9);
        // c_x = 1/z = 0.5, c_z = -x/z² = -2 ; u_c = sqrt((0.5*0.1)² + (2*0.05)²)
        Assert.Equal(Math.Sqrt(0.0125), r.StandardUncertainty, 6);
    }

    [Fact]
    public void Reference_Sqrt_y_equals_sqrt_x()
    {
        var r = Run("y = sqrt(x)", Input("x", 4.0, 0.2));
        Assert.Equal(2.0, r.Measurand.Value, 9);
        // c_x = 1/(2*sqrt(4)) = 0.25 ; u_c = 0.25 * 0.2 = 0.05
        Assert.Equal(0.25, r.SensitivityCoefficients.Single().SensitivityCoefficient, 6);
        Assert.Equal(0.05, r.StandardUncertainty, 6);
    }

    // ------------------------------------------------------------ Budget (D)

    [Fact]
    public void Budget_SortedDescendingAndSharesSumTo100()
    {
        var r = Run("y = x + z", Input("x", 1.0, 3.0), Input("z", 2.0, 4.0));

        // z hat den groesseren Varianzbeitrag (16 vs 9) -> zuerst.
        Assert.Equal("z", r.UncertaintyBudget[0].Symbol);
        Assert.Equal("x", r.UncertaintyBudget[1].Symbol);
        Assert.Equal(64.0, r.UncertaintyBudget[0].VarianceSharePercent, 6);
        Assert.Equal(36.0, r.UncertaintyBudget[1].VarianceSharePercent, 6);
        Assert.Equal(100.0, r.UncertaintyBudget.Sum(b => b.VarianceSharePercent), 6);
        Assert.Equal(16.0, r.UncertaintyBudget[0].VarianceContribution, 6);
        Assert.Equal(4.0, r.UncertaintyBudget[0].Contribution, 6);
    }

    [Fact]
    public void CoverageFactor_IsTwoAndExpandedMatches()
    {
        var r = Run("y = x + z", Input("x", 1.0, 3.0), Input("z", 2.0, 4.0));
        Assert.Equal(2.0, r.CoverageFactor);
        Assert.Equal(2.0 * r.StandardUncertainty, r.ExpandedUncertainty, 9);
        Assert.Contains(r.Warnings, w => w.Code == "gum.coverage-factor-defaulted");
    }

    // ------------------------------------------------- Welch-Satterthwaite (C)

    [Fact]
    public void WelchSatterthwaite_WithDegreesOfFreedom_IsReported()
    {
        var r = Run("y = x + z", Input("x", 1.0, 3.0, dof: 4), Input("z", 2.0, 4.0, dof: 4));
        // u_c⁴ = 625; denom = 3⁴/4 + 4⁴/4 = 84.25; ν_eff = 625/84.25 ≈ 7.4184
        Assert.NotNull(r.EffectiveDegreesOfFreedom);
        Assert.InRange(r.EffectiveDegreesOfFreedom!.Value, 7.40, 7.44);
    }

    [Fact]
    public void WelchSatterthwaite_WithoutDegreesOfFreedom_IsNull()
    {
        var r = Run("y = x + z", Input("x", 1.0, 3.0), Input("z", 2.0, 4.0));
        Assert.Null(r.EffectiveDegreesOfFreedom);
    }

    // ----------------------------------------------------------- Validierung (F)

    [Fact]
    public void MissingMeasurementModel_ThrowsMissingEquation()
    {
        var ex = Assert.Throws<GumModelException>(
            () => new EvaluateGumUncertaintyUseCase().Execute(new UncertaintyProject()));
        Assert.Equal(GumErrorCodes.ModelMissingEquation, ex.Code);
    }

    [Fact]
    public void EmptyEquation_ThrowsMissingEquation()
    {
        var ex = Assert.Throws<GumModelException>(() => Run("   ", Input("x", 1.0, 0.1)));
        Assert.Equal(GumErrorCodes.ModelMissingEquation, ex.Code);
    }

    [Fact]
    public void NoInputs_ThrowsNoInputs()
    {
        var ex = Assert.Throws<GumModelException>(() => Run("y = x"));
        Assert.Equal(GumErrorCodes.ModelNoInputs, ex.Code);
    }

    [Fact]
    public void DuplicateSymbol_ThrowsDuplicate()
    {
        var ex = Assert.Throws<GumModelException>(
            () => Run("y = x", Input("x", 1.0, 0.1), Input("x", 2.0, 0.2)));
        Assert.Equal(GumErrorCodes.ModelDuplicateSymbol, ex.Code);
    }

    [Fact]
    public void UndefinedSymbol_ThrowsUndefined()
    {
        var ex = Assert.Throws<GumModelException>(() => Run("y = x + w", Input("x", 1.0, 0.1)));
        Assert.Equal(GumErrorCodes.ModelUndefinedSymbol, ex.Code);
    }

    [Fact]
    public void DivideByZeroAtEvaluationPoint_ThrowsDivideByZero()
    {
        var ex = Assert.Throws<GumExpressionException>(
            () => Run("y = x / z", Input("x", 1.0, 0.1), Input("z", 0.0, 0.1)));
        Assert.Equal(GumErrorCodes.ExpressionDivideByZero, ex.Code);
    }

    [Fact]
    public void UnsupportedFunction_ThrowsUnsupportedFunction()
    {
        var ex = Assert.Throws<GumExpressionException>(() => Run("y = foo(x)", Input("x", 1.0, 0.1)));
        Assert.Equal(GumErrorCodes.ExpressionUnsupportedFunction, ex.Code);
    }
}
