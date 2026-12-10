// Generates the app icons from the original splash art (owner-supplied, rights confirmed).
// Usage: node scripts/make-icons.mjs
import sharp from 'sharp';
import { mkdir } from 'node:fs/promises';

const SRC = 'docs/design/assets/original-splash.png';
const OUT = 'public/icons';
const BG = '#121110';
const CREAM = { r: 245, g: 240, b: 230 };

await mkdir(OUT, { recursive: true });

// Crop the dancer (below the title, above the tagline) and turn its dark pixels into an alpha mask.
const meta = await sharp(SRC).metadata();
const region = {
  left: Math.round(meta.width * 0.05),
  top: Math.round(meta.height * 0.225),
  width: Math.round(meta.width * 0.9),
  height: Math.round(meta.height * 0.555),
};
const cropped = await sharp(SRC).extract(region).greyscale().negate().linear(1.6, -40).png().toBuffer();
const mask = await sharp(cropped).trim().png().toBuffer();
const { width, height } = await sharp(mask).metadata();
const dancer = await sharp({ create: { width, height, channels: 3, background: CREAM } })
  .joinChannel(await sharp(mask).extractChannel(0).toBuffer())
  .png()
  .toBuffer();

async function icon(file, size, safe) {
  const box = Math.round(size * (1 - safe * 2));
  const art = await sharp(dancer).resize(box, box, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } }).toBuffer();
  await sharp({ create: { width: size, height: size, channels: 4, background: BG } })
    .composite([{ input: art, gravity: 'center' }])
    .png()
    .toFile(`${OUT}/${file}`);
}

await icon('icon-192.png', 192, 0.08);
await icon('icon-512.png', 512, 0.08);
await icon('maskable-512.png', 512, 0.2);
await icon('apple-touch-icon-180.png', 180, 0.1);
console.log('icons written to', OUT);
