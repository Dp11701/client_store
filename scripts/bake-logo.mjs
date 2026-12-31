// Builds the swan mark and the browser icons from the artwork in
// src/assets/brand/swan-source.png (white line drawing on a transparent ground).
//
//   node scripts/bake-logo.mjs
//
// - src/assets/brand/swan.png : the swan alone, in the ink colour, for light pages
// - src/app/icon.png, src/app/apple-icon.png : the swan on the page colour
// The drawing is cropped to the swan; the small corner sparkle in the source is left out.
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const sharp = createRequire(require.resolve('next/package.json'))('sharp');
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SRC = path.join(root, 'src/assets/brand/swan-source.png');
const INK = '#131313';
const PAGE = '#ecebe8';

const { data, info } = await sharp(SRC).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
// Bounding box of the swan: everything opaque except the bottom-right corner.
let x0 = info.width, y0 = info.height, x1 = 0, y1 = 0;
for (let y = 0; y < info.height; y++) {
  for (let x = 0; x < info.width; x++) {
    if (x > info.width * 0.82 && y > info.height * 0.82) continue;
    if (data[(y * info.width + x) * 4 + 3] > 40) {
      if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
    }
  }
}
const pad = 6;
const box = { left: x0 - pad, top: y0 - pad, width: x1 - x0 + 1 + pad * 2, height: y1 - y0 + 1 + pad * 2 };
// Ink-coloured pixels with the source's transparency, minus the corner sparkle.
const [ir, ig, ib] = [1, 3, 5].map((k) => parseInt(INK.slice(k, k + 2), 16));
const rgba = Buffer.alloc(box.width * box.height * 4);
for (let y = 0; y < box.height; y++) {
  for (let x = 0; x < box.width; x++) {
    const sx = box.left + x;
    const sy = box.top + y;
    const corner = sx > info.width * 0.82 && sy > info.height * 0.82;
    const o = (y * box.width + x) * 4;
    rgba[o] = ir;
    rgba[o + 1] = ig;
    rgba[o + 2] = ib;
    rgba[o + 3] = corner ? 0 : data[(sy * info.width + sx) * 4 + 3];
  }
}
const ink = await sharp(rgba, { raw: { width: box.width, height: box.height, channels: 4 } }).png().toBuffer();

const mark = await sharp(ink).resize({ height: 192 }).png({ compressionLevel: 9 }).toBuffer();
await sharp(mark).toFile(path.join(root, 'src/assets/brand/swan.png'));
const m = await sharp(mark).metadata();

async function icon(size, file) {
  const inner = await sharp(ink).resize({ width: Math.round(size * 0.74), height: Math.round(size * 0.74), fit: 'inside' }).toBuffer();
  await sharp({ create: { width: size, height: size, channels: 4, background: PAGE } })
    .composite([{ input: inner, gravity: 'centre' }])
    .png({ compressionLevel: 9 })
    .toFile(path.join(root, file));
}
await icon(256, 'src/app/icon.png');
await icon(180, 'src/app/apple-icon.png');
console.log(`swan box ${box.width}x${box.height} at ${box.left},${box.top}; swan.png ${m.width}x${m.height}`);
