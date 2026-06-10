namespace Messunsicherheit.Desktop.ViewModels.Pages;

public abstract class PageViewModelBase : ViewModelBase
{
    protected PageViewModelBase(ProjectWorkspaceViewModel workspace)
    {
        Workspace = workspace;
    }

    public ProjectWorkspaceViewModel Workspace { get; }
    public abstract string Title { get; }
    public abstract string Subtitle { get; }
}

