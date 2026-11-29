// Cotizador — app de escritorio (Electron). Todo funciona local, sin navegador ni servidor.
const { app, BrowserWindow, Menu, ipcMain, dialog, shell } = require("electron");
const path = require("path");
const fs = require("fs/promises");

// Carpeta de datos fija (%APPDATA%\cotizador): la app instalada y la versión del proyecto
// comparten las mismas cotizaciones guardadas.
app.setPath("userData", path.join(app.getPath("appData"), "cotizador"));

// Una sola instancia: si ya está abierta, la trae al frente
if (!app.requestSingleInstanceLock()) {
  app.quit();
} else {
  let win;

  app.on("second-instance", () => {
    if (!win) return;
    if (win.isMinimized()) win.restore();
    win.focus();
  });

  // Identificador propio: la barra de tareas de Windows muestra el ícono de la app
  if (process.platform === "win32") app.setAppUserModelId("cl.agrocosecha.cotizaciones");

  app.whenReady().then(() => {
    Menu.setApplicationMenu(null);
    win = new BrowserWindow({
      width: 1500,
      height: 950,
      minWidth: 900,
      minHeight: 600,
      title: "AgroCosecha · Cotizaciones",
      icon: path.join(__dirname, "assets", "icono.ico"),
      backgroundColor: "#eef1f5",
      show: false,
      webPreferences: {
        preload: path.join(__dirname, "preload.js"),
        contextIsolation: true,
        nodeIntegration: false,
        sandbox: true,
      },
    });
    win.once("ready-to-show", () => {
      win.maximize();
      win.show();
    });
    win.loadFile(path.join(__dirname, "index.html"));

    // Enlaces externos se abren fuera; la app nunca navega a otra página
    win.webContents.setWindowOpenHandler(({ url }) => {
      if (/^https?:/.test(url)) shell.openExternal(url);
      return { action: "deny" };
    });
    win.webContents.on("will-navigate", (e) => e.preventDefault());

    // Corrector ortográfico en español
    const ses = win.webContents.session;
    const idiomas = ses.availableSpellCheckerLanguages;
    const espanol = ["es-419", "es-ES", "es", "es-MX"].find((l) => idiomas.includes(l));
    if (espanol) ses.setSpellCheckerLanguages([espanol]);

    // Clic derecho: sugerencias de corrección + cortar/copiar/pegar
    win.webContents.on("context-menu", (e, p) => {
      const plantilla = [];
      if (p.misspelledWord) {
        const sug = p.dictionarySuggestions.slice(0, 5);
        if (sug.length) sug.forEach((s) => plantilla.push({ label: s, click: () => win.webContents.replaceMisspelling(s) }));
        else plantilla.push({ label: "Sin sugerencias", enabled: false });
        plantilla.push(
          { label: `Agregar "${p.misspelledWord}" al diccionario`,
            click: () => ses.addWordToSpellCheckerDictionary(p.misspelledWord) },
          { type: "separator" }
        );
      }
      if (p.isEditable) {
        plantilla.push(
          { label: "Cortar", role: "cut", enabled: p.editFlags.canCut },
          { label: "Copiar", role: "copy", enabled: p.editFlags.canCopy },
          { label: "Pegar", role: "paste", enabled: p.editFlags.canPaste },
          { type: "separator" },
          { label: "Seleccionar todo", role: "selectAll" }
        );
      } else if (p.selectionText.trim()) {
        plantilla.push({ label: "Copiar", role: "copy" });
      }
      if (plantilla.length) Menu.buildFromTemplate(plantilla).popup({ window: win });
    });

    // F12 abre herramientas de desarrollo, F5 recarga
    win.webContents.on("before-input-event", (e, input) => {
      if (input.type !== "keyDown") return;
      if (input.key === "F12") win.webContents.toggleDevTools();
      if (input.key === "F5") win.webContents.reload();
    });
  });

  app.on("window-all-closed", () => app.quit());

  // Guardar la cotización como PDF (tamaño carta, sin márgenes)
  ipcMain.handle("guardar-pdf", async (event, nombre) => {
    const w = BrowserWindow.fromWebContents(event.sender);
    const limpio = String(nombre || "Cotizacion").replace(/[\\/:*?"<>|]/g, "").slice(0, 150);
    const { canceled, filePath } = await dialog.showSaveDialog(w, {
      title: "Guardar cotización en PDF",
      defaultPath: path.join(app.getPath("documents"), `${limpio}.pdf`),
      filters: [{ name: "PDF", extensions: ["pdf"] }],
    });
    if (canceled || !filePath) return { ok: false };
    const pdf = await event.sender.printToPDF({
      pageSize: "Letter",
      printBackground: true,
      margins: { marginType: "none" },
      preferCSSPageSize: true,
    });
    await fs.writeFile(filePath, pdf);
    shell.openPath(filePath);
    return { ok: true, filePath };
  });
}
