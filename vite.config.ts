import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import {defineConfig, loadEnv, type Plugin} from 'vite';
import {OPEN_TEST} from './src/config/phase';
import {shownName} from './src/data/artists';
import {DISC_NAMES} from './src/data/discNames';

const MEDIA: Record<string, string> = {'.m4a': 'audio/mp4', '.flac': 'audio/flac', '.mp3': 'audio/mpeg', '.mp4': 'video/mp4', '.webm': 'video/webm'};

/**
 * The songs in `material/musicas` (out of Git): served to the dev server and, in the test
 * phase, copied to the site, only the light ones: the site has 10 GB a month. Nothing else from `material` leaves this computer.
 */
const SONGS = path.resolve(__dirname, 'material/musicas');
// A checkout without the songs still builds, with no player
if (fs.existsSync(SONGS)) {
  process.env.VITE_SONGS = '1';
  // Only for the dev server (src/data/tn1Discs.ts)
  process.env.VITE_FULL_SONGS = fs.readdirSync(SONGS).filter((disc) => fs.existsSync(path.join(SONGS, disc, '1.flac'))).join();
}

function discSongs(): Plugin {
  const root = SONGS;
  return {
    name: 'tn1-disc-songs',
    generateBundle() {
      if (!OPEN_TEST || !fs.existsSync(root)) return;
      for (const file of fs.readdirSync(root, {recursive: true}) as string[]) {
        if (!/\.m4a$/.test(file)) continue;
        this.emitFile({type: 'asset', fileName: `musicas/${file.replaceAll('\\', '/')}`, source: fs.readFileSync(path.join(root, file))});
      }
    },
    configureServer(server) {
      server.middlewares.use('/musicas', (req, res) => {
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

const escapeHtml = (s: string) => s.replace(/[&<>"]/g, (c) => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'})[c]!);

/**
 * WhatsApp and Instagram read a link's name and picture from the page itself, before the app
 * runs: each disc that comes with the app gets its own copy of the page (/disco/<slug>).
 */
function discLinks(site: string): Plugin {
  return {
    name: 'tn1-disc-links',
    enforce: 'post',
    transformIndexHtml: () => [{tag: 'meta', attrs: {property: 'og:image', content: `${site}/links/tn1.jpg`}, injectTo: 'head'}],
    generateBundle(_options, bundle) {
      const page = bundle['index.html'];
      if (page?.type !== 'asset') return this.error('index.html não encontrado para os links dos discos');
      const html = String(page.source);
      for (const {slug, title, artistName} of Object.values(DISC_NAMES)) {
        const name = escapeHtml(`${title}, de ${shownName(artistName)}`);
        this.emitFile({
          type: 'asset',
          fileName: `disco/${slug}.html`,
          source: html
            .replace(/<title>.*?<\/title>/s, `<title>${name}</title>`)
            .replace(/(property="og:title" content=")[^"]*/, `$1${name}`)
            .replace(/((?:name="|property="og:)description" content=")[^"]*/g, '$1Veja o CD na TN1, gravadora de Brasília.')
            .replaceAll(`${site}/links/tn1.jpg`, `${site}/links/${slug}.jpg`),
        });
      }
    },
  };
}

/** A site without the login would show the team's screens to anyone: it is never built by mistake. */
function refuseOpenSite(env: Record<string, string>) {
  if (!env.VITE_FIREBASE_API_KEY || !env.VITE_FIREBASE_PROJECT_ID || env.VITE_DEMO_MODE === 'true' || env.VITE_USE_EMULATORS === 'true')
    throw new Error('Falta o .env.local com o Firebase: o site sairia sem login. Só para testar, use npm run build:demo.');
}

export default defineConfig(({command, mode}) => {
  if (command === 'build' && mode === 'production') refuseOpenSite(loadEnv(mode, __dirname));
  const site = (loadEnv(mode, __dirname).VITE_PUBLIC_URL || 'https://tn1-app.web.app').replace(/\/+$/, '');
  return {
    plugins: [react(), tailwindcss(), discSongs(), discLinks(site)],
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
