using Messunsicherheit.Domain.Models;

namespace Messunsicherheit.Application.Budget;

/// <summary>
/// Additive Budget-Ableitung fuer die Engine-API. Die Werte stammen aus dem
/// vorhandenen Projektdatensatz und dem bestehenden Berechnungsergebnis; der
/// Domain-Rechenkern und die Formelstrategien bleiben unveraendert.
/// </summary>
public static class UncertaintyBudgetContributionBuilder
{
    public static IReadOnlyList<UncertaintyContribution> Build(
        UncertaintyProject project,
        UncertaintyResult result)
    {
        ArgumentNullException.ThrowIfNull(project);
        ArgumentNullException.ThrowIfNull(result);

        var rows = new List<(string Id, string Label, string Category, double StandardUncertainty)>();

        Add(rows, "precision", "Praezision", "precision", result.PrecisionStandardUncertainty);

        var useResidualBias =
            project.BiasData.CorrectionMode != BiasCorrectionMode.NoCorrection
            && result.ResidualCombinedStandardUncertainty is not null;
        Add(
            rows,
            useResidualBias ? "bias-residual" : "bias",
            useResidualBias ? "Bias (Restanteil)" : "Bias",
            "bias",
            useResidualBias ? result.BiasResidualStandardUncertainty : result.BiasStandardUncertainty);

        for (var index = 0; index < project.AdditionalComponents.Count; index++)
        {
            var component = project.AdditionalComponents[index];
            Add(
                rows,
                $"additional-{index + 1}",
                string.IsNullOrWhiteSpace(component.Name)
                    ? $"Zusatzkomponente {index + 1}"
                    : $"Zusatzkomponente: {component.Name}",
                "additional",
                component.StandardUncertainty);
        }

        var totalVariance = rows.Sum(row => Variance(row.StandardUncertainty));

        return rows
            .Select(row =>
            {
                var variance = Variance(row.StandardUncertainty);
                var percent = totalVariance > 0 ? variance / totalVariance * 100.0 : 0.0;
                return new UncertaintyContribution(
                    row.Id,
                    row.Label,
                    row.Category,
                    row.StandardUncertainty,
                    variance,
                    percent);
            })
            .ToList();
    }

    private static void Add(
        List<(string Id, string Label, string Category, double StandardUncertainty)> rows,
        string id,
        string label,
        string category,
        double standardUncertainty)
    {
        if (!double.IsFinite(standardUncertainty) || standardUncertainty < 0)
        {
            return;
        }

        rows.Add((id, label, category, standardUncertainty));
    }

    private static double Variance(double standardUncertainty) => standardUncertainty * standardUncertainty;
}

public sealed record UncertaintyContribution(
    string Id,
    string Label,
    string Category,
    double StandardUncertainty,
    double VarianceContribution,
    double RelativeContributionPercent);
