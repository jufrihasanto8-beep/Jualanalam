// Jualanalam • Situs HTML statis, tanpa paket tambahan.
// Setiap deploy menghasilkan .vercel/output sesuai Build Output API v3.
// Nama folder boleh berbeda kapitalisasi saat dikunjungi. File asli tidak diedit.
import { readdirSync, mkdirSync, copyFileSync, writeFileSync, existsSync, rmSync } from 'node:fs';
import { join, posix, extname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('.', import.meta.url));
const output = join(root, '.vercel', 'output');
const web = join(output, 'static');
const pages = [];
const folders = [];
const publicFormats = new Set((
  'html htm css js mjs json xml txt webmanifest png jpg jpeg jfif gif webp avif ' +
  'svg ico bmp apng heic pdf zip woff woff2 ttf otf eot mp3 mp4 m4a wav webm ogg ' +
  'mov vtt srt csv doc docx xlsx pptx epub wasm glb gltf'
).split(' '));

if (!existsSync(join(root, 'index.html'))) {
  throw Error('Taruh kedua file konfigurasi sejajar dengan index.html utama.');
}
if (existsSync(join(root, 'vercel.mjs'))) {
  throw Error('Masih ada vercel.mjs lama. Gunakan hanya vercel.json dan build-zaymarts.mjs.');
}

// Hanya bersihkan keluaran statis dari build sebelumnya.
rmSync(web, { recursive: true, force: true });
mkdirSync(web, {recursive: true});

function scan(dir = '') {
  const entries = readdirSync(join(root, dir), {withFileTypes: true});
  const seen = new Map();
  for (const entry of entries) {
    const name = entry.name;
    if (name.startsWith('.') || entry.isSymbolicLink()) continue;
    const path = posix.join(dir, name);
    if (entry.isDirectory()) {
      if (/^(node_modules|api|__MACOSX)$/i.test(name)) continue;
      const id = name.toLowerCase();
      if (seen.has(id)) {
        throw Error('Dua folder hanya berbeda huruf besar/kecil: ' + seen.get(id) + ' dan ' + path);
      }
      seen.set(id, path);
      folders.push(path);
      scan(path);
      continue;
    }
    if (!entry.isFile() || !publicFormats.has(extname(name).toLowerCase().slice(1))) continue;
    if (/^(vercel\.(json|mjs|js)|build-zaymarts\.mjs|package(-lock)?\.json|tsconfig\.json)$/i.test(name)) continue;
    mkdirSync(join(web, dir), {recursive:true});
    copyFileSync(join(root, path), join(web, path));
    if (name === 'index.html') pages.push(dir);
  }
}
scan();

// Buat pola eksplisit sehingga tidak bergantung pada setelan huruf default.
function pattern(path) {
  return path.split('/').map(part => encodeURIComponent(part)
    .replace(/[!'()*]/g, c => '%' + c.charCodeAt(0).toString(16).toUpperCase())
    .replaceAll('.', '[.]')
    .replace(/[a-zA-Z]/g, c => '[' + c.toLowerCase() + c.toUpperCase() + ']')
  ).join('/');
}
function urlPath(path) {
  return '/' + path.split('/').map(encodeURIComponent).join('/');
}

const routes = [];
for (const dir of pages.sort()) {
  const src = dir ? '^/' + pattern(dir) + '/?$' : '^/$';
  const dest = urlPath(posix.join(dir, 'index.html'));
  routes.push({src, dest, caseSensitive:true});
  console.log('[Zaymarts] /' + dir + ' -> ' + dest);
}
// Utamakan file asli. Jika folder berbeda kapitalisasi, gunakan lokasi aslinya.
// Nama akhir berkas seperti Foto.JPG tetap dipertahankan.
routes.push({handle:'filesystem'});
for (const dir of folders.sort((a,b) => b.length - a.length)) {
  routes.push({
    src: '^/' + pattern(dir) + '/([^/]+)$',
    dest: urlPath(dir) + '/$1',
    caseSensitive:true,
    check:true
  });
}
writeFileSync(join(output, 'config.json'), JSON.stringify({version:3, routes}, null, 2) + '\n');
console.log('[Zaymarts] ' + pages.length + ' halaman index.html siap.');
