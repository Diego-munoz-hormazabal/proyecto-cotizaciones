// Genera assets/icono.ico (documento de cotización) sin dependencias.
// Uso: node scripts/generar-icono.js
const fs = require("fs");
const path = require("path");
const zlib = require("zlib");

const AZUL = [20, 40, 75], ROJO = [227, 38, 47], BLANCO = [255, 255, 255], GRIS = [150, 160, 175];

// Devuelve el color de un punto (u,v en 0..1) o null si es transparente
function pintar(u, v) {
  const r = 0.18; // fondo: cuadrado redondeado
  const dx = Math.max(Math.abs(u - 0.5) - (0.5 - r), 0);
  const dy = Math.max(Math.abs(v - 0.5) - (0.5 - r), 0);
  if (dx * dx + dy * dy > r * r) return null;

  // hoja blanca con esquina doblada
  const x0 = 0.24, x1 = 0.76, y0 = 0.14, y1 = 0.86, dob = 0.14;
  if (u >= x0 && u <= x1 && v >= y0 && v <= y1) {
    if (u > x1 - dob && v < y0 + dob) {
      if (u - (x1 - dob) > v - y0) return AZUL; // corte de la esquina
      return [205, 212, 222]; // doblez
    }
    // líneas de texto
    const lineas = [0.34, 0.43, 0.52];
    for (const ly of lineas) if (Math.abs(v - ly) < 0.022 && u > x0 + 0.07 && u < x1 - 0.07) return GRIS;
    // barra de total
    if (v > 0.64 && v < 0.75 && u > x0 + 0.07 && u < x1 - 0.07) return u > 0.5 ? ROJO : AZUL;
    return BLANCO;
  }
  return AZUL;
}

function png(size) {
  const SS = 4; // supermuestreo para bordes suaves
  const raw = Buffer.alloc(size * (size * 4 + 1));
  for (let y = 0; y < size; y++) {
    raw[y * (size * 4 + 1)] = 0;
    for (let x = 0; x < size; x++) {
      let r = 0, g = 0, b = 0, a = 0;
      for (let sy = 0; sy < SS; sy++)
        for (let sx = 0; sx < SS; sx++) {
          const c = pintar((x + (sx + 0.5) / SS) / size, (y + (sy + 0.5) / SS) / size);
          if (c) { r += c[0]; g += c[1]; b += c[2]; a++; }
        }
      const o = y * (size * 4 + 1) + 1 + x * 4;
      const n = SS * SS;
      raw[o] = a ? r / a : 0; raw[o + 1] = a ? g / a : 0; raw[o + 2] = a ? b / a : 0; raw[o + 3] = (a / n) * 255;
    }
  }
  const crcTable = Array.from({ length: 256 }, (_, n) => {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    return c >>> 0;
  });
  const crc = (buf) => {
    let c = 0xffffffff;
    for (const byte of buf) c = crcTable[(c ^ byte) & 0xff] ^ (c >>> 8);
    return (c ^ 0xffffffff) >>> 0;
  };
  const chunk = (type, data) => {
    const len = Buffer.alloc(4); len.writeUInt32BE(data.length);
    const td = Buffer.concat([Buffer.from(type), data]);
    const c = Buffer.alloc(4); c.writeUInt32BE(crc(td));
    return Buffer.concat([len, td, c]);
  };
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0); ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8; ihdr[9] = 6; // 8 bits, RGBA
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk("IHDR", ihdr), chunk("IDAT", zlib.deflateSync(raw)), chunk("IEND", Buffer.alloc(0)),
  ]);
}

const tamaños = [16, 24, 32, 48, 64, 128, 256];
const imgs = tamaños.map(png);
const header = Buffer.alloc(6);
header.writeUInt16LE(0, 0); header.writeUInt16LE(1, 2); header.writeUInt16LE(imgs.length, 4);
let offset = 6 + 16 * imgs.length;
const dir = imgs.map((img, i) => {
  const e = Buffer.alloc(16);
  const s = tamaños[i];
  e[0] = s === 256 ? 0 : s; e[1] = s === 256 ? 0 : s;
  e.writeUInt16LE(1, 4); e.writeUInt16LE(32, 6);
  e.writeUInt32LE(img.length, 8); e.writeUInt32LE(offset, 12);
  offset += img.length;
  return e;
});
const out = path.join(__dirname, "..", "assets", "icono.ico");
fs.writeFileSync(out, Buffer.concat([header, ...dir, ...imgs]));
fs.writeFileSync(path.join(__dirname, "..", "assets", "icono.png"), imgs[imgs.length - 1]);
console.log("Ícono generado:", out);
