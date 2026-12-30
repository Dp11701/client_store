// Bakes the two decorative textures into static files, so the browser does not
// have to run filters or blend modes to draw them:
//
//   src/assets/home/studio-wall-baked.webp   the studio wall, already greyed,
//                                            multiplied onto the page colour
//   src/assets/texture/grain.png (+ -2x)     one seamless tile of paper grain
//
// Run after changing src/assets/home/studio-wall.jpg or --tn-bg-page:
//   node scripts/bake-textures.mjs
//
// sharp ships with Next; it is resolved from there instead of being a direct
// dependency.
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const requireFromNext = createRequire(createRequire(import.meta.url).resolve('next/package.json'));
const sharp = requireFromNext('sharp');

/** --tn-bg-page in globals.css */
const PAGE = [0xec, 0xeb, 0xe8];

async function bakeWall() {
  const src = path.join(root, 'src/assets/home/studio-wall.jpg');
  const { data, info } = await sharp(src).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const out = Buffer.alloc(info.width * info.height * 3);
  for (let i = 0, o = 0; i < data.length; i += info.channels, o += 3) {
    // Same maths the CSS used to do on every frame:
    // filter: grayscale(1) contrast(1.1), then mix-blend-mode: multiply onto
    // the page colour at opacity .92.
    const grey = (0.2126 * data[i] + 0.7152 * data[i + 1] + 0.0722 * data[i + 2]) / 255;
    const contrast = Math.min(1, Math.max(0, (grey - 0.5) * 1.1 + 0.5));
    const k = 0.08 + 0.92 * contrast;
    out[o] = Math.round(PAGE[0] * k);
    out[o + 1] = Math.round(PAGE[1] * k);
    out[o + 2] = Math.round(PAGE[2] * k);
  }
  const file = path.join(root, 'src/assets/home/studio-wall-baked.webp');
  await sharp(out, { raw: { width: info.width, height: info.height, channels: 3 } })
    .webp({ quality: 80, effort: 6, smartSubsample: true })
    .toFile(file);
  return file;
}

/** The grain the page used to draw with an inline SVG, rendered once. */
function grainSvg(tile, px) {
  return `<svg xmlns='http://www.w3.org/2000/svg' width='${px}' height='${px}' viewBox='0 0 ${tile} ${tile}'><filter id='n' x='0' y='0' width='100%' height='100%'><feTurbulence type='fractalNoise' baseFrequency='.85' numOctaves='2' stitchTiles='stitch'/><feColorMatrix values='0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 .55 0'/></filter><rect width='100%' height='100%' filter='url(#n)' opacity='.11'/></svg>`;
}

async function bakeGrain(tile, scale, name) {
  const px = tile * scale;
  const raw = await sharp(Buffer.from(grainSvg(tile, px)), { density: 72 * scale })
    .resize(px, px)
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  // Black at a few low alpha levels: a tiny palette is lossless here.
  for (let i = 0; i < raw.data.length; i += 4) raw.data[i] = raw.data[i + 1] = raw.data[i + 2] = 0;
  const file = path.join(root, 'src/assets/texture', name);
  await sharp(raw.data, { raw: { width: raw.info.width, height: raw.info.height, channels: 4 } })
    .png({ compressionLevel: 9, palette: true, colours: 32, dither: 0, effort: 10 })
    .toFile(file);
  return file;
}

// The tile is 128 CSS px (background-size in globals.css).
const files = await Promise.all([bakeWall(), bakeGrain(128, 1, 'grain.png'), bakeGrain(128, 2, 'grain-2x.png')]);
for (const f of files) console.log('wrote', path.relative(root, f));
