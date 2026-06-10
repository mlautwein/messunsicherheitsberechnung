using Avalonia.Controls;
using Messunsicherheit.Desktop.ViewModels;

namespace Messunsicherheit.Desktop;

public partial class MainWindow : Window
{
    private readonly MainWindowViewModel _viewModel = new();

    public MainWindow()
    {
        InitializeComponent();
        DataContext = _viewModel;
        Opened += async (_, _) => await _viewModel.InitializeAsync();
    }
}

