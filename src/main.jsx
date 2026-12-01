import { StrictMode } from 'react';
import { hydrateRoot } from 'react-dom/client';
import App from './App.jsx';

function hydratePortfolio() {
  if (window.__PORTFOLIO_PREVIEW__) void import('./preview.js');
  hydrateRoot(
    document.getElementById('root'),
    <StrictMode>
      <App />
    </StrictMode>,
  );
}

if (window.location.pathname === '/preview') {
  fetch('/api/draft-mode/status', { credentials: 'same-origin', cache: 'no-store' })
    .then((response) => (response.ok ? response.json() : null))
    .then((status) => {
      if (!status?.enabled || !status.studioUrl) {
        window.location.replace('/');
        return;
      }
      window.__PORTFOLIO_PREVIEW__ = true;
      window.__PORTFOLIO_STUDIO_URL__ = status.studioUrl;
      hydratePortfolio();
    })
    .catch(() => window.location.replace('/'));
} else {
  hydratePortfolio();
}
