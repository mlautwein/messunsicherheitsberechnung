using Messunsicherheit.Desktop.ViewModels.Pages;

namespace Messunsicherheit.Desktop.ViewModels;

public sealed record NavigationItemViewModel(string Title, string Key, PageViewModelBase Page);
