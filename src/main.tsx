import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import { ErrorScreen } from './components/ErrorScreen';
import { AuthProvider } from './lib/auth';
import './lib/install';
// Before our own styles, which change some of theirs
import 'leaflet/dist/leaflet.css';
import 'maplibre-gl/dist/maplibre-gl.css';
import './index.css';

createRoot(document.getElementById('root')!).render(
  <ErrorScreen>
    <AuthProvider>
      <App />
    </AuthProvider>
  </ErrorScreen>
);
