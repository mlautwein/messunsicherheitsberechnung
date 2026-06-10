namespace Messunsicherheit.Desktop.ViewModels.Pages;

public sealed class MethodMasterDataViewModel : PageViewModelBase
{
    public MethodMasterDataViewModel(ProjectWorkspaceViewModel workspace)
        : base(workspace)
    {
    }

    public override string Title => "Stammdaten Methode / Parameter";
    public override string Subtitle => "Methode, Parameter, Matrix, Einheit und Konzentrationsbereich.";
}

