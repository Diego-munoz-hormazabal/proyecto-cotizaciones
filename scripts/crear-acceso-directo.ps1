# Crea el acceso directo "AgroCosecha Cotizaciones" en el escritorio (abre la app de escritorio).
# Uso:  npm run acceso-directo
$proyecto = Split-Path -Parent $PSScriptRoot
$electron = Join-Path $proyecto 'node_modules\electron\dist\electron.exe'
if (-not (Test-Path $electron)) {
  Write-Host "Falta Electron. Ejecuta primero: npm install" -ForegroundColor Red
  exit 1
}
$escritorio = [Environment]::GetFolderPath('Desktop')
$ruta = Join-Path $escritorio 'AgroCosecha Cotizaciones.lnk'

# Quita el acceso directo con el nombre anterior, si existe
$anterior = Join-Path $escritorio 'Cotizador.lnk'
if (Test-Path $anterior) { Remove-Item $anterior }

$sh = New-Object -ComObject WScript.Shell
$lnk = $sh.CreateShortcut($ruta)
$lnk.TargetPath = $electron
$lnk.Arguments = '"' + $proyecto + '"'
$lnk.WorkingDirectory = $proyecto
$lnk.IconLocation = (Join-Path $proyecto 'assets\icono.ico') + ',0'
$lnk.Description = 'AgroCosecha - Cotizaciones'
$lnk.Save()
Write-Host "Acceso directo creado: $ruta"
