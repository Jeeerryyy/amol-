import React from 'react';
import ReactDOM from 'react-dom/client';
import './styles/theme.css';
import App from './App';

const CHUNK_RELOAD_FLAG = 'amol_chunk_reloaded';

window.addEventListener('vite:preloadError', (event) => {
  event.preventDefault();
  try {
    if (!window.sessionStorage.getItem(CHUNK_RELOAD_FLAG)) {
      window.sessionStorage.setItem(CHUNK_RELOAD_FLAG, '1');
      window.location.reload();
    }
  } catch {
    // Ignore sessionStorage restrictions; RouteErrorBoundary handles fallback
  }
});

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
