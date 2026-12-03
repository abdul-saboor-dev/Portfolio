import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { gsap } from '../animation/gsap.js';
import '../styles/fullscreen-invitation.css';

function FullscreenInvitation({ rootRef }) {
  const panelRef = useRef(null);
  const tweenRef = useRef(null);
  const resolvedRef = useRef(false);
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
    if (!root) return undefined;
    const resolve = () => {
      if (resolvedRef.current) return;
      resolvedRef.current = true;
      setVisible(false);
      document.documentElement.dataset.fullscreenInvitation = 'resolved';
      window.dispatchEvent(new Event('portfolio:fullscreen-invitation-resolved'));
    };
    if (window.__PORTFOLIO_PREVIEW__ || location.pathname === '/preview') {
      resolve();
      return undefined;
    }
    const available =
      typeof document.documentElement.requestFullscreen === 'function' &&
      document.fullscreenEnabled !== false;
    const noRoom = matchMedia(
      '(max-width: 600px) and (max-height: 740px), (max-height: 540px)',
    ).matches;
    if (!available || document.fullscreenElement || noRoom) {
      resolve();
      return undefined;
    }
    let section = 'home';
    const reveal = () => {
      if (
        resolvedRef.current ||
        root.dataset.entrance !== 'complete' ||
        section !== 'home' ||
        document.fullscreenElement
      )
        return;
      setVisible(true);
    };
    const onSection = (event) => {
      section = event.detail?.id || 'home';
      if (section !== 'home') resolve();
      else reveal();
    };
    const onResolved = () => resolve();
    root.addEventListener('kinetic:entrance-complete', reveal);
    window.addEventListener('kinetic:section-change', onSection);
    window.addEventListener('portfolio:fullscreen-invitation-dismiss', onResolved);
    reveal();
    return () => {
      root.removeEventListener('kinetic:entrance-complete', reveal);
      window.removeEventListener('kinetic:section-change', onSection);
      window.removeEventListener('portfolio:fullscreen-invitation-dismiss', onResolved);
    };
  }, [rootRef]);

  useEffect(() => {
    const onChange = () => {
      setFullscreen(Boolean(document.fullscreenElement));
      if (document.fullscreenElement)
        window.dispatchEvent(new Event('portfolio:fullscreen-invitation-dismiss'));
    };
    document.addEventListener('fullscreenchange', onChange);
    return () => document.removeEventListener('fullscreenchange', onChange);
  }, []);

  useEffect(() => {
    if (!visible) return undefined;
    let timer;
    let paused = false;
    const schedule = () => {
      clearTimeout(timer);
      if (!paused)
        timer = setTimeout(
          () =>
            window.dispatchEvent(new Event('portfolio:fullscreen-invitation-dismiss')),
          10000,
        );
    };
    const onFocus = (event) => {
      paused =
        panelRef.current?.contains(
          event.type === 'focusout' ? event.relatedTarget : event.target,
        ) || false;
      schedule();
    };
    const onPointer = (event) => {
      paused = panelRef.current?.contains(event.target) || false;
      schedule();
    };
    window.addEventListener('focusin', onFocus);
    window.addEventListener('focusout', onFocus);
    window.addEventListener('pointermove', onPointer);
    window.addEventListener('keydown', schedule);
    schedule();
    return () => {
      clearTimeout(timer);
      window.removeEventListener('focusin', onFocus);
      window.removeEventListener('focusout', onFocus);
      window.removeEventListener('pointermove', onPointer);
      window.removeEventListener('keydown', schedule);
    };
  }, [visible]);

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
      window.dispatchEvent(new Event('portfolio:fullscreen-invitation-dismiss'));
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
          onClick={() =>
            window.dispatchEvent(new Event('portfolio:fullscreen-invitation-dismiss'))
          }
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
