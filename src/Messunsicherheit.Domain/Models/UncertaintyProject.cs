using System.Text.Json.Serialization;

namespace Messunsicherheit.Domain.Models;

public sealed record UncertaintyProject
{
    public Guid Id { get; init; } = Guid.NewGuid();
    public string Name { get; init; } = "";
    public DateTimeOffset CreatedAt { get; init; } = DateTimeOffset.UtcNow;
    public DateTimeOffset ModifiedAt { get; init; } = DateTimeOffset.UtcNow;
    public string Laboratory { get; init; } = "";
    public string Analyst { get; init; } = "";
    public MeasurementMethod Method { get; init; } = new();
    public string CalculationProfileId { get; init; } = "iso-11352-2025";
    public UncertaintyMethodKind MethodKind { get; init; } = UncertaintyMethodKind.TopDown;
    public PrecisionDataSet PrecisionData { get; init; } = new();
    public BiasDataSet BiasData { get; init; } = new();
    public IReadOnlyList<AdditionalUncertaintyComponent> AdditionalComponents { get; init; } = [];

    /// <summary>
    /// Optionales GUM-Messmodell (additiv, GUM-Welle 1). Wird nur serialisiert,
    /// wenn vorhanden — bestehende TopDown-Projekte bleiben byte-identisch und
    /// ohne <c>measurementModel</c>-Feld. Aendert die Berechnung nicht.
    /// </summary>
    [JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingNull)]
    public MeasurementModel? MeasurementModel { get; init; }

    public ResultContext ResultContext { get; init; } = new();
}
