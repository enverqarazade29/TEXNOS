# Lokal API (port 3000) üçün müvəqqəti HTTPS tunel.
# Çıxan URL-i Worker secret API_ORIGIN kimi təyin edin.
$ErrorActionPreference = "Stop"
$root = Split-Path -Parent (Split-Path -Parent $MyInvocation.MyCommand.Path)
$bin = Join-Path $root "tools\cloudflared\cloudflared.exe"
if (-not (Test-Path $bin)) {
  Write-Host "cloudflared yoxdur. Yüklənir..."
  New-Item -ItemType Directory -Force -Path (Split-Path $bin) | Out-Null
  Invoke-WebRequest -Uri "https://github.com/cloudflare/cloudflared/releases/latest/download/cloudflared-windows-amd64.exe" `
    -OutFile $bin -UseBasicParsing
}
Write-Host "API isleyir? (apps/api -> npm run dev, port 3000)"
Write-Host "Tunnel URL-i kopyalayin -> wrangler secret put API_ORIGIN"
& $bin tunnel --url http://127.0.0.1:3000