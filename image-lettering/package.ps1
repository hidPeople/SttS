$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.IO.Compression.FileSystem
$release = Join-Path $PSScriptRoot 'release'
New-Item -Path $release -ItemType Directory -Force | Out-Null
$zip = Join-Path $release 'Lettering-Studio.zip'
$files = @('start.bat','index.html','server.mjs','README.md','docs/guide.md','src/style.css')
foreach ($dir in @('src','src/art')) {
  foreach ($file in (Get-ChildItem -LiteralPath (Join-Path $PSScriptRoot $dir) -File -Filter '*.mjs')) {
    $files += "$dir/$($file.Name)"
  }
}
$temp = Join-Path $release ([Guid]::NewGuid().ToString() + '.zip')
$archive = [IO.Compression.ZipFile]::Open($temp,'Create')
try {
  foreach ($entry in $files) {
    [IO.Compression.ZipFileExtensions]::CreateEntryFromFile($archive,(Join-Path $PSScriptRoot $entry),$entry) | Out-Null
  }
} finally {
  $archive.Dispose()
}
$archive = [IO.Compression.ZipFile]::OpenRead($temp)
try {
  if ($archive.Entries.Count -ne $files.Count) {throw 'Unexpected file count'}
  foreach ($entry in $archive.Entries) {
    if ($entry.FullName -notin $files -or $entry.Length -eq 0) {throw $entry.FullName}
    $stream = $entry.Open()
    $check = [IO.MemoryStream]::new()
    try {
      $stream.CopyTo($check)
      if ([Convert]::ToBase64String($check.ToArray()) -cne [Convert]::ToBase64String([IO.File]::ReadAllBytes((Join-Path $PSScriptRoot $entry.FullName)))) {throw $entry.FullName}
    } finally {
      $check.Dispose()
      $stream.Dispose()
    }
  }
} finally {
  $archive.Dispose()
}
Move-Item -LiteralPath $temp -Destination $zip -Force
Write-Output "Verified $($files.Count) files in $zip"
