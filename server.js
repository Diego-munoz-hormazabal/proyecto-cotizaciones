// Servidor local mínimo (sin dependencias).
//   npm start            → levanta el servidor en http://localhost:5577
//   node server.js --abrir → además abre el navegador (lo usa el acceso directo)
// Si el servidor ya está corriendo, solo abre el navegador y termina.
const http = require("http");
const fs = require("fs");
const path = require("path");
const { exec } = require("child_process");

const PORT = process.env.PORT || 5577;
const URL = `http://localhost:${PORT}`;
const ROOT = __dirname;
const ABRIR = process.argv.includes("--abrir");
const TYPES = { ".html": "text/html", ".css": "text/css", ".js": "text/javascript", ".json": "application/json", ".png": "image/png", ".jpg": "image/jpeg", ".svg": "image/svg+xml", ".ico": "image/x-icon" };

const abrirNavegador = () => {
  if (!ABRIR) return;
  const cmd = process.platform === "win32" ? `start "" "${URL}"` : process.platform === "darwin" ? `open ${URL}` : `xdg-open ${URL}`;
  exec(cmd);
};

const server = http.createServer((req, res) => {
  let p = decodeURIComponent(req.url.split("?")[0]);
  if (p === "/") p = "/index.html";
  const file = path.join(ROOT, path.normalize(p));
  if (!file.startsWith(ROOT)) { res.writeHead(403); return res.end(); }
  fs.readFile(file, (err, data) => {
    if (err) { res.writeHead(404); return res.end("No encontrado"); }
    res.writeHead(200, { "Content-Type": (TYPES[path.extname(file)] || "application/octet-stream") + "; charset=utf-8", "Cache-Control": "no-cache" });
    res.end(data);
  });
});

server.on("error", (err) => {
  if (err.code === "EADDRINUSE") {
    // Ya hay un servidor corriendo: solo abrimos el navegador
    console.log(`El cotizador ya está corriendo en ${URL}`);
    abrirNavegador();
    setTimeout(() => process.exit(0), 1500);
  } else {
    console.error(err);
    process.exit(1);
  }
});

// Solo escucha en este computador (no accesible desde la red)
server.listen(PORT, "127.0.0.1", () => {
  console.log(`Cotizador en ${URL}`);
  abrirNavegador();
});
