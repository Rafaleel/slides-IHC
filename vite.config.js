import fs from 'node:fs';
import path from 'node:path';
import { defineConfig } from 'vite';
import { viteSingleFile } from 'vite-plugin-singlefile';

// No `npm run dev` o PDF e as miniaturas vêm de dist/. Sem isto o Vite devolve a própria
// página no lugar do PDF, e o arquivo baixado não abre.
const exported = {
  name: 'arquivos-exportados',
  configureServer(server) {
    server.middlewares.use((req, res, next) => {
      const file = req.url.split('?')[0]; // só nomes ASCII: sem decodificar, URL malformada não derruba nada
      const type = /^\/apresentacao\.pdf$/.test(file)
        ? 'application/pdf'
        : /^\/miniaturas\/\d+\.jpg$/.test(file) && 'image/jpeg';
      if (!type) return next();
      const full = path.resolve(import.meta.dirname, 'dist', `.${file}`);
      if (!fs.existsSync(full)) {
        res.statusCode = 404;
        res.setHeader('Content-Type', 'text/plain; charset=utf-8');
        return res.end('Ainda não foi gerado. Rode `npm run build`.');
      }
      res.setHeader('Content-Type', type);
      // O build pode estar reescrevendo dist/ neste instante.
      fs.createReadStream(full).on('error', () => res.destroy()).pipe(res);
    });
  },
};

export default defineConfig({
  plugins: [exported, viteSingleFile()],
  assetsInclude: ['**/*.glb'],
  build: {
    target: 'es2020',
    assetsInlineLimit: 100_000_000,
    cssCodeSplit: false,
    rollupOptions: {
      output: {
        inlineDynamicImports: true,
      },
    },
  },
});
