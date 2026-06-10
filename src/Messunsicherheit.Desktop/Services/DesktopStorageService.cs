using System.Text.Json;
using System.Text.Json.Serialization;

namespace Messunsicherheit.Desktop.Services;

public sealed class DesktopStorageService
{
    private const string AppFolderName = "Messunsicherheit";
    private const string SettingsFileName = "desktop-settings.json";

    private static readonly JsonSerializerOptions JsonOptions = new()
    {
        WriteIndented = true,
        PropertyNamingPolicy = JsonNamingPolicy.CamelCase,
        Converters = { new JsonStringEnumConverter() }
    };

    public DesktopStorageSettings Settings { get; private set; } = new();

    public string ExecutableDirectory => AppContext.BaseDirectory;

    public string AppDataDirectory => Path.Combine(
        Environment.GetFolderPath(Environment.SpecialFolder.ApplicationData),
        AppFolderName);

    public string DataDirectory => Settings.Location == LocalStorageLocation.ExecutableDirectory
        ? Path.Combine(ExecutableDirectory, "data-store")
        : AppDataDirectory;

    public string ProjectsDirectory => Path.Combine(DataDirectory, "projects");

    public string ReportsDirectory => Path.Combine(DataDirectory, "reports");

    public string ValidationDirectory => Path.Combine(DataDirectory, "validation");

    public string SettingsPath => Path.Combine(DataDirectory, SettingsFileName);

    public string FormulaDirectory => Path.IsPathRooted(Settings.FormulaDirectory)
        ? Settings.FormulaDirectory
        : Path.Combine(ExecutableDirectory, Settings.FormulaDirectory);

    public async Task LoadAsync(CancellationToken cancellationToken = default)
    {
        var executableSettingsPath = Path.Combine(ExecutableDirectory, SettingsFileName);
        var appDataSettingsPath = Path.Combine(AppDataDirectory, SettingsFileName);
        var path = File.Exists(executableSettingsPath)
            ? executableSettingsPath
            : appDataSettingsPath;

        if (File.Exists(path))
        {
            var json = await File.ReadAllTextAsync(path, cancellationToken);
            Settings = JsonSerializer.Deserialize<DesktopStorageSettings>(json, JsonOptions) ?? new();
        }

        EnsureDirectories();
    }

    public async Task SaveAsync(DesktopStorageSettings settings, CancellationToken cancellationToken = default)
    {
        Settings = settings;
        EnsureDirectories();
        var json = JsonSerializer.Serialize(Settings, JsonOptions);
        await File.WriteAllTextAsync(SettingsPath, json, cancellationToken);
    }

    public void EnsureDirectories()
    {
        Directory.CreateDirectory(DataDirectory);
        Directory.CreateDirectory(ProjectsDirectory);
        Directory.CreateDirectory(ReportsDirectory);
        Directory.CreateDirectory(ValidationDirectory);
    }
}

