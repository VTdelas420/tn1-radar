import { createRoot } from 'react-dom/client';
import './index.css';

/**
 * Since 18/11/2026 the TN1 starts from the CD (tn1/decisoes.md): the CD app is
 * the main app. The map (TN1 Radar) stays available at /mapa for later.
 */
const root = createRoot(document.getElementById('root')!);
const isMap = location.pathname === '/mapa' || location.pathname.startsWith('/mapa/');

if (isMap) {
  Promise.all([import('./App.tsx'), import('./lib/auth'), import('leaflet/dist/leaflet.css')]).then(
    ([{ default: App }, { AuthProvider }]) => {
      root.render(
        <AuthProvider>
          <App />
        </AuthProvider>
      );
    }
  );
} else {
  import('./cd/CdApp').then(({ default: CdApp }) => root.render(<CdApp />));
}
