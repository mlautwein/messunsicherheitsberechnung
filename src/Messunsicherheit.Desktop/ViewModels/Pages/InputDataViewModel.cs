namespace Messunsicherheit.Desktop.ViewModels.Pages;

public sealed class InputDataViewModel : PageViewModelBase
{
    public InputDataViewModel(ProjectWorkspaceViewModel workspace)
        : base(workspace)
    {
    }

    public override string Title => "Eingabedaten";
    public override string Subtitle => "Praezisions-, Referenz- und Biasdaten manuell erfassen.";
}

