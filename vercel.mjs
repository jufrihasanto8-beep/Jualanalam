// Zaymarts | Letakkan sejajar dengan index.html utama di proyek HTML statis.
// Saat deploy, Vercel membaca folder produk langsung di bawah direktori utama.
// Jangan gabungkan dua file konfigurasi Vercel dalam proyek yang sama.
import { readdirSync } from 'node:fs';
import { join } from 'node:path';

const root = process.cwd();
const reserved = new Set(['api', 'node_modules', 'public', 'dist', 'build', 'assets', 'static']);
const pages = new Map();

for (const entry of readdirSync(root, { withFileTypes: true })) {
  const name = entry.name;
  const key = name.toLowerCase();
  if (!entry.isDirectory() || reserved.has(key)) continue;
  if (!/^[a-zA-Z0-9][a-zA-Z0-9_-]*$/.test(name) || !/[a-zA-Z]/.test(name)) continue;
  const files = readdirSync(join(root, name), { withFileTypes: true });
  if (!files.some(file => file.isFile() && file.name === 'index.html')) continue;

  // Jika ada dua halaman berbeda seperti Pria dan pria, pertahankan keduanya.
  if (pages.has(key)) {
    console.warn('Aturan dilewati karena nama folder hanya berbeda kapitalisasi:', key);
    pages.set(key, null);
  } else {
    pages.set(key, name);
  }
}

const redirects = [];
for (const [key, name] of pages) {
  if (!name) continue;
  const pattern = key.replace(/[a-z]/g, letter => '[' + letter + letter.toUpperCase() + ']');
  // Kecualikan ejaan asli supaya tidak terjadi pengalihan berulang.
  // Hanya URL halaman, tanpa mengubah berkas atau subfolder.
  redirects.push({
    source: '/((?!' + name + ')' + pattern + '/?)',
    destination: '/' + name,
    permanent: false
  });
}

export const config = { redirects };
