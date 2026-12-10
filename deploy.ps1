<#
.SYNOPSIS
  Deploys the Agentic Factory portal template to Azure Static Web Apps.

.DESCRIPTION
  Creates (or reuses) a resource group and an Azure Static Web App (Free tier by default), stages only the static
  site files (index.html, src/, assets/, vendor/, staticwebapp.config.json), and publishes them via the Azure Static
  Web Apps CLI. No container, NGINX, Docker, or Azure Container Registry is required.

.EXAMPLE
  ./deploy.ps1
  ./deploy.ps1 -AppName swa-agentic-factory-portal -ResourceGroup rg-agentic-factory-demo -Location westeurope

.NOTES
  Prerequisites: Azure CLI (`az`, signed in with `az login`) and Node.js (`npx`).
  Valid SWA locations include: westeurope, eastus2, centralus, westus2, eastasia.
#>
[CmdletBinding()]
param(
  [string]$AppName = 'swa-agentic-factory-portal',
  [string]$ResourceGroup = 'rg-agentic-factory-demo',
  [string]$Location = 'eastus2',
  [ValidateSet('Free', 'Standard')][string]$Sku = 'Free'
)

$ErrorActionPreference = 'Stop'
Set-StrictMode -Version Latest

function Invoke-Az {
  $out = & az @args
  if ($LASTEXITCODE -ne 0) { throw "az $($args -join ' ') failed (exit $LASTEXITCODE)" }
  $out
}

Write-Host '== Checking Azure CLI sign-in'
$account = Invoke-Az account show --query '{name:name, id:id}' -o json | ConvertFrom-Json
Write-Host "Subscription: $($account.name) ($($account.id))"

Write-Host '== Ensuring Microsoft.Web resource provider is registered'
Invoke-Az provider register --namespace Microsoft.Web --wait | Out-Null

$rgExists = (Invoke-Az group exists --name $ResourceGroup -o tsv)
if ($rgExists -ne 'true') {
  Write-Host "== Creating resource group $ResourceGroup ($Location)"
  Invoke-Az group create --name $ResourceGroup --location $Location --only-show-errors | Out-Null
} else {
  Write-Host "== Reusing resource group $ResourceGroup"
}

$exists = $null
try { $exists = & az staticwebapp show --name $AppName --resource-group $ResourceGroup --query name -o tsv 2>$null } catch { $exists = $null }
if ($LASTEXITCODE -ne 0) { $exists = $null }

if (-not $exists) {
  Write-Host "== Creating Azure Static Web App $AppName ($Sku, $Location)"
  Invoke-Az staticwebapp create --name $AppName --resource-group $ResourceGroup --location $Location --sku $Sku --only-show-errors | Out-Null
} else {
  Write-Host "== Reusing Azure Static Web App $AppName"
}

$token = Invoke-Az staticwebapp secrets list --name $AppName --resource-group $ResourceGroup --query properties.apiKey -o tsv
$hostname = Invoke-Az staticwebapp show --name $AppName --resource-group $ResourceGroup --query defaultHostname -o tsv

$stage = Join-Path ([System.IO.Path]::GetTempPath()) ("swa-stage-" + [Guid]::NewGuid().ToString('N').Substring(0, 8))
New-Item -ItemType Directory -Path $stage -Force | Out-Null
try {
  Copy-Item -Path (Join-Path $PSScriptRoot 'index.html') -Destination $stage
  Copy-Item -Path (Join-Path $PSScriptRoot 'staticwebapp.config.json') -Destination $stage
  foreach ($dir in 'src', 'assets', 'vendor') {
    Copy-Item -Path (Join-Path $PSScriptRoot $dir) -Destination (Join-Path $stage $dir) -Recurse
  }

  Write-Host "== Deploying static site to $AppName"
  & npx --yes @azure/static-web-apps-cli deploy $stage --deployment-token $token --env production --no-use-keychain
  if ($LASTEXITCODE -ne 0) { throw "SWA deploy failed (exit $LASTEXITCODE)" }
} finally {
  Remove-Item -Path $stage -Recurse -Force -ErrorAction SilentlyContinue
}

Write-Host ''
Write-Host "Deployed: https://$hostname" -ForegroundColor Green
Write-Host 'Note: fully managed by Azure Static Web Apps (no containers or OS/NGINX patching required).'
