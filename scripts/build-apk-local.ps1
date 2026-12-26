# Lokal APK (Android Studio SDK lazımdır) — Expo/EAS hesabı yox
$ErrorActionPreference = "Stop"
$root = Split-Path -Parent (Split-Path -Parent $MyInvocation.MyCommand.Path)
$mobile = Join-Path $root "apps\mobile"

$env:Path = "C:\Program Files\nodejs;" + $env:Path
if (-not $env:ANDROID_HOME) {
  $sdk = Join-Path $env:LOCALAPPDATA "Android\Sdk"
  if (Test-Path $sdk) { $env:ANDROID_HOME = $sdk }
}
if (-not $env:ANDROID_HOME) { throw "ANDROID_HOME tapilmadi — Android Studio qurasdirin." }

$env:EXPO_PUBLIC_API_URL = "https://texnofood.enverqarazade29.workers.dev"

Push-Location $mobile
try {
  if (-not (Test-Path "node_modules")) { npm install }
  Write-Host "expo prebuild..."
  npx expo prebuild --platform android --no-install
  Write-Host "gradle assembleDebug (telefon/emulyator lazim deyil, 5-20 deq)..."
  Push-Location android
  .\gradlew.bat assembleDebug --no-daemon
  Pop-Location
  $apk = Resolve-Path "android\app\build\outputs\apk\debug\app-debug.apk"
  Write-Host ""
  Write-Host "APK hazir: $apk"
} finally {
  Pop-Location
}