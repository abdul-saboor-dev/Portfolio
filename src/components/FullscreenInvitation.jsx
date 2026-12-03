import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { gsap } from '../animation/gsap.js';
import '../styles/fullscreen-invitation.css';

const SESSION_KEY = 'portfolio-fullscreen-invitation-seen';
let shownThisPage = false;

function FullscreenInvitation({ rootRef }) {
  const panelRef = useRef(null);
  const tweenRef = useRef(null);
  const [visible, setVisible] = useState(false);
  const [fullscreen, setFullscreen] = useState(Boolean(document.fullscreenElement));
  const [error, setError] = useState('');
  const mounted = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  );

  useEffect(() => {
    const root = rootRef.current;
    if (!root || window.__PORTFOLIO_PREVIEW__ || location.pathname === '/preview')
      return undefined;
    const available =
      typeof document.documentElement.requestFullscreen === 'function' &&
      document.fullscreenEnabled !== false;
    if (!available) return undefined;
    let seen = shownThisPage;
    try {
      seen ||= sessionStorage.getItem(SESSION_KEY) === 'true';
    } catch {
      /* Storage may be blocked. */
    }
    let section = 'home';
    const reveal = () => {
      if (
        seen ||
        root.dataset.entrance !== 'complete' ||
        section !== 'home' ||
        document.fullscreenElement
      )
        return;
      seen = true;
      shownThisPage = true;
      try {
        sessionStorage.setItem(SESSION_KEY, 'true');
      } catch {
        /* In-memory guard remains active. */
      }
      setVisible(true);
    };
    const onSection = (event) => {
      section = event.detail?.id || 'home';
      if (section !== 'home') setVisible(false);
      else reveal();
    };
    root.addEventListener('kinetic:entrance-complete', reveal);
    window.addEventListener('kinetic:section-change', onSection);
    reveal();
    return () => {
      root.removeEventListener('kinetic:entrance-complete', reveal);
      window.removeEventListener('kinetic:section-change', onSection);
    };
  }, [rootRef]);

  useEffect(() => {
    const onChange = () => {
      setFullscreen(Boolean(document.fullscreenElement));
      if (document.fullscreenElement) setVisible(false);
    };
    document.addEventListener('fullscreenchange', onChange);
    return () => document.removeEventListener('fullscreenchange', onChange);
  }, []);

  useEffect(() => {
    const panel = panelRef.current;
    if (!panel) return undefined;
    tweenRef.current?.kill();
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    tweenRef.current = gsap.to(panel, {
      autoAlpha: visible ? 1 : 0,
      y: visible ? 0 : 12,
      duration: reduced ? 0 : visible ? 0.32 : 0.22,
      ease: visible ? 'power2.out' : 'power2.in',
      pointerEvents: visible ? 'auto' : 'none',
    });
    return () => tweenRef.current?.kill();
  }, [visible, mounted]);

  const enter = async () => {
    try {
      await document.documentElement.requestFullscreen();
      setError('');
      setVisible(false);
    } catch {
      setError('Fullscreen is unavailable in this browser window.');
    }
  };

  if (!mounted) return null;

  return (
    <>
      <aside
        ref={panelRef}
        className="fullscreen-invitation"
        aria-label="Fullscreen experience"
        style={{ visibility: 'hidden', opacity: 0 }}
      >
        <button
          type="button"
          className="fullscreen-invitation__close"
          aria-label="Dismiss fullscreen invitation"
          onClick={() => setVisible(false)}
        >
          ×
        </button>
        <strong>Experience it fullscreen.</strong>
        <p>For a more immersive viewing experience.</p>
        {error ? <p role="status">{error}</p> : null}
        <button type="button" className="fullscreen-invitation__action" onClick={enter}>
          <span aria-hidden="true">⛶</span> Enter fullscreen ↗
        </button>
      </aside>
      {fullscreen && !window.__PORTFOLIO_PREVIEW__ && (
        <button
          type="button"
          className="fullscreen-invitation__exit"
          onClick={() => document.exitFullscreen?.()}
        >
          Exit fullscreen ↗
        </button>
      )}
    </>
  );
}

export default FullscreenInvitation;
