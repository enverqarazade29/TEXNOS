# GitHub olmadan API deploy (Railway)
$ErrorActionPreference = "Stop"
$apiDir = Join-Path (Split-Path -Parent (Split-Path -Parent $MyInvocation.MyCommand.Path)) "apps\api"
Push-Location $apiDir
try {
  Write-Host "1) Brauzerde railway.app ile login..."
  npx @railway/cli login
  Write-Host ""
  Write-Host "2) Ilk defe: layihe yaradilir (init). Artiq varsa kec."
  npx @railway/cli init
  Write-Host ""
  Write-Host "3) Deploy (Dockerfile)..."
  npx @railway/cli up
  Write-Host ""
  Write-Host "Tamam. Dashboard -> Variables (.env deyerleri) -> Networking -> Generate Domain"
  Write-Host "Sonra Worker API_ORIGIN = Railway URL"
  Write-Host "Teferruat: docs\DEPLOY_ASAN.md"
} finally {
  Pop-Location
}