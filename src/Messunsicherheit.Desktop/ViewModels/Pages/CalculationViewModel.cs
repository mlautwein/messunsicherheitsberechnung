using System.Windows.Input;

namespace Messunsicherheit.Desktop.ViewModels.Pages;

public sealed class CalculationViewModel : PageViewModelBase
{
    public CalculationViewModel(ProjectWorkspaceViewModel workspace)
        : base(workspace)
    {
        CalculateCommand = new AsyncRelayCommand(Workspace.CalculateAsync);
    }

    public override string Title => "Berechnung";
    public override string Subtitle => "Messunsicherheit, Restunsicherheit, absolute und relative Angaben.";

    public ICommand CalculateCommand { get; }
}

