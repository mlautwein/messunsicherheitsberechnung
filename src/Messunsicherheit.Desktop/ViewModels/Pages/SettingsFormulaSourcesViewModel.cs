using System.Windows.Input;
using Messunsicherheit.Desktop.Services;

namespace Messunsicherheit.Desktop.ViewModels.Pages;

public sealed class SettingsFormulaSourcesViewModel : PageViewModelBase
{
    private LocalStorageLocation _selectedStorageLocation;
    private string _formulaDirectory = "";

    public SettingsFormulaSourcesViewModel(ProjectWorkspaceViewModel workspace, DesktopStorageService storage)
        : base(workspace)
    {
        Storage = storage;
        _selectedStorageLocation = storage.Settings.Location;
        _formulaDirectory = storage.Settings.FormulaDirectory;
        SaveSettingsCommand = new AsyncRelayCommand(SaveSettingsAsync);
    }

    public override string Title => "Einstellungen / Formelquellen";
    public override string Subtitle => "Lokalen Speicherort und Formelprofil-Quelle konfigurieren.";

    public DesktopStorageService Storage { get; }
    public IReadOnlyList<LocalStorageLocation> StorageLocations { get; } =
    [
        LocalStorageLocation.AppData,
        LocalStorageLocation.ExecutableDirectory
    ];

    public LocalStorageLocation SelectedStorageLocation
    {
        get => _selectedStorageLocation;
        set => SetProperty(ref _selectedStorageLocation, value);
    }

    public string FormulaDirectory
    {
        get => _formulaDirectory;
        set => SetProperty(ref _formulaDirectory, value);
    }

    public ICommand SaveSettingsCommand { get; }

    public void ReloadFromStorage()
    {
        SelectedStorageLocation = Storage.Settings.Location;
        FormulaDirectory = Storage.Settings.FormulaDirectory;
    }

    private Task SaveSettingsAsync()
    {
        return Workspace.ApplyStorageSettingsAsync(SelectedStorageLocation, FormulaDirectory);
    }
}
