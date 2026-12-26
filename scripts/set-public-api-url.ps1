# Bütün tətbiqlərdə API əsas URL-i eyni edir (sonunda / olmasın).
param(
  [Parameter(Mandatory = $true)]
  [string]$Url
)
$Url = $Url.TrimEnd("/")
$root = Split-Path -Parent (Split-Path -Parent $MyInvocation.MyCommand.Path)

function Set-EnvLine($path, $key, $value) {
  if (-not (Test-Path $path)) { return }
  $lines = Get-Content $path -ErrorAction SilentlyContinue
  $found = $false
  $out = foreach ($line in $lines) {
    if ($line -match "^\s*$key\s*=") {
      $found = $true
      "$key=$value"
    } else { $line }
  }
  if (-not $found) { $out += "$key=$value" }
  Set-Content -Path $path -Value $out -Encoding utf8
}

Set-EnvLine (Join-Path $root "apps\api\.env") "PUBLIC_API_URL" $Url
foreach ($app in @("mobile", "partner", "courier", "admin")) {
  Set-EnvLine (Join-Path $root "apps\$app\.env") "EXPO_PUBLIC_API_URL" $Url
}
Write-Host "PUBLIC_API_URL / EXPO_PUBLIC_API_URL -> $Url"
Write-Host "Expo tətbiqlərini yeniden baslat (npx expo start -c)."