// Regenerates the PNG icons from public/favicon.svg: node scripts/make-icons.mjs
import { readFileSync } from 'node:fs';
import sharp from 'sharp';

const svg = readFileSync('public/favicon.svg', 'utf8');
const square = svg.replace('rx="112" ', ''); // full bleed for maskable and iOS, which round the corners themselves
const inner = square.replace(/(<rect width="512" height="512" fill="#3f6b4a"\/>)([\s\S]*)(<\/svg>)/,
  '$1<g transform="translate(51 51) scale(.8)">$2</g>$3');

const render = (source, size, file) => sharp(Buffer.from(source), { density: 288 }).resize(size, size).png().toFile(`public/${file}`);

await Promise.all([
  render(svg, 192, 'icon-192.png'),
  render(svg, 512, 'icon-512.png'),
  render(inner, 512, 'icon-maskable-512.png'),
  render(square, 180, 'apple-touch-icon.png'),
]);
