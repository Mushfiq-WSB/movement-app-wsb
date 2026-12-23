// Generates the PWA icons (PNG) at build time, no dependencies.
import { writeFileSync, mkdirSync } from "node:fs";
import { deflateSync } from "node:zlib";

const crcTable = Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});
const crc32 = (buf) => {
  let c = 0xffffffff;
  for (const b of buf) c = crcTable[(c ^ b) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
};
const chunk = (type, data) => {
  const len = Buffer.alloc(4); len.writeUInt32BE(data.length);
  const td = Buffer.concat([Buffer.from(type), data]);
  const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(td));
  return Buffer.concat([len, td, crc]);
};

function icon(size, { rounded = true, pad = 0 } = {}) {
  const px = Buffer.alloc(size * size * 4);
  const set = (x, y, [r, g, b, a = 255]) => {
    if (x < 0 || y < 0 || x >= size || y >= size) return;
    const i = (y * size + x) * 4; px[i] = r; px[i + 1] = g; px[i + 2] = b; px[i + 3] = a;
  };
  const inRound = (x, y, x0, y0, x1, y1, r) => {
    if (x < x0 || x > x1 || y < y0 || y > y1) return false;
    const cx = x < x0 + r ? x0 + r : x > x1 - r ? x1 - r : x;
    const cy = y < y0 + r ? y0 + r : y > y1 - r ? y1 - r : y;
    return (x - cx) ** 2 + (y - cy) ** 2 <= r * r;
  };
  const rect = (x0, y0, x1, y1, r, col) => {
    for (let y = Math.floor(y0); y <= y1; y++)
      for (let x = Math.floor(x0); x <= x1; x++) if (inRound(x, y, x0, y0, x1, y1, r)) set(x, y, col);
  };
  const BLUE = [11, 74, 139], WHITE = [255, 255, 255], LIGHT = [22, 119, 210], GREEN = [15, 157, 88], GREY = [148, 163, 184];
  rect(0, 0, size - 1, size - 1, rounded ? size * 0.22 : 0, BLUE);
  const s = size * (1 - 2 * pad), o = size * pad;
  const cw = s * 0.46, ch = s * 0.56, x0 = o + (s - cw) / 2, y0 = o + s * 0.24;
  rect(x0, y0, x0 + cw, y0 + ch, s * 0.05, WHITE);
  rect(x0 + cw * 0.3, y0 - s * 0.05, x0 + cw * 0.7, y0 + s * 0.05, s * 0.025, LIGHT);
  const t = Math.max(2, s * 0.03);
  for (let i = 0; i < 3; i++) {
    const yy = y0 + ch * (0.3 + 0.22 * i);
    rect(x0 + cw * 0.16, yy - t / 2, x0 + cw * 0.36, yy + t / 2, t / 2, GREEN);
    rect(x0 + cw * 0.48, yy - t / 2, x0 + cw * 0.84, yy + t / 2, t / 2, GREY);
  }
  const raw = Buffer.alloc((size * 4 + 1) * size);
  for (let y = 0; y < size; y++) px.copy(raw, y * (size * 4 + 1) + 1, y * size * 4, (y + 1) * size * 4);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0); ihdr.writeUInt32BE(size, 4); ihdr[8] = 8; ihdr[9] = 6;
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk("IHDR", ihdr), chunk("IDAT", deflateSync(raw)), chunk("IEND", Buffer.alloc(0)),
  ]);
}

mkdirSync("public", { recursive: true });
writeFileSync("public/icon-192.png", icon(192));
writeFileSync("public/icon-512.png", icon(512));
writeFileSync("public/icon-maskable-512.png", icon(512, { rounded: false, pad: 0.1 }));
console.log("icons generated");
