using System.Windows.Input;

namespace Messunsicherheit.Desktop.ViewModels.Pages;

public sealed class NewProjectViewModel : PageViewModelBase
{
    public NewProjectViewModel(ProjectWorkspaceViewModel workspace)
        : base(workspace)
    {
        CreateNewProjectCommand = new RelayCommand(Workspace.StartNewProject);
        SaveProjectCommand = new AsyncRelayCommand(Workspace.SaveCurrentProjectAsync);
        LoadDummyCommand = new RelayCommand(Workspace.LoadDummyData);
    }

    public override string Title => "Neues Projekt";
    public override string Subtitle => "Projektmetadaten anlegen und lokal speichern.";

    public ICommand CreateNewProjectCommand { get; }
    public ICommand SaveProjectCommand { get; }
    public ICommand LoadDummyCommand { get; }
}

