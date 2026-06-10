$ErrorActionPreference = "Stop"

dotnet publish "$PSScriptRoot\..\src\Messunsicherheit.Desktop\Messunsicherheit.Desktop.csproj" `
  /p:PublishProfile=win-x64-portable
