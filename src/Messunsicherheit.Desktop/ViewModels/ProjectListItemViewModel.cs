namespace Messunsicherheit.Desktop.ViewModels;

public sealed record ProjectListItemViewModel
{
    public string Name { get; init; } = "";
    public string Path { get; init; } = "";
    public string ModifiedAt { get; init; } = "";
}

public sealed record TraceRow(string Title, string Source, string Output, string Details);

public sealed record ValidationCaseRow(string Name, string Status, string Details);

