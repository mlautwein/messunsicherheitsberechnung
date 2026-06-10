namespace Messunsicherheit.Domain.Models;

public sealed record DomainWarning
{
    public string Code { get; init; } = "";
    public WarningSeverity Severity { get; init; } = WarningSeverity.Warning;
    public string Message { get; init; } = "";
}

