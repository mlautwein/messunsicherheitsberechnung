using System.Windows.Input;

namespace Messunsicherheit.Desktop.ViewModels.Pages;

public sealed class CalculationTraceViewModel : PageViewModelBase
{
    public CalculationTraceViewModel(ProjectWorkspaceViewModel workspace)
        : base(workspace)
    {
        RecalculateCommand = new AsyncRelayCommand(Workspace.CalculateAsync);
    }

    public override string Title => "Rechenweg";
    public override string Subtitle => "Audit-Trail mit Formelquelle, Eingaben, Zwischenergebnissen und Ausgabe.";

    public ICommand RecalculateCommand { get; }
}

