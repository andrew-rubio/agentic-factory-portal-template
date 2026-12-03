<#
.SYNOPSIS
  Builds the Agentic Factory portal prototype and deploys it to Azure Container Apps.

.DESCRIPTION
  Creates (or reuses) a resource group, an Azure Container Registry, a Container Apps environment and a container app
  with external HTTPS ingress. The image is built in the registry with `az acr build`, so Docker is not required locally.
  The app pulls the image with a user-assigned managed identity (AcrPull), not a registry password.
  Re-run the script to publish a new version: it builds a new image tag and updates the app.

.EXAMPLE
  ./deploy.ps1 -AcrName agenticfactorydemo123
  ./deploy.ps1 -AcrName agenticfactorydemo123 -ResourceGroup rg-agentic-factory-demo -Location uksouth

.NOTES
  Prerequisites: Azure CLI (`az`), signed in with `az login`, Contributor plus User Access Administrator (or Owner)
  on the subscription or resource group. -AcrName must be globally unique: 5-50 lowercase letters and digits.
  The site is public by default. To restrict it to your organisation, open the container app in the Azure portal and add
  Microsoft Entra sign-in under Authentication (require authentication; redirect to the login page).
#>
[CmdletBinding()]
param(
  [Parameter(Mandatory)]
  [ValidateScript({ if ($_ -cmatch '^[a-z0-9]{5,50}$') { $true } else { throw "AcrName must be 5-50 lowercase letters and digits only (no hyphens or capitals). Example: agenticfactorydemo123" } })]
  [string]$AcrName,
  [string]$ResourceGroup = 'rg-agentic-factory-demo',
  [string]$Location = 'uksouth',
  [string]$EnvironmentName = 'cae-agentic-factory',
  [string]$AppName = 'agentic-factory-portal',
  [string]$IdentityName = 'id-agentic-factory-portal',
  [string]$ImageName = 'agent-factory-portal',
  [string]$Tag = (Get-Date -Format 'yyyyMMdd-HHmmss')
)

$ErrorActionPreference = 'Stop'
Set-StrictMode -Version Latest

function Invoke-Az {
  # Simple function on purpose: arguments such as -o and --query go straight to az, not to PowerShell parameter binding.
  $out = & az @args
  if ($LASTEXITCODE -ne 0) { throw "az $($args -join ' ') failed (exit $LASTEXITCODE)" }
  $out
}

Write-Host '== Checking Azure CLI sign-in'
$account = Invoke-Az account show --query '{name:name, id:id}' -o json | ConvertFrom-Json
Write-Host "Subscription: $($account.name) ($($account.id))"

Write-Host '== Preparing Azure CLI and resource providers'
Invoke-Az extension add --name containerapp --upgrade --only-show-errors | Out-Null
Invoke-Az provider register --namespace Microsoft.App --wait | Out-Null
Invoke-Az provider register --namespace Microsoft.OperationalInsights --wait | Out-Null

Write-Host "== Resource group $ResourceGroup ($Location)"
Invoke-Az group create --name $ResourceGroup --location $Location --only-show-errors | Out-Null

Write-Host "== Container registry $AcrName"
Invoke-Az acr create --name $AcrName --resource-group $ResourceGroup --location $Location --sku Basic --admin-enabled false --only-show-errors | Out-Null
$acrId = Invoke-Az acr show --name $AcrName --resource-group $ResourceGroup --query id -o tsv
$acrServer = Invoke-Az acr show --name $AcrName --resource-group $ResourceGroup --query loginServer -o tsv

Write-Host "== Building image ${ImageName}:$Tag in the registry"
Invoke-Az acr build --registry $AcrName --image "${ImageName}:$Tag" --file Dockerfile $PSScriptRoot

Write-Host "== Managed identity $IdentityName (AcrPull on the registry)"
Invoke-Az identity create --name $IdentityName --resource-group $ResourceGroup --location $Location --only-show-errors | Out-Null
$identityId = Invoke-Az identity show --name $IdentityName --resource-group $ResourceGroup --query id -o tsv
$principalId = Invoke-Az identity show --name $IdentityName --resource-group $ResourceGroup --query principalId -o tsv
Invoke-Az role assignment create --assignee-object-id $principalId --assignee-principal-type ServicePrincipal --role AcrPull --scope $acrId --only-show-errors | Out-Null
Write-Host 'Waiting 30 s for the role assignment to propagate'
Start-Sleep -Seconds 30

Write-Host "== Container Apps environment $EnvironmentName"
Invoke-Az containerapp env create --name $EnvironmentName --resource-group $ResourceGroup --location $Location --only-show-errors | Out-Null

$image = "$acrServer/${ImageName}:$Tag"
$exists = $null
try { $exists = & az containerapp show --name $AppName --resource-group $ResourceGroup --query name -o tsv 2>$null } catch { $exists = $null }
if ($LASTEXITCODE -ne 0) { $exists = $null }
if ($exists) {
  Write-Host "== Updating container app $AppName to $image"
  Invoke-Az containerapp update --name $AppName --resource-group $ResourceGroup --image $image --only-show-errors | Out-Null
} else {
  Write-Host "== Creating container app $AppName"
  Invoke-Az containerapp create --name $AppName --resource-group $ResourceGroup --environment $EnvironmentName `
    --image $image --target-port 8080 --ingress external `
    --user-assigned $identityId --registry-server $acrServer --registry-identity $identityId `
    --cpu 0.25 --memory 0.5Gi --min-replicas 0 --max-replicas 3 --only-show-errors | Out-Null
}

$fqdn = Invoke-Az containerapp show --name $AppName --resource-group $ResourceGroup --query properties.configuration.ingress.fqdn -o tsv
Write-Host ''
Write-Host "Deployed: https://$fqdn" -ForegroundColor Green
Write-Host 'Note: scale-to-zero means the first request after idle can take a few seconds. The site is public until you add Entra sign-in.'
