import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import {defineConfig, type Plugin} from 'vite';

const MEDIA: Record<string, string> = {'.m4a': 'audio/mp4', '.mp3': 'audio/mpeg', '.mp4': 'video/mp4', '.webm': 'video/webm'};

/**
 * Serves the songs and videos of the private `material/` folder to the dev server, to try the
 * player. It never runs in `vite build`, so nothing from that folder reaches the site.
 */
function discMaterial(): Plugin {
  const root = path.resolve(__dirname, 'material');
  return {
    name: 'tn1-disc-material',
    apply: 'serve',
    configureServer(server) {
      server.middlewares.use('/material', (req, res) => {
        const notFound = () => {
          res.statusCode = 404;
          res.end();
        };
        let file: string;
        try {
          file = path.resolve(root, `.${decodeURIComponent((req.url ?? '').split('?')[0])}`);
        } catch {
          return notFound();
        }
        const type = MEDIA[path.extname(file).toLowerCase()];
        if (!type || !file.startsWith(root + path.sep) || !fs.existsSync(file)) return notFound();
        const {size} = fs.statSync(file);
        // Moving along a song asks for a piece of the file
        const range = /^bytes=(\d+)-(\d*)$/.exec(req.headers.range ?? '');
        const start = range ? Number(range[1]) : 0;
        const end = range && range[2] ? Math.min(Number(range[2]), size - 1) : size - 1;
        if (start > end) {
          res.writeHead(416, {'Content-Range': `bytes */${size}`});
          return void res.end();
        }
        res.writeHead(range ? 206 : 200, {
          'Content-Type': type,
          'Content-Length': end - start + 1,
          'Accept-Ranges': 'bytes',
          ...(range && {'Content-Range': `bytes ${start}-${end}/${size}`}),
        });
        fs.createReadStream(file, {start, end}).pipe(res);
      });
    },
  };
}

export default defineConfig(() => {
  return {
    plugins: [react(), tailwindcss(), discMaterial()],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
