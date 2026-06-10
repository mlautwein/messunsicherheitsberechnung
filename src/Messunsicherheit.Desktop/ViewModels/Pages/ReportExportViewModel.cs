using System.Windows.Input;

namespace Messunsicherheit.Desktop.ViewModels.Pages;

public sealed class ReportExportViewModel : PageViewModelBase
{
    public ReportExportViewModel(ProjectWorkspaceViewModel workspace)
        : base(workspace)
    {
        SaveProjectCommand = new AsyncRelayCommand(Workspace.SaveCurrentProjectAsync);
        ExportPdfCommand = new AsyncRelayCommand(Workspace.ExportPdfAsync);
        ExportCsvCommand = new AsyncRelayCommand(Workspace.ExportCsvAsync);
        ExportJsonCommand = new AsyncRelayCommand(Workspace.ExportJsonAsync);
    }

    public override string Title => "Berichtsexport";
    public override string Subtitle => "Projekt und auditierbare Berichte lokal schreiben.";

    public ICommand SaveProjectCommand { get; }
    public ICommand ExportPdfCommand { get; }
    public ICommand ExportCsvCommand { get; }
    public ICommand ExportJsonCommand { get; }
}

