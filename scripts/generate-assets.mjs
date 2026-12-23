// Ícones (launcher e notificação) e splash a partir de SVG. Uso: npm run assets
import { mkdir } from 'node:fs/promises';
import { dirname } from 'node:path';
import sharp from 'sharp';

const res = 'android/app/src/main/res';
const car = (fill) => `<g fill="${fill}"><path d="M3 15l1-4 3-1 3-4h8l3 4 1 1v5h-2a2.500 2.500 0 0 0-5 0H10a2.500 2.500 0 0 0-5 0H3z"/><circle cx="7.500" cy="16.500" r="2"/><circle cx="17.500" cy="16.500" r="2"/></g>`;
const svg = (size, scale, bg, fill) =>
  Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}">${bg}<g transform="translate(${size / 2} ${size / 2}) scale(${(size * scale) / 24}) translate(-12 -12.500)">${car(fill)}</g></svg>`);
const save = async (buf, path, w, h = w) => {
  await mkdir(dirname(path), { recursive: true });
  await sharp(buf).resize(w, h, { fit: 'contain', background: '#0f1014' }).png().toFile(path);
};
const square = '<rect width="100%" height="100%" rx="22%" fill="#fa7d1e"/>';

for (const [d, k] of Object.entries({ mdpi: 1, hdpi: 1.5, xhdpi: 2, xxhdpi: 3, xxxhdpi: 4 })) {
  await save(svg(512, 0.72, square, '#fff'), `${res}/mipmap-${d}/ic_launcher.png`, 48 * k);
  await save(svg(512, 0.72, square, '#fff'), `${res}/mipmap-${d}/ic_launcher_round.png`, 48 * k);
  await save(svg(512, 0.52, '', '#fa7d1e'), `${res}/mipmap-${d}/ic_launcher_foreground.png`, 108 * k);
  await mkdir(`${res}/drawable-${d}`, { recursive: true });
  await sharp(svg(512, 0.9, '', '#fff')).resize(24 * k).png().toFile(`${res}/drawable-${d}/ic_stat_icon.png`);
}
await save(svg(1200, 0.3, '', '#fa7d1e'), `${res}/drawable/splash.png`, 1200);
