param(
    [string]$BaseUrl = "http://localhost/api",
    [string]$AdminEmail = "admin@erp-sirh.ma",
    [string]$AdminPassword = ""
)

$ErrorActionPreference = "Stop"

if (-not $AdminPassword) {
    if ($env:ADMIN_PASSWORD) {
        $AdminPassword = $env:ADMIN_PASSWORD
    } else {
        $envFile = Join-Path (Split-Path $PSScriptRoot -Parent) ".env"
        $AdminPassword = (Get-Content $envFile -ErrorAction SilentlyContinue | Where-Object { $_ -match "^ADMIN_PASSWORD=" }) -replace "^ADMIN_PASSWORD=", ""
    }
}
if (-not $AdminPassword) {
    $AdminPassword = Read-Host "Entrez le mot de passe de $AdminEmail"
}

function Invoke-ApiJson {
    param(
        [string]$Method,
        [string]$Uri,
        [hashtable]$Headers = @{},
        [object]$Body = $null
    )
    try {
        if ($null -ne $Body) {
            $json = $Body | ConvertTo-Json -Depth 5
            $bytes = [System.Text.Encoding]::UTF8.GetBytes($json)
            return Invoke-RestMethod -Method $Method -Uri $Uri -Headers $Headers -ContentType "application/json; charset=utf-8" -Body $bytes
        } else {
            return Invoke-RestMethod -Method $Method -Uri $Uri -Headers $Headers
        }
    } catch {
        $respBody = ""
        if ($_.Exception.Response) {
            $reader = New-Object System.IO.StreamReader($_.Exception.Response.GetResponseStream())
            $respBody = $reader.ReadToEnd()
        }
        Write-Host "Erreur HTTP sur $Method $Uri : $respBody" -ForegroundColor Red
        throw
    }
}

function Assert-True($condition, $label) {
    if ($condition) {
        Write-Host "[PASS] $label" -ForegroundColor Green
    } else {
        Write-Host "[FAIL] $label" -ForegroundColor Red
        throw "Échec du test E2E : $label"
    }
}

Write-Host "=== Démarrage des tests End-to-End API ERP · SIRH ===" -ForegroundColor Cyan

# 1. Authentification Admin
$auth = Invoke-ApiJson -Method "Post" -Uri "$BaseUrl/auth/login" -Body @{ email = $AdminEmail; password = $AdminPassword }
Assert-True (-not [string]::IsNullOrWhiteSpace($auth.token)) "1. Authentification JWT Admin"
$headers = @{ Authorization = "Bearer $($auth.token)" }

# 2. Référentiel Départements & Création d'un Poste
$depts = Invoke-ApiJson -Method "Get" -Uri "$BaseUrl/departments" -Headers $headers
Assert-True ($depts.Count -ge 1) "2a. Chargement des départements ($($depts.Count) trouvés)"
$itDept = ($depts | Where-Object { $_.code -eq "IT" } | Select-Object -First 1)
if (-not $itDept) { $itDept = $depts[0] }

$posCode = "DEV-E2E-$(Get-Random -Minimum 100 -Maximum 999)"
$position = Invoke-ApiJson -Method "Post" -Uri "$BaseUrl/positions" -Headers $headers -Body @{
    code = $posCode
    title = "Ingénieur Full-Stack E2E"
    departmentId = $itDept.id
    minSalary = 10000
    maxSalary = 20000
}
Assert-True ($position.id -gt 0) "2b. Création poste '$($position.title)'"

# 3. Création d'un Employé
$rand = Get-Random -Minimum 1000 -Maximum 9999
$employee = Invoke-ApiJson -Method "Post" -Uri "$BaseUrl/employees" -Headers $headers -Body @{
    matricule = "EMP-E2E-$rand"
    firstName = "Youssef"
    lastName = "Benali"
    workEmail = "youssef.e2e.$rand@erp-sirh.ma"
    phone = "0661000000"
    hireDate = (Get-Date).ToString("yyyy-MM-dd")
    departmentId = $itDept.id
    positionId = $position.id
    cnssNumber = "123456789"
}
Assert-True ($employee.id -gt 0) "3. Création employé $($employee.matricule)"

# 4. Création d'un Contrat CDI actif
$contract = Invoke-ApiJson -Method "Post" -Uri "$BaseUrl/contracts" -Headers $headers -Body @{
    employeeId = $employee.id
    contractType = "CDI"
    startDate = (Get-Date).ToString("yyyy-MM-dd")
    baseSalary = 15000
    workingHoursPerWeek = 44
    status = "ACTIVE"
}
Assert-True ($contract.status -eq "ACTIVE") "4. Création contrat CDI (15 000 MAD)"

# 5. Pointage Entrée & Sortie
$attIn = Invoke-ApiJson -Method "Post" -Uri "$BaseUrl/attendances/check-in" -Headers $headers -Body @{
    employeeId = $employee.id
    status = "PRESENT"
    note = "Test E2E"
}
Assert-True ($null -ne $attIn.checkIn) "5a. Pointage d'entrée enregistré ($($attIn.checkIn))"

$attOut = Invoke-ApiJson -Method "Post" -Uri "$BaseUrl/attendances/check-out" -Headers $headers -Body @{
    employeeId = $employee.id
}
Assert-True ($null -ne $attOut.checkOut) "5b. Pointage de sortie enregistré ($($attOut.checkOut))"

# 6. Demande de Congé + Circuit Approbation Manager -> RH
$leaveTypes = Invoke-ApiJson -Method "Get" -Uri "$BaseUrl/leaves/types" -Headers $headers
$leave = Invoke-ApiJson -Method "Post" -Uri "$BaseUrl/leaves" -Headers $headers -Body @{
    employeeId = $employee.id
    leaveTypeId = $leaveTypes[0].id
    startDate = (Get-Date).AddDays(10).ToString("yyyy-MM-dd")
    endDate = (Get-Date).AddDays(11).ToString("yyyy-MM-dd")
    totalDays = 2
    reason = "Test E2E"
}
Assert-True ($leave.status -eq "PENDING") "6a. Dépôt demande de congé (PENDING)"

$decision = @{ approved = $true; comment = "OK E2E" }
$leaveMgr = Invoke-ApiJson -Method "Patch" -Uri "$BaseUrl/leaves/$($leave.id)/manager-review" -Headers $headers -Body $decision
Assert-True ($leaveMgr.status -eq "APPROVED_BY_MANAGER") "6b. Validation Manager"

$leaveHr = Invoke-ApiJson -Method "Patch" -Uri "$BaseUrl/leaves/$($leave.id)/hr-approve" -Headers $headers -Body $decision
Assert-True ($leaveHr.status -eq "APPROVED") "6c. Validation finale RH & déduction solde"

# 7. Cycle Paie complet (DRAFT -> VALIDATED -> PAID) + Export PDF + Blocage transition illégale
$month = (Get-Date).Month
$year = (Get-Date).Year
$payslip = Invoke-ApiJson -Method "Post" -Uri "$BaseUrl/payslips/generate" -Headers $headers -Body @{
    employeeId = $employee.id
    periodMonth = $month
    periodYear = $year
    bonuses = 1000
    overtimePay = 500
    otherDeductions = 0
}
Assert-True ($payslip.status -eq "DRAFT" -and $payslip.netSalary -gt 0) "7a. Génération bulletin DRAFT (Net = $($payslip.netSalary) MAD)"

$blockedDirectPaid = $false
try {
    Invoke-RestMethod -Method Patch -Uri "$BaseUrl/payslips/$($payslip.id)/status?status=PAID" -Headers $headers | Out-Null
} catch {
    $blockedDirectPaid = $true
}
Assert-True $blockedDirectPaid "7b. Sécurité workflow : passage direct DRAFT -> PAID bloqué"

$payslipVal = Invoke-ApiJson -Method "Patch" -Uri "$BaseUrl/payslips/$($payslip.id)/status?status=VALIDATED" -Headers $headers
Assert-True ($payslipVal.status -eq "VALIDATED") "7c. Validation bulletin (VALIDATED)"

$payslipPaid = Invoke-ApiJson -Method "Patch" -Uri "$BaseUrl/payslips/$($payslip.id)/status?status=PAID" -Headers $headers
Assert-True ($payslipPaid.status -eq "PAID") "7d. Paiement bulletin (PAID)"

$pdfOut = Join-Path $env:TEMP "test-payslip-$($payslip.id).pdf"
Invoke-WebRequest -Uri "$BaseUrl/payslips/$($payslip.id)/pdf" -Headers $headers -OutFile $pdfOut
Assert-True ((Get-Item $pdfOut).Length -gt 1000) "7e. Export PDF bulletin ($((Get-Item $pdfOut).Length) octets)"
Remove-Item $pdfOut -Force

# 8. Endpoints /me sans 404
$myTrainings = Invoke-ApiJson -Method "Get" -Uri "$BaseUrl/trainings/me" -Headers $headers
Assert-True ($null -ne $myTrainings) "8. Endpoint /api/trainings/me répond 200 OK"

Write-Host "`n=== TOUS LES TESTS END-TO-END SONT PASSÉS AVEC SUCCÈS ===" -ForegroundColor Green