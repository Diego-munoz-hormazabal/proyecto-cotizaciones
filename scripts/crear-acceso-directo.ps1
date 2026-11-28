# Crea el acceso directo "Cotizador" en el escritorio.
# Uso:  powershell -ExecutionPolicy Bypass -File scripts\crear-acceso-directo.ps1
$proyecto = Split-Path -Parent $PSScriptRoot
$escritorio = [Environment]::GetFolderPath('Desktop')
$ruta = Join-Path $escritorio 'Cotizador.lnk'

$sh = New-Object -ComObject WScript.Shell
$lnk = $sh.CreateShortcut($ruta)
$lnk.TargetPath = Join-Path $env:WINDIR 'System32\wscript.exe'
$lnk.Arguments = '"' + (Join-Path $proyecto 'iniciar.vbs') + '"'
$lnk.WorkingDirectory = $proyecto
$lnk.IconLocation = (Join-Path $proyecto 'assets\icono.ico') + ',0'
$lnk.Description = 'Abrir el Cotizador (local)'
$lnk.Save()
Write-Host "Acceso directo creado: $ruta"
