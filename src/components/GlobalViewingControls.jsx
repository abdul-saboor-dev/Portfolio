import { useEffect, useState, useSyncExternalStore } from 'react';
import '../styles/global-viewing-controls.css';

function FullscreenIcon({ active }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      aria-hidden="true"
    >
      {active ? (
        <path d="M4 9h5V4 M20 15h-5v5 M15 4v5h5 M9 20v-5H4" />
      ) : (
        <path d="M9 4H4v5 M15 20h5v-5 M20 9V4h-5 M4 15v5h5" />
      )}
    </svg>
  );
}

function GlobalViewingControls() {
  const mounted = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  );
  const [resolved, setResolved] = useState(false);
  const [fullscreen, setFullscreen] = useState(false);
  const [supported, setSupported] = useState(false);
  const [overlayOpen, setOverlayOpen] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const sync = () => {
      setResolved(document.documentElement.dataset.fullscreenInvitation === 'resolved');
      setFullscreen(Boolean(document.fullscreenElement));
      setSupported(
        typeof document.documentElement.requestFullscreen === 'function' &&
          document.fullscreenEnabled !== false,
      );
      setOverlayOpen(Boolean(document.querySelector('dialog[open]')));
    };
    sync();
    const observer = new MutationObserver(sync);
    observer.observe(document.body, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ['open'],
    });
    document.addEventListener('fullscreenchange', sync);
    window.addEventListener('portfolio:fullscreen-invitation-resolved', sync);
    return () => {
      observer.disconnect();
      document.removeEventListener('fullscreenchange', sync);
      window.removeEventListener('portfolio:fullscreen-invitation-resolved', sync);
    };
  }, []);

  const toggleFullscreen = async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await document.documentElement.requestFullscreen();
      setError('');
    } catch {
      setError('Fullscreen is unavailable in this browser window.');
    }
  };

  if (!mounted || !resolved || overlayOpen || window.__PORTFOLIO_PREVIEW__) return null;

  return (
    <div className="global-viewing-controls" role="group" aria-label="Viewing controls">
      {supported && (
        <button
          type="button"
          className="global-viewing-controls__button"
          aria-label={fullscreen ? 'Exit fullscreen' : 'Enter fullscreen'}
          aria-pressed={fullscreen}
          onClick={toggleFullscreen}
        >
          <FullscreenIcon active={fullscreen} />
        </button>
      )}
      {error && (
        <p role="status" className="global-viewing-controls__error">
          {error}
        </p>
      )}
    </div>
  );
}

export default GlobalViewingControls;
