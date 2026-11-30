# Windows build: needs Python 3 and Go. Output: dist\Spire Run Advisor vX\
$ErrorActionPreference = "Stop"
Set-Location $PSScriptRoot
$v = [regex]::Match((Get-Content web\app.js -Raw), 'const APP_VERSION = "([0-9.]+)"').Groups[1].Value
python tools\bundle.py
$name = "Spire Run Advisor v$v"
New-Item -ItemType Directory -Force "dist\$name" | Out-Null
Push-Location exe
go build -trimpath -ldflags "-X main.version=$v" -o "..\dist\$name\Spire Run Advisor.exe" .
Pop-Location
foreach ($f in "README.txt","SETUP-WITH-CLAUDE-CODE.md") { (Get-Content "exe\$f" -Raw).Replace("{{VERSION}}",$v) | Set-Content "dist\$name\$f" }
Write-Host "Built dist\$name"
