import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { createHash } from 'node:crypto';

/** Lista recursiva dos arquivos de /public (copiados como estão pelo Vite). */
function listPublic(dir: string, base = dir): string[] {
  const out: string[] = [];
  for (const name of readdirSync(dir)) {
    const full = join(dir, name);
    if (statSync(full).isDirectory()) out.push(...listPublic(full, base));
    else out.push(relative(base, full).split('\\').join('/'));
  }
  return out;
}

/**
 * Gera o service worker (dist/sw.js) com a lista de arquivos para funcionar offline.
 * Sem dependências externas: o modelo fica em src/sw-template.js.
 */
function serviceWorker(): Plugin {
  return {
    name: 'linguas-sw',
    apply: 'build',
    generateBundle(_opts, bundle) {
      const built = Object.keys(bundle).filter((f) => !f.endsWith('.map'));
      // as telas de abertura do iPhone ficam de fora: o iOS as busca na instalação, e cada aparelho usa só uma
      const pub = listPublic('public').filter((f) => !f.startsWith('.') && f !== 'sw.js' && !f.startsWith('splash/'));
      const files = ['./', 'index.html', ...built.filter((f) => f !== 'index.html'), ...pub].map((f) => (f === './' ? f : './' + f));
      const version = createHash('sha1').update(files.join('|') + Date.now()).digest('hex').slice(0, 10);
      const tpl = readFileSync('src/sw-template.js', 'utf8').replace('__PRECACHE__', JSON.stringify(files)).replace('__VERSION__', version);
      this.emitFile({ type: 'asset', fileName: 'sw.js', source: tpl });
    },
  };
}

export default defineConfig({
  plugins: [react(), serviceWorker()],
  base: './',
  server: {
    port: 5173,
    proxy: { '/api': 'http://localhost:8080' },
  },
  build: {
    outDir: 'dist',
    sourcemap: false,
  },
});
