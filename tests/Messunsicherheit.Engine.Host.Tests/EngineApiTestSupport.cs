using System.Linq;
using System.Text.Json.Nodes;
using Messunsicherheit.Application.Validation;

namespace Messunsicherheit.Engine.Host.Tests;

/// <summary>
/// Repo-relative Pfade fuer die Engine-API-Vertragsartefakte (Schemata,
/// Beispiele, Beispielprojekt). Die Tests laufen aus dem Test-bin; fuenf
/// Ebenen aufwaerts liegt das Repo-Wurzelverzeichnis (analog CliTests).
/// </summary>
internal static class EngineApiPaths
{
    public static string RepoRoot => Path.GetFullPath(Path.Combine(
        AppContext.BaseDirectory, "..", "..", "..", "..", ".."));

    public static string SchemaDir => Path.Combine(RepoRoot, "schemas", "engine-api");
    public static string SampleDir => Path.Combine(RepoRoot, "samples", "engine-api");
    public static string ErrorSampleDir => Path.Combine(SampleDir, "errors");
    public static string FormulaDir => Path.Combine(RepoRoot, "data", "formulas");
    public static string ExampleProjectPath => Path.Combine(RepoRoot, "samples", "projects", "example-project.json");
    public static string ReferenceDir => Path.Combine(RepoRoot, "samples", "reference-validation");

    public static string CommonSchema => Path.Combine(SchemaDir, "common.schema.json");

    public static string Schema(string name) => Path.Combine(SchemaDir, name);
    public static string Sample(string name) => Path.Combine(SampleDir, name);
}

/// <summary>
/// Buendelt ein Endpunkt-Schema mit <c>common.schema.json</c>: die geteilten
/// <c>$defs</c> werden inline kopiert und die dateiuebergreifenden
/// <c>$ref</c>-Verweise (<c>common.schema.json#/$defs/...</c>) auf interne
/// <c>#/$defs/...</c> umgeschrieben. Danach kann das Schema mit dem bereits
/// vorhandenen, abhaengigkeitsfreien <see cref="ValidationSchemaValidator"/>
/// (nur interne <c>#/</c>-Refs) geprueft werden. So braucht der Vertragstest
/// keinen externen JSON-Schema-Motor.
/// </summary>
internal static class SchemaBundler
{
    private const string CrossFilePrefix = "common.schema.json#/";

    public static string Bundle(string endpointSchemaPath, string commonSchemaPath)
    {
        var endpoint = JsonNode.Parse(File.ReadAllText(endpointSchemaPath))!.AsObject();
        var common = JsonNode.Parse(File.ReadAllText(commonSchemaPath))!.AsObject();
        var commonDefs = common["$defs"]!.AsObject();

        if (endpoint["$defs"] is not JsonObject defs)
        {
            defs = new JsonObject();
            endpoint["$defs"] = defs;
        }

        foreach (var kv in commonDefs)
        {
            if (!defs.ContainsKey(kv.Key))
            {
                defs[kv.Key] = kv.Value!.DeepClone();
            }
        }

        RewriteRefs(endpoint);
        return endpoint.ToJsonString();
    }

    private static void RewriteRefs(JsonNode? node)
    {
        switch (node)
        {
            case JsonObject obj:
                if (obj.TryGetPropertyValue("$ref", out var refNode)
                    && refNode is JsonValue refValue
                    && refValue.TryGetValue<string>(out var refString)
                    && refString.StartsWith(CrossFilePrefix, StringComparison.Ordinal))
                {
                    obj["$ref"] = "#/" + refString[CrossFilePrefix.Length..];
                }

                foreach (var kv in obj.ToList())
                {
                    RewriteRefs(kv.Value);
                }

                break;
            case JsonArray arr:
                foreach (var item in arr.ToList())
                {
                    RewriteRefs(item);
                }

                break;
        }
    }
}
