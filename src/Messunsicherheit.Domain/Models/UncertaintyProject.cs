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
    public ResultContext ResultContext { get; init; } = new();
}
