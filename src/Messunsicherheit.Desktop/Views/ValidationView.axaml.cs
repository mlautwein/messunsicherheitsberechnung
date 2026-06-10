using Avalonia.Controls;
using Avalonia.Platform.Storage;
using Messunsicherheit.Desktop.ViewModels.Pages;

namespace Messunsicherheit.Desktop.Views;

public partial class ValidationView : UserControl
{
    public ValidationView()
    {
        InitializeComponent();
    }

    private async void BrowseValidationFileClicked(object? sender, Avalonia.Interactivity.RoutedEventArgs e)
    {
        var topLevel = TopLevel.GetTopLevel(this);
        if (topLevel is null || DataContext is not ValidationViewModel viewModel)
        {
            return;
        }

        var files = await topLevel.StorageProvider.OpenFilePickerAsync(new FilePickerOpenOptions
        {
            Title = "Validierungs-Testfall importieren",
            AllowMultiple = false,
            FileTypeFilter =
            [
                new FilePickerFileType("JSON-Testfall")
                {
                    Patterns = ["*.json"]
                }
            ]
        });

        var file = files.FirstOrDefault();
        if (file is not null)
        {
            viewModel.Workspace.ValidationTestCasePath = file.Path.LocalPath;
        }
    }
}
