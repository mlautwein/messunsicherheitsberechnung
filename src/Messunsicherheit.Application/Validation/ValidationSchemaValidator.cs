using System.Text.Json;

namespace Messunsicherheit.Application.Validation;

/// <summary>
/// Schema-getriebene Strukturpruefung von Validierungs-Suiten gegen
/// <c>schemas/validation-testcase.schema.json</c>. Bewusst abhaengigkeitsfrei
/// (kein externer JSON-Schema-Motor), damit die App offline/portable bleibt.
/// Unterstuetzt die im Schema tatsaechlich genutzten Konstrukte:
/// type, required, properties, additionalProperties=false, items, minItems,
/// minLength, minimum, const, enum, anyOf und $ref auf #/$defs.
/// </summary>
public static class ValidationSchemaValidator
{
    public static IReadOnlyList<string> Validate(string instanceJson, string schemaJson)
    {
        var errors = new List<string>();

        JsonDocument instanceDocument;
        try
        {
            instanceDocument = JsonDocument.Parse(instanceJson);
        }
        catch (JsonException ex)
        {
            return [$"Suite-JSON ist nicht parsebar: {ex.Message}"];
        }

        JsonDocument schemaDocument;
        try
        {
            schemaDocument = JsonDocument.Parse(schemaJson);
        }
        catch (JsonException ex)
        {
            instanceDocument.Dispose();
            return [$"Schema-JSON ist nicht parsebar: {ex.Message}"];
        }

        using (instanceDocument)
        using (schemaDocument)
        {
            ValidateNode(
                instanceDocument.RootElement,
                schemaDocument.RootElement,
                schemaDocument.RootElement,
                "$",
                errors);
        }

        return errors;
    }

    private static void ValidateNode(
        JsonElement instance,
        JsonElement schema,
        JsonElement root,
        string path,
        List<string> errors)
    {
        if (schema.TryGetProperty("$ref", out var reference))
        {
            var resolved = ResolveRef(reference.GetString(), root);
            if (resolved is null)
            {
                errors.Add($"{path}: Schema-Referenz '{reference.GetString()}' nicht aufloesbar.");
                return;
            }

            ValidateNode(instance, resolved.Value, root, path, errors);
            return;
        }

        if (schema.TryGetProperty("type", out var typeElement))
        {
            if (!TypeMatches(typeElement.GetString(), instance))
            {
                errors.Add($"{path}: erwartet Typ '{typeElement.GetString()}', erhalten '{instance.ValueKind}'.");
                return;
            }
        }

        if (schema.TryGetProperty("const", out var constElement)
            && !JsonElementEquals(instance, constElement))
        {
            errors.Add($"{path}: erwartet konstanten Wert '{constElement}'.");
        }

        if (schema.TryGetProperty("enum", out var enumElement)
            && enumElement.ValueKind == JsonValueKind.Array
            && !enumElement.EnumerateArray().Any(allowed => JsonElementEquals(instance, allowed)))
        {
            errors.Add($"{path}: Wert '{instance}' ist nicht im erlaubten Wertebereich.");
        }

        switch (instance.ValueKind)
        {
            case JsonValueKind.Object:
                ValidateObject(instance, schema, root, path, errors);
                break;
            case JsonValueKind.Array:
                ValidateArray(instance, schema, root, path, errors);
                break;
            case JsonValueKind.String:
                if (schema.TryGetProperty("minLength", out var minLength)
                    && (instance.GetString()?.Length ?? 0) < minLength.GetInt32())
                {
                    errors.Add($"{path}: Zeichenkette kuerzer als minLength {minLength.GetInt32()}.");
                }

                break;
            case JsonValueKind.Number:
                if (schema.TryGetProperty("minimum", out var minimum)
                    && instance.GetDouble() < minimum.GetDouble())
                {
                    errors.Add($"{path}: Zahl kleiner als minimum {minimum.GetDouble()}.");
                }

                break;
        }

        if (schema.TryGetProperty("anyOf", out var anyOf) && anyOf.ValueKind == JsonValueKind.Array)
        {
            var anyMatched = anyOf.EnumerateArray().Any(sub =>
            {
                var subErrors = new List<string>();
                ValidateNode(instance, sub, root, path, subErrors);
                return subErrors.Count == 0;
            });

            if (!anyMatched)
            {
                errors.Add($"{path}: erfuellt keine der anyOf-Bedingungen.");
            }
        }
    }

    private static void ValidateObject(
        JsonElement instance,
        JsonElement schema,
        JsonElement root,
        string path,
        List<string> errors)
    {
        var hasProperties = schema.TryGetProperty("properties", out var properties);

        if (schema.TryGetProperty("required", out var required) && required.ValueKind == JsonValueKind.Array)
        {
            foreach (var requiredName in required.EnumerateArray().Select(item => item.GetString()))
            {
                if (requiredName is not null && !instance.TryGetProperty(requiredName, out _))
                {
                    errors.Add($"{path}: Pflichtfeld '{requiredName}' fehlt.");
                }
            }
        }

        var additionalAllowed = !schema.TryGetProperty("additionalProperties", out var additional)
            || additional.ValueKind != JsonValueKind.False;

        foreach (var member in instance.EnumerateObject())
        {
            if (hasProperties && properties.TryGetProperty(member.Name, out var memberSchema))
            {
                ValidateNode(member.Value, memberSchema, root, $"{path}.{member.Name}", errors);
            }
            else if (!additionalAllowed)
            {
                errors.Add($"{path}: unerlaubtes zusaetzliches Feld '{member.Name}'.");
            }
        }
    }

    private static void ValidateArray(
        JsonElement instance,
        JsonElement schema,
        JsonElement root,
        string path,
        List<string> errors)
    {
        var length = instance.GetArrayLength();
        if (schema.TryGetProperty("minItems", out var minItems) && length < minItems.GetInt32())
        {
            errors.Add($"{path}: Array hat {length} Elemente, mindestens {minItems.GetInt32()} erforderlich.");
        }

        if (!schema.TryGetProperty("items", out var items))
        {
            return;
        }

        var index = 0;
        foreach (var element in instance.EnumerateArray())
        {
            ValidateNode(element, items, root, $"{path}[{index}]", errors);
            index++;
        }
    }

    private static JsonElement? ResolveRef(string? reference, JsonElement root)
    {
        if (string.IsNullOrWhiteSpace(reference) || !reference.StartsWith("#/", StringComparison.Ordinal))
        {
            return null;
        }

        var current = root;
        foreach (var segment in reference[2..].Split('/', StringSplitOptions.RemoveEmptyEntries))
        {
            if (current.ValueKind != JsonValueKind.Object || !current.TryGetProperty(segment, out var next))
            {
                return null;
            }

            current = next;
        }

        return current;
    }

    private static bool TypeMatches(string? type, JsonElement instance)
    {
        return type switch
        {
            "object" => instance.ValueKind == JsonValueKind.Object,
            "array" => instance.ValueKind == JsonValueKind.Array,
            "string" => instance.ValueKind == JsonValueKind.String,
            "number" => instance.ValueKind == JsonValueKind.Number,
            "integer" => instance.ValueKind == JsonValueKind.Number,
            "boolean" => instance.ValueKind is JsonValueKind.True or JsonValueKind.False,
            "null" => instance.ValueKind == JsonValueKind.Null,
            _ => true
        };
    }

    private static bool JsonElementEquals(JsonElement left, JsonElement right)
    {
        if (left.ValueKind != right.ValueKind)
        {
            return false;
        }

        return left.ValueKind switch
        {
            JsonValueKind.String => left.GetString() == right.GetString(),
            JsonValueKind.Number => left.GetDouble().Equals(right.GetDouble()),
            JsonValueKind.True or JsonValueKind.False or JsonValueKind.Null => true,
            _ => left.GetRawText() == right.GetRawText()
        };
    }
}
