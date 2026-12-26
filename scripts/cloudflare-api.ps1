# TEXFOOD API → Cloudflare (Worker proxy + lokal tunnel)
# Node API Cloudflare Workers-da işləmir; edge URL worker vasitəsilə tunnelə gedir.
param(
  [switch]$DeployOnly,
  [string]$TunnelUrl = ""
)

$ErrorActionPreference = "Stop"
$root = Split-Path -Parent (Split-Path -Parent $MyInvocation.MyCommand.Path)
$apiDir = Join-Path $root "apps\api"
$cfDir = Join-Path $root "cloudflare\texfood-proxy"
$urlFile = Join-Path $root "cloudflare\.tunnel-url"
$bin = Join-Path $root "tools\cloudflared\cloudflared.exe"

function Test-ApiUp {
  try {
    $r = Invoke-WebRequest -Uri "http://127.0.0.1:3000/health" -UseBasicParsing -TimeoutSec 3
    return $r.StatusCode -eq 200
  } catch { return $false }
}

if (-not $DeployOnly) {
  if (-not (Test-ApiUp)) {
    Write-Host "API 3000-de yoxdur — arxa planda basladilir..."
    Start-Process -FilePath "cmd.exe" -ArgumentList "/c cd /d `"$apiDir`" && npm run dev" -WindowStyle Minimized
    $tries = 0
    while (-not (Test-ApiUp) -and $tries -lt 30) {
      Start-Sleep -Seconds 2
      $tries++
    }
    if (-not (Test-ApiUp)) { throw "API baslamadi (apps/api -> npm run dev)" }
    Write-Host "API hazirdir: http://127.0.0.1:3000/health"
  }

  if (-not $TunnelUrl -and (Test-Path $urlFile)) {
    $TunnelUrl = (Get-Content $urlFile -Raw).Trim()
    Write-Host "Kohne tunnel URL: $TunnelUrl (yenisi ucun tunnel-i yeniden acin)"
  }

  if (-not $TunnelUrl) {
    if (-not (Test-Path $bin)) { & (Join-Path $root "scripts\tunnel-quick.ps1"); exit 0 }
    Write-Host "Tunnel acilir — cixan https://....trycloudflare.com linkini kopyalayin."
    Write-Host "Sonra: .\scripts\cloudflare-api.ps1 -TunnelUrl 'https://....trycloudflare.com' -DeployOnly"
    Start-Process -FilePath $bin -ArgumentList "tunnel --url http://127.0.0.1:3000" -NoNewWindow -RedirectStandardOutput $urlFile
    Write-Host "Tunnel log: $urlFile"
    exit 0
  }

  $TunnelUrl = $TunnelUrl.TrimEnd("/")
  Set-Content -Path $urlFile -Value $TunnelUrl -Encoding utf8
}

if ($TunnelUrl) {
  $TunnelUrl = $TunnelUrl.TrimEnd("/")
  $env:CLOUDFLARE_ACCOUNT_ID = "14b30070f8d9a8852788875f725fa21c"
  Push-Location $cfDir
  try {
    if ($env:CLOUDFLARE_API_TOKEN) {
      Write-Host "wrangler secret + deploy..."
      $TunnelUrl | npx wrangler secret put API_ORIGIN --name texnofood 2>&1
      npx wrangler deploy 2>&1
      Write-Host "OK: https://texnofood.enverqarazade29.workers.dev/health"
    } else {
      Write-Host ""
      Write-Host "=== CLOUDFLARE_API_TOKEN yoxdur — Dashboard ile ==="
      Write-Host "1. Workers -> texnofood -> Quick edit"
      Write-Host "   Fayl: cloudflare\texfood-proxy\dashboard-worker.js"
      Write-Host "2. Settings -> Variables -> Add -> Secret: API_ORIGIN = $TunnelUrl"
      Write-Host "3. Deploy"
      Write-Host ""
      Write-Host "və ya token yaradib:"
      Write-Host '  $env:CLOUDFLARE_API_TOKEN="..."'
      Write-Host "  .\scripts\cloudflare-api.ps1 -TunnelUrl '$TunnelUrl' -DeployOnly"
    }
  } finally { Pop-Location }
}