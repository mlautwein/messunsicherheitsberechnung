using System.Windows.Input;

namespace Messunsicherheit.Desktop.ViewModels.Pages;

public sealed class ValidationViewModel : PageViewModelBase
{
    public ValidationViewModel(ProjectWorkspaceViewModel workspace)
        : base(workspace)
    {
        RunDummyValidationCommand = new AsyncRelayCommand(Workspace.RunDummyValidationAsync);
        ImportValidationSuiteCommand = new AsyncRelayCommand(Workspace.ImportValidationSuiteAsync);
        RunImportedValidationSuiteCommand = new AsyncRelayCommand(Workspace.RunImportedValidationSuiteAsync);
        ExportValidationReportCommand = new AsyncRelayCommand(Workspace.ExportValidationReportAsync);
    }

    public override string Title => "Validierung / Testfaelle";
    public override string Subtitle => "Dummy-Testfaelle und spaetere lizenzierte Referenzbeispiele.";

    public ICommand RunDummyValidationCommand { get; }
    public ICommand ImportValidationSuiteCommand { get; }
    public ICommand RunImportedValidationSuiteCommand { get; }
    public ICommand ExportValidationReportCommand { get; }
}
