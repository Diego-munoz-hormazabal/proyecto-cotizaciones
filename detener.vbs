' Detiene el servidor local del Cotizador (si está corriendo).
Option Explicit
Dim wmi, procs, p, n
Set wmi = GetObject("winmgmts:\.\root\cimv2")
Set procs = wmi.ExecQuery("SELECT * FROM Win32_Process WHERE Name='node.exe'")
n = 0
For Each p In procs
  If Not IsNull(p.CommandLine) Then
    If InStr(1, p.CommandLine, "server.js", 1) > 0 And InStr(1, p.CommandLine, "--abrir", 1) > 0 Then
      p.Terminate
      n = n + 1
    End If
  End If
Next
If n > 0 Then
  MsgBox "Cotizador detenido.", vbInformation, "Cotizador"
Else
  MsgBox "El Cotizador no estaba corriendo.", vbInformation, "Cotizador"
End If
