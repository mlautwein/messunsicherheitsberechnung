namespace Messunsicherheit.Desktop.Services;

public enum LocalStorageLocation
{
    AppData,
    ExecutableDirectory
}

public sealed record DesktopStorageSettings
{
    public LocalStorageLocation Location { get; init; } = LocalStorageLocation.AppData;
    public string FormulaProfileId { get; init; } = "iso-11352-2025";
    public string FormulaDirectory { get; init; } = "data/formulas";
}

