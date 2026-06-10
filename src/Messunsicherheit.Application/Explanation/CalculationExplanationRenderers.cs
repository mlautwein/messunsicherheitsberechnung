using System.Text;
using System.Text.Json;
using System.Text.Json.Serialization;

namespace Messunsicherheit.Application.Explanation;

public static class CalculationExplanationRenderers
{
    public static CalculationExplanationViewModel ToViewModel(CalculationExplanationDocument document)
    {
        return new CalculationExplanationViewModel
        {
            Title = document.Title,
            Items = document.Items.Select(item => new CalculationExplanationItemViewModel
            {
                Header = $"{item.ResultName} ({item.FormulaId})",
                Formula = item.MathematicalNotation,
                Variables = item.Variables
                    .Select(variable => new LabelValueViewModel
                    {
                        Label = string.IsNullOrWhiteSpace(variable.Symbol) ? variable.Name : variable.Symbol,
                        Value = $"{variable.Meaning}{FormatUnitRole(variable.UnitRole)}"
                    })
                    .ToList(),
                InsertedValues = item.InsertedValues
                    .Select(value => new LabelValueViewModel { Label = value.Name, Value = value.Value })
                    .ToList(),
                IntermediateResults = item.IntermediateResults
                    .Select(value => new LabelValueViewModel { Label = value.Name, Value = value.Value })
                    .ToList(),
                FinalResult = item.FinalResult,
                Unit = item.Unit,
                Rounding = item.Rounding,
                SourceReference = item.SourceReference,
                Warnings = item.PlausibilityWarnings
                    .Select(warning => $"{warning.Severity}: {warning.Code} - {warning.Message}")
                    .ToList()
            }).ToList()
        };
    }

    public static string ToMarkdown(CalculationExplanationDocument document)
    {
        var builder = new StringBuilder();
        builder.AppendLine($"# {document.Title}");
        builder.AppendLine();
        builder.AppendLine($"Profil: `{document.CalculationProfileId}`");

        foreach (var item in document.Items)
        {
            builder.AppendLine();
            builder.AppendLine($"## {item.ResultName}");
            builder.AppendLine();
            builder.AppendLine($"Formel-ID: `{item.FormulaId}`");
            builder.AppendLine();
            builder.AppendLine($"Formel: `{item.MathematicalNotation}`");
            builder.AppendLine();
            AppendTable(builder, "Variablen", new[] { "Variable", "Bedeutung", "Rolle" }, item.Variables.Select(variable => new[]
            {
                string.IsNullOrWhiteSpace(variable.Symbol) ? variable.Name : variable.Symbol,
                variable.Meaning,
                variable.UnitRole
            }));
            AppendTable(builder, "Eingesetzte Werte", new[] { "Name", "Wert" }, item.InsertedValues.Select(value => new[] { value.Name, value.Value }));
            AppendTable(builder, "Zwischenergebnisse", new[] { "Name", "Wert" }, item.IntermediateResults.Select(value => new[] { value.Name, value.Value }));

            builder.AppendLine();
            builder.AppendLine($"Endergebnis: `{item.FinalResult}`");
            builder.AppendLine();
            builder.AppendLine($"Einheit: `{item.Unit}`");
            builder.AppendLine();
            builder.AppendLine($"Rundung: {item.Rounding}");
            builder.AppendLine();
            builder.AppendLine($"Quelle/Referenz: {item.SourceReference}");
            builder.AppendLine();
            builder.AppendLine("Plausibilitaetswarnungen:");
            if (item.PlausibilityWarnings.Count == 0)
            {
                builder.AppendLine("- Keine");
            }
            else
            {
                foreach (var warning in item.PlausibilityWarnings)
                {
                    builder.AppendLine($"- {warning.Severity}: `{warning.Code}` - {warning.Message}");
                }
            }
        }

        return builder.ToString();
    }

    public static PdfReportSection ToPdfReportSection(CalculationExplanationDocument document)
    {
        var lines = new List<string>
        {
            document.Title,
            $"Profil: {document.CalculationProfileId}",
            ""
        };

        foreach (var item in document.Items)
        {
            lines.Add(item.ResultName);
            lines.Add($"  Formel-ID: {item.FormulaId}");
            lines.Add($"  Formel: {item.MathematicalNotation}");
            lines.Add("  Variablen:");
            lines.AddRange(item.Variables.Select(variable =>
                $"    {DisplayVariable(variable)} = {variable.Meaning}{FormatUnitRole(variable.UnitRole)}"));
            lines.Add("  Eingesetzte Werte:");
            lines.AddRange(item.InsertedValues.Select(value => $"    {value.Name} = {value.Value}"));
            lines.Add("  Zwischenergebnisse:");
            lines.AddRange(item.IntermediateResults.Count == 0
                ? Enumerable.Repeat("    Keine", 1)
                : item.IntermediateResults.Select(value => $"    {value.Name} = {value.Value}"));
            lines.Add($"  Endergebnis: {item.FinalResult}");
            lines.Add($"  Einheit: {item.Unit}");
            lines.Add($"  Rundung: {item.Rounding}");
            lines.Add($"  Quelle/Referenz: {item.SourceReference}");
            lines.Add("  Plausibilitaetswarnungen:");
            lines.AddRange(item.PlausibilityWarnings.Count == 0
                ? Enumerable.Repeat("    Keine", 1)
                : item.PlausibilityWarnings.Select(warning => $"    {warning.Severity}: {warning.Code} - {warning.Message}"));
            lines.Add("");
        }

        return new PdfReportSection
        {
            Heading = document.Title,
            Lines = lines
        };
    }

    public static string ToJson(CalculationExplanationDocument document)
    {
        var options = new JsonSerializerOptions
        {
            WriteIndented = true,
            PropertyNamingPolicy = JsonNamingPolicy.CamelCase
        };
        options.Converters.Add(new JsonStringEnumConverter());
        return JsonSerializer.Serialize(document, options);
    }

    private static void AppendTable(
        StringBuilder builder,
        string title,
        IReadOnlyList<string> headers,
        IEnumerable<IReadOnlyList<string>> rows)
    {
        builder.AppendLine();
        builder.AppendLine($"{title}:");
        builder.AppendLine();
        builder.AppendLine($"| {string.Join(" | ", headers)} |");
        builder.AppendLine($"| {string.Join(" | ", headers.Select(_ => "---"))} |");
        var any = false;
        foreach (var row in rows)
        {
            any = true;
            builder.AppendLine($"| {string.Join(" | ", row.Select(EscapeMarkdownTableCell))} |");
        }

        if (!any)
        {
            builder.AppendLine($"| {string.Join(" | ", headers.Select(_ => "Keine"))} |");
        }
    }

    private static string EscapeMarkdownTableCell(string value)
    {
        return value.Replace("|", "\\|").Replace("\r", " ").Replace("\n", " ");
    }

    private static string DisplayVariable(VariableExplanation variable)
    {
        return string.IsNullOrWhiteSpace(variable.Symbol) ? variable.Name : variable.Symbol;
    }

    private static string FormatUnitRole(string unitRole)
    {
        return string.IsNullOrWhiteSpace(unitRole) ? "" : $" Einheit: {unitRole}.";
    }
}
