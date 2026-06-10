using System.Text.Json;
using System.Text.Json.Serialization;

namespace Messunsicherheit.Application.Validation;

/// <summary>
/// Liest/schreibt <see cref="ReferenceDataStatus"/> als kebab-case-Token
/// (<c>dummy</c>, <c>reference</c>, <c>hand-calculated</c>). Notwendig, weil der
/// globale <see cref="JsonStringEnumConverter"/> den Bindestrich in
/// <c>hand-calculated</c> nicht auf <see cref="ReferenceDataStatus.HandCalculated"/>
/// abbilden kann. Aenderung betrifft ausschliesslich die Validierungs-Metadaten,
/// nicht den Rechenkern.
/// </summary>
public sealed class ReferenceDataStatusJsonConverter : JsonConverter<ReferenceDataStatus>
{
    public override ReferenceDataStatus Read(ref Utf8JsonReader reader, Type typeToConvert, JsonSerializerOptions options)
    {
        var value = reader.GetString();
        return value?.Trim().ToLowerInvariant() switch
        {
            "dummy" => ReferenceDataStatus.Dummy,
            "reference" => ReferenceDataStatus.Reference,
            "hand-calculated" or "handcalculated" => ReferenceDataStatus.HandCalculated,
            _ => throw new JsonException($"Unbekannter dataStatus '{value}'.")
        };
    }

    public override void Write(Utf8JsonWriter writer, ReferenceDataStatus value, JsonSerializerOptions options)
    {
        writer.WriteStringValue(value switch
        {
            ReferenceDataStatus.Dummy => "dummy",
            ReferenceDataStatus.Reference => "reference",
            ReferenceDataStatus.HandCalculated => "hand-calculated",
            _ => value.ToString()
        });
    }
}
