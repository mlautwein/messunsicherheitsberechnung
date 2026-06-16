using Messunsicherheit.Domain.Gum;
using Messunsicherheit.Domain.Models;

namespace Messunsicherheit.Application.Gum;

/// <summary>
/// GUM/GUF-Auswertung (Welle 2): erste echte Bottom-up-Berechnung nach JCGM 100
/// als <b>lineare Unsicherheitsfortpflanzung</b>. Validiert das Messmodell
/// (Teil F), parst die Messgleichung (Teil A), bildet numerische Sensitivitaeten
/// ueber zentrale Differenzen (Teil B), kombiniert die Standardunsicherheit und
/// bestimmt — falls Freiheitsgrade vorliegen — die effektiven Freiheitsgrade
/// nach Welch-Satterthwaite (Teil C) und erzeugt das Unsicherheitsbudget (Teil D).
///
/// Strikte Abgrenzungen (Welle 2): KEIN Monte-Carlo, KEINE Korrelationsrechnung,
/// KEINE symbolische Differentiation, KEINE Hybrid-Rechnung. Die bestehende
/// Top-down-Berechnung bleibt unveraendert; dieser Use-Case ist additiv und wird
/// nur ueber den eigenen Endpunkt <c>gum:evaluate</c> aufgerufen.
/// </summary>
public sealed class EvaluateGumUncertaintyUseCase
{
    /// <summary>Obergrenze der Eingangsgroessen, um unbeabsichtigt grosse Anfragen abzufangen.</summary>
    public const int MaxInputs = 200;

    public GumEvaluation Execute(UncertaintyProject project)
    {
        ArgumentNullException.ThrowIfNull(project);

        var model = project.MeasurementModel;
        if (model is null || string.IsNullOrWhiteSpace(model.Equation))
        {
            throw new GumModelException(
                GumErrorCodes.ModelMissingEquation,
                "Das Projekt enthaelt kein Messmodell mit einer Messgleichung.");
        }

        var inputs = model.InputQuantities;
        if (inputs.Count == 0)
        {
            throw new GumModelException(
                GumErrorCodes.ModelNoInputs,
                "Das Messmodell enthaelt keine Eingangsgroessen.");
        }
        if (inputs.Count > MaxInputs)
        {
            throw new GumModelException(
                GumErrorCodes.ModelNoInputs,
                $"Das Messmodell erlaubt hoechstens {MaxInputs} Eingangsgroessen.");
        }

        // Symbole eindeutig (Teil F). Trimmen, damit Leerzeichen nicht taeuschen.
        var bySymbol = new Dictionary<string, InputQuantity>(StringComparer.Ordinal);
        foreach (var input in inputs)
        {
            var symbol = (input.Symbol ?? "").Trim();
            if (!bySymbol.TryAdd(symbol, input))
            {
                throw new GumModelException(
                    GumErrorCodes.ModelDuplicateSymbol,
                    $"Das Symbol '{symbol}' kommt mehrfach vor.");
            }
        }

        // Gleichung parsen (Teil A). Parserfehler tragen eigene gum.expression.*-Codes.
        var ast = ExpressionParser.Parse(model.Equation);

        // Alle Variablen im Ausdruck muessen bekannte Eingangssymbole sein (Teil F).
        foreach (var variable in ExpressionParser.CollectVariables(ast))
        {
            if (!bySymbol.ContainsKey(variable))
            {
                throw new GumModelException(
                    GumErrorCodes.ModelUndefinedSymbol,
                    $"Das Symbol '{variable}' aus der Gleichung ist keine Eingangsgroesse.");
            }
        }

        // Evaluierungspunkt = Schaetzwerte aller Eingangsgroessen.
        var point = new Dictionary<string, double>(StringComparer.Ordinal);
        foreach (var (symbol, input) in bySymbol)
        {
            point[symbol] = input.Estimate;
        }

        double Evaluate(IReadOnlyDictionary<string, double> vars) => ExpressionEvaluator.Evaluate(ast, vars);

        var measurandValue = Evaluate(point);

        // Numerische Sensitivitaeten + Beitraege je Eingangsgroesse.
        var sensitivities = new List<GumSensitivity>(inputs.Count);
        var budget = new List<GumBudgetLine>(inputs.Count);
        var combineTerms = new List<double>(inputs.Count);
        var wsContributions = new List<(double Contribution, double? DegreesOfFreedom)>(inputs.Count);

        foreach (var input in inputs)
        {
            var symbol = (input.Symbol ?? "").Trim();
            var ci = GufMath.CentralDifference(Evaluate, point, symbol);
            var ui = input.StandardUncertainty;
            var signedContribution = ci * ui;

            sensitivities.Add(new GumSensitivity(symbol, input.Name, ci, point[symbol]));
            combineTerms.Add(signedContribution);
            wsContributions.Add((signedContribution, input.DegreesOfFreedom));
            budget.Add(new GumBudgetLine(
                Symbol: symbol,
                Name: input.Name,
                StandardUncertainty: ui,
                SensitivityCoefficient: ci,
                Contribution: Math.Abs(signedContribution),
                VarianceContribution: signedContribution * signedContribution,
                VarianceSharePercent: 0.0)); // Anteil wird nach u_c gesetzt.
        }

        var combined = GufMath.CombineStandardUncertainty(combineTerms);
        GuardFinite(measurandValue, "Messwert");
        GuardFinite(combined, "kombinierte Standardunsicherheit");

        var coverageFactor = GufMath.DefaultCoverageFactor;
        var expanded = coverageFactor * combined;
        var effectiveDof = GufMath.WelchSatterthwaite(combined, wsContributions);

        // Varianzanteile setzen (summieren sich zu 100 % bei u_c > 0).
        var totalVariance = combined * combined;
        for (var i = 0; i < budget.Count; i++)
        {
            var share = totalVariance > 0.0
                ? budget[i].VarianceContribution * 100.0 / totalVariance
                : 0.0;
            budget[i] = budget[i] with { VarianceSharePercent = share };
        }

        // Budget absteigend nach Varianzbeitrag sortieren (Teil D). Stabil ueber
        // den Symbolnamen, damit gleich grosse Beitraege deterministisch ordnen.
        budget.Sort((a, b) =>
        {
            var cmp = b.VarianceContribution.CompareTo(a.VarianceContribution);
            return cmp != 0 ? cmp : string.CompareOrdinal(a.Symbol, b.Symbol);
        });

        var warnings = new List<DomainWarning>
        {
            new()
            {
                Code = "gum.coverage-factor-defaulted",
                Severity = WarningSeverity.Info,
                Message = effectiveDof is null
                    ? "Erweiterte Unsicherheit mit Standard-Erweiterungsfaktor k = 2 (≈ 95 % unter Normalitaetsannahme); keine Freiheitsgrade gepflegt."
                    : "Erweiterte Unsicherheit mit Standard-Erweiterungsfaktor k = 2; die effektiven Freiheitsgrade (Welch-Satterthwaite) werden informativ ausgewiesen."
            }
        };

        var measurand = new GumMeasurandResult(
            model.QuantitySymbol,
            model.QuantityName,
            model.OutputUnit,
            measurandValue);

        return new GumEvaluation(
            Measurand: measurand,
            StandardUncertainty: combined,
            ExpandedUncertainty: expanded,
            CoverageFactor: coverageFactor,
            EffectiveDegreesOfFreedom: effectiveDof,
            Equation: ExpressionParser.NormalizeEquation(model.Equation),
            SensitivityCoefficients: sensitivities,
            UncertaintyBudget: budget,
            Warnings: warnings);
    }

    private static void GuardFinite(double value, string what)
    {
        if (!double.IsFinite(value))
        {
            throw new GumExpressionException(
                GumErrorCodes.ExpressionInvalid,
                $"Die Auswertung ergibt fuer '{what}' keinen endlichen Wert.");
        }
    }
}
