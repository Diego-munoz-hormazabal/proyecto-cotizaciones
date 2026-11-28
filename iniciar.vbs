' Inicia el Cotizador: levanta el servidor local (oculto) y abre el navegador.
' Si ya estaba corriendo, solo abre el navegador.
Option Explicit
Dim sh, fso, dir
Set sh = CreateObject("WScript.Shell")
Set fso = CreateObject("Scripting.FileSystemObject")
dir = fso.GetParentFolderName(WScript.ScriptFullName)
sh.CurrentDirectory = dir

On Error Resume Next
sh.Run "node """ & dir & "\server.js"" --abrir", 0, False
If Err.Number <> 0 Then
  MsgBox "No se pudo iniciar el Cotizador." & vbCrLf & vbCrLf & _
         "Verifica que Node.js esté instalado (https://nodejs.org).", vbCritical, "Cotizador"
End If
