// Genera el ícono de la app (assets/icono.ico y assets/icono.png) a partir del logo:
// el cuadro "AC" de AgroCosecha con una insignia de documento (cotización).
// Uso: npm run icono
const { app, BrowserWindow } = require("electron");
const fs = require("fs");
const path = require("path");

const RAIZ = path.join(__dirname, "..");
const LOGO = path.join(RAIZ, "assets", "logo.png");
const TAMAÑOS = [16, 24, 32, 48, 64, 128, 256];

// Se ejecuta dentro de la página: dibuja el ícono en cada tamaño y devuelve PNG en base64
const DIBUJAR = (logoDataUrl, tamaños) => `(async () => {
  const img = new Image();
  img.src = ${JSON.stringify(logoDataUrl)};
  await img.decode();

  // Busca los bordes del cuadro "AC" (parte izquierda del logo)
  const c0 = document.createElement("canvas");
  c0.width = img.width; c0.height = img.height;
  const g0 = c0.getContext("2d");
  g0.drawImage(img, 0, 0);
  const datos = g0.getImageData(0, 0, img.width, img.height).data;
  const opaco = (x, y) => datos[(y * img.width + x) * 4 + 3] > 128;
  let x1 = 0;
  for (let x = 0; x < img.width; x++) {
    let col = false;
    for (let y = 0; y < img.height; y++) if (opaco(x, y)) { col = true; break; }
    if (!col && x > 10) { x1 = x; break; }
  }
  let y0 = img.height, y1 = 0;
  for (let y = 0; y < img.height; y++) for (let x = 0; x < x1; x += 2) if (opaco(x, y)) { y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  const lado = Math.min(x1, y1 - y0 + 1);

  const out = {};
  for (const s of ${JSON.stringify(tamaños)}) {
    const c = document.createElement("canvas");
    c.width = c.height = s;
    const g = c.getContext("2d");
    g.imageSmoothingQuality = "high";
    // Cuadro AC con esquinas redondeadas
    const r = s * 0.16;
    g.save();
    g.beginPath(); g.roundRect(0, 0, s, s, r); g.clip();
    g.fillStyle = "#0b6638"; g.fillRect(0, 0, s, s);
    g.drawImage(img, 0, y0, lado, lado, 0, 0, s, s);
    g.restore();
    // Insignia de cotización (abajo a la derecha)
    if (s >= 24) {
      const b = s * 0.46, bx = s - b - s * 0.01, by = s - b - s * 0.01;
      g.fillStyle = "#ffffff";
      g.beginPath(); g.roundRect(bx - s * 0.03, by - s * 0.03, b + s * 0.04, b + s * 0.04, s * 0.1); g.fill();
      g.fillStyle = "#95c11f";
      g.beginPath(); g.roundRect(bx, by, b, b, s * 0.08); g.fill();
      // hoja blanca con líneas
      const hw = b * 0.5, hh = b * 0.62, hx = bx + (b - hw) / 2, hy = by + (b - hh) / 2;
      g.fillStyle = "#ffffff"; g.fillRect(hx, hy, hw, hh);
      g.fillStyle = "#0b6638";
      const lh = Math.max(1, hh * 0.09);
      for (let i = 0; i < 3; i++) g.fillRect(hx + hw * 0.18, hy + hh * (0.22 + i * 0.22), hw * (i === 2 ? 0.4 : 0.64), lh);
    }
    out[s] = c.toDataURL("image/png").split(",")[1];
  }
  return out;
})()`;

function ico(pngs) {
  const header = Buffer.alloc(6);
  header.writeUInt16LE(0, 0); header.writeUInt16LE(1, 2); header.writeUInt16LE(pngs.length, 4);
  let offset = 6 + 16 * pngs.length;
  const dir = pngs.map(({ s, buf }) => {
    const e = Buffer.alloc(16);
    e[0] = s === 256 ? 0 : s; e[1] = s === 256 ? 0 : s;
    e.writeUInt16LE(1, 4); e.writeUInt16LE(32, 6);
    e.writeUInt32LE(buf.length, 8); e.writeUInt32LE(offset, 12);
    offset += buf.length;
    return e;
  });
  return Buffer.concat([header, ...dir, ...pngs.map((p) => p.buf)]);
}

app.whenReady().then(async () => {
  const w = new BrowserWindow({ show: false });
  await w.loadURL("about:blank");
  const logo = "data:image/png;base64," + fs.readFileSync(LOGO).toString("base64");
  const res = await w.webContents.executeJavaScript(DIBUJAR(logo, TAMAÑOS));
  const pngs = TAMAÑOS.map((s) => ({ s, buf: Buffer.from(res[s], "base64") }));
  fs.writeFileSync(path.join(RAIZ, "assets", "icono.ico"), ico(pngs));
  fs.writeFileSync(path.join(RAIZ, "assets", "icono.png"), pngs[pngs.length - 1].buf);
  console.log("Ícono generado en assets/icono.ico");
  app.quit();
});
