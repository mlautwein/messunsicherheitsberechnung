using System.Windows.Input;

namespace Messunsicherheit.Desktop.ViewModels.Pages;

public sealed class StartProjectListViewModel : PageViewModelBase
{
    private ProjectListItemViewModel? _selectedProject;

    public StartProjectListViewModel(ProjectWorkspaceViewModel workspace, Action navigateToNewProject)
        : base(workspace)
    {
        NewProjectCommand = new RelayCommand(navigateToNewProject);
        OpenProjectCommand = new AsyncRelayCommand(() => Workspace.OpenProjectAsync(SelectedProject));
        RefreshCommand = new RelayCommand(Workspace.RefreshProjectList);
        LoadDummyCommand = new RelayCommand(Workspace.LoadDummyData);
    }

    public override string Title => "Start / Projektliste";
    public override string Subtitle => "Lokale Projekte, Dummy-Daten und schneller Einstieg.";

    public ProjectListItemViewModel? SelectedProject
    {
        get => _selectedProject;
        set => SetProperty(ref _selectedProject, value);
    }

    public ICommand NewProjectCommand { get; }
    public ICommand OpenProjectCommand { get; }
    public ICommand RefreshCommand { get; }
    public ICommand LoadDummyCommand { get; }
}

