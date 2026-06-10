using System.Collections.ObjectModel;
using Messunsicherheit.Desktop.Services;
using Messunsicherheit.Desktop.ViewModels.Pages;

namespace Messunsicherheit.Desktop.ViewModels;

public sealed class MainWindowViewModel : ViewModelBase
{
    private readonly DesktopStorageService _storage = new();
    private readonly SettingsFormulaSourcesViewModel _settingsPage;
    private NavigationItemViewModel? _selectedNavigationItem;
    private PageViewModelBase? _currentPage;

    public MainWindowViewModel()
    {
        Workspace = new ProjectWorkspaceViewModel(_storage);

        var start = new StartProjectListViewModel(Workspace, () => SelectPage("new"));
        _settingsPage = new SettingsFormulaSourcesViewModel(Workspace, _storage);
        NavigationItems =
        [
            new NavigationItemViewModel("Start", "start", start),
            new NavigationItemViewModel("Neues Projekt", "new", new NewProjectViewModel(Workspace)),
            new NavigationItemViewModel("Stammdaten", "method", new MethodMasterDataViewModel(Workspace)),
            new NavigationItemViewModel("Eingabedaten", "input", new InputDataViewModel(Workspace)),
            new NavigationItemViewModel("Berechnung", "calculation", new CalculationViewModel(Workspace)),
            new NavigationItemViewModel("Rechenweg", "trace", new CalculationTraceViewModel(Workspace)),
            new NavigationItemViewModel("Berichtsexport", "export", new ReportExportViewModel(Workspace)),
            new NavigationItemViewModel("Validierung", "validation", new ValidationViewModel(Workspace)),
            new NavigationItemViewModel("Einstellungen", "settings", _settingsPage)
        ];

        SelectedNavigationItem = NavigationItems[0];
    }

    public ProjectWorkspaceViewModel Workspace { get; }

    public ObservableCollection<NavigationItemViewModel> NavigationItems { get; }

    public NavigationItemViewModel? SelectedNavigationItem
    {
        get => _selectedNavigationItem;
        set
        {
            if (SetProperty(ref _selectedNavigationItem, value) && value is not null)
            {
                CurrentPage = value.Page;
            }
        }
    }

    public PageViewModelBase? CurrentPage
    {
        get => _currentPage;
        private set => SetProperty(ref _currentPage, value);
    }

    public async Task InitializeAsync()
    {
        await Workspace.InitializeAsync();
        _settingsPage.ReloadFromStorage();
        SelectPage("start");
    }

    private void SelectPage(string key)
    {
        SelectedNavigationItem = NavigationItems.FirstOrDefault(item => item.Key == key) ?? NavigationItems[0];
    }
}
