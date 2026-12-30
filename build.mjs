import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const outDir = path.join(__dirname, 'dist');

const EXCLUDED_JSON = new Set([
  'package.json',
  'package-lock.json',
  'metadata.json',
  'tsconfig.json',
  'wrangler.json',
  '_template.json',
]);

fs.rmSync(outDir, { recursive: true, force: true });
fs.mkdirSync(outDir, { recursive: true });

const staticFiles = [
  'index.html',
  'sw.js',
  'manifest.json',
  '_headers',
  'icon-192.png',
  'icon-512.png',
  'icon-512-maskable.png',
];

for (const file of staticFiles) {
  const src = path.join(__dirname, file);
  if (fs.existsSync(src)) {
    fs.copyFileSync(src, path.join(outDir, file));
  }
}

for (const entry of fs.readdirSync(__dirname)) {
  if (entry.endsWith('.json') && !EXCLUDED_JSON.has(entry) && entry !== 'manifest.json') {
    fs.copyFileSync(path.join(__dirname, entry), path.join(outDir, entry));
  }
}

const imagesDir = path.join(__dirname, 'images');
if (fs.existsSync(imagesDir)) {
  fs.cpSync(imagesDir, path.join(outDir, 'images'), { recursive: true });
}

console.log('Static build complete -> dist/');
