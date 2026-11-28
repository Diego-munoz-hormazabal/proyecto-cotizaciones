// Puente seguro entre la página y Electron
const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("escritorio", {
  guardarPDF: (nombre) => ipcRenderer.invoke("guardar-pdf", nombre),
});
