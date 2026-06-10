using System.Text.Json;
using System.Text.Json.Serialization;
using Messunsicherheit.Application.Validation;
using Messunsicherheit.Infrastructure;

namespace Messunsicherheit.Engine.Host;

/// <summary>
/// Stellt die kanonischen <see cref="JsonSerializerOptions"/> fuer die
/// Engine-API bereit. Bewusst identisch zu
/// <c>Messunsicherheit.Infrastructure.JsonSerialization</c>, damit
/// Engine-Ausgaben byte-genau mit den bestehenden
/// <c>JsonAuditReportExporter</c>-Outputs uebereinstimmen.
/// </summary>
public static class EngineSerialization
{
    public static readonly JsonSerializerOptions Options = Create();

    private static JsonSerializerOptions Create()
    {
        // Bewusst Kopie der Optionen, nicht Referenz: jede Anpassung am
        // Infrastructure-Options-Objekt wuerde sonst unerwartet alle
        // bestehenden Pfade (Repositories, Exporter) mit betreffen.
        var options = new JsonSerializerOptions
        {
            WriteIndented = true,
            PropertyNamingPolicy = JsonNamingPolicy.CamelCase,
            PropertyNameCaseInsensitive = true
        };
        options.Converters.Add(new JsonStringEnumConverter());
        // ReferenceDataStatusJsonConverter ist per [JsonConverter]-Attribut
        // an der Property gebunden (siehe ReferenceSource.DataStatus) und
        // wird ueber den globalen JsonStringEnumConverter uebersteuert; das
        // ist identisch zum Verhalten in Infrastructure und damit bewusst
        // beibehalten.
        _ = JsonSerialization.Options; // sicherstellen, dass Infrastructure-Init laeuft
        return options;
    }
}
