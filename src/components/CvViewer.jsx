import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { gsap } from '../animation/gsap.js';
import ViewerCloseButton from './ViewerCloseButton.jsx';

function CvViewer({ document: cvDocument, label }) {
  const [phase, setPhase] = useState('closed');
  const [zoom, setZoom] = useState(1);
  const [documentState, setDocumentState] = useState('idle');
  const dialogRef = useRef(null);
  const triggerRef = useRef(null);
  const closeRef = useRef(null);
  const scrollPositionRef = useRef(0);
  const previousOverflowRef = useRef('');
  const pageLockedRef = useRef(false);
  const timelineRef = useRef(null);
  const titleId = useId();

  const closeViewer = () => {
    if (phase === 'opening' || phase === 'open') setPhase('closing');
  };

  useLayoutEffect(() => {
    if (phase === 'closed') return undefined;
    const dialog = dialogRef.current;
    const root = document.documentElement;
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    timelineRef.current?.kill();
    const belowViewport = () => innerHeight - dialog.offsetTop + 16;
    const aboveViewport = () => -(dialog.offsetTop + dialog.offsetHeight + 16);
    const finishClose = () => {
      if (dialog.open) dialog.close();
      dialog.inert = false;
      gsap.set(dialog, { clearProps: 'transform' });
      if (pageLockedRef.current) {
        root.style.overflow = previousOverflowRef.current;
        window.scrollTo(0, scrollPositionRef.current);
        pageLockedRef.current = false;
      }
      setDocumentState((state) => (state === 'error' ? 'idle' : state));
      setPhase('closed');
      requestAnimationFrame(() => triggerRef.current?.focus({ preventScroll: true }));
    };

    if (phase === 'opening') {
      if (!pageLockedRef.current) {
        scrollPositionRef.current = window.scrollY;
        previousOverflowRef.current = root.style.overflow;
        root.style.overflow = 'hidden';
        pageLockedRef.current = true;
      }
      if (!dialog.open) dialog.showModal();
      dialog.inert = false;
      gsap.set(dialog, { y: reduced ? 0 : belowViewport() });
      closeRef.current?.focus({ preventScroll: true });
      const requestDocument = requestAnimationFrame(() => {
        setDocumentState((state) => (state === 'idle' ? 'loading' : state));
      });
      if (reduced) {
        requestAnimationFrame(() => setPhase('open'));
        return () => cancelAnimationFrame(requestDocument);
      }
      const timeline = gsap.timeline({ onComplete: () => setPhase('open') });
      timelineRef.current = timeline;
      timeline.to(dialog, { y: 0, duration: 0.68, ease: 'power3.out' });
      return () => {
        cancelAnimationFrame(requestDocument);
        timeline.kill();
      };
    }
    if (phase === 'closing') {
      dialog.inert = true;
      if (reduced) {
        finishClose();
        return undefined;
      }
      const timeline = gsap.timeline({ onComplete: finishClose });
      timelineRef.current = timeline;
      timeline.to(dialog, { y: aboveViewport, duration: 0.64, ease: 'power3.in' });
      return () => timeline.kill();
    }
    return undefined;
  }, [phase]);

  useEffect(
    () => () => {
      timelineRef.current?.kill();
      if (dialogRef.current?.open) dialogRef.current.close();
      if (pageLockedRef.current) {
        document.documentElement.style.overflow = previousOverflowRef.current;
        window.scrollTo(0, scrollPositionRef.current);
      }
    },
    [],
  );

  useEffect(() => {
    if (phase === 'closed') return undefined;
    const dialog = dialogRef.current;
    let focusFrame = 0;
    const retainFocus = () => {
      cancelAnimationFrame(focusFrame);
      focusFrame = requestAnimationFrame(() => {
        if (
          dialogRef.current?.open &&
          !dialogRef.current.contains(document.activeElement)
        )
          closeRef.current?.focus({ preventScroll: true });
      });
    };
    window.addEventListener('resize', retainFocus);
    window.visualViewport?.addEventListener('resize', retainFocus);
    dialog?.addEventListener('focusout', retainFocus);
    retainFocus();
    return () => {
      cancelAnimationFrame(focusFrame);
      window.removeEventListener('resize', retainFocus);
      window.visualViewport?.removeEventListener('resize', retainFocus);
      dialog?.removeEventListener('focusout', retainFocus);
    };
  }, [phase]);

  return (
    <>
      <button
        ref={triggerRef}
        className="kinetic-hero__action"
        data-cms-edit="profile|profile|cvActionLabel"
        type="button"
        onClick={() => phase === 'closed' && setPhase('opening')}
      >
        <span>{label}</span>
        <span className="kinetic-hero__action-arrow" aria-hidden="true">
          ↗
        </span>
      </button>

      <dialog
        ref={dialogRef}
        className="cv-viewer"
        data-motion-phase={phase}
        aria-labelledby={titleId}
        onCancel={(event) => {
          event.preventDefault();
          closeViewer();
        }}
        onKeyDown={(event) => {
          if (event.key === 'Escape') {
            event.preventDefault();
            closeViewer();
          }
        }}
        onClose={() => setPhase('closed')}
      >
        <div className="cv-viewer__panel">
          <header className="cv-viewer__header">
            <div>
              <p className="cv-viewer__eyebrow">Curriculum vitae</p>
              <h2 id={titleId}>{cvDocument.demo ? 'CV' : cvDocument.title}</h2>
            </div>
            <ViewerCloseButton
              ref={closeRef}
              label="Close CV viewer"
              onClick={closeViewer}
            />
          </header>

          <div
            className={`cv-viewer__document${cvDocument.previewImageUrl ? ' cv-viewer__document--image' : ''}`}
            aria-busy={documentState === 'loading'}
            data-document-state={documentState}
          >
            {documentState === 'loading' && (
              <p className="cv-viewer__loading" role="status">
                Opening document…
              </p>
            )}
            {documentState === 'error' && (
              <p className="cv-viewer__loading" role="status">
                Preview unavailable. Download the PDF below.
              </p>
            )}
            {documentState !== 'idle' && cvDocument.previewImageUrl ? (
              <img
                src={cvDocument.previewImageUrl}
                alt={`${cvDocument.title} document preview`}
                decoding="async"
                onLoad={() => setDocumentState('ready')}
                onError={() => setDocumentState('error')}
                style={{ width: `${zoom * 100}%`, maxWidth: `${zoom * 46}rem` }}
              />
            ) : documentState !== 'idle' && !cvDocument.previewImageUrl ? (
              <iframe
                src={cvDocument.url}
                title={cvDocument.title}
                onLoad={() => setDocumentState('ready')}
                onError={() => setDocumentState('error')}
              />
            ) : null}
          </div>

          <footer className="cv-viewer__footer">
            <p>A4 PDF</p>
            {cvDocument.previewImageUrl && (
              <div className="cv-viewer__zoom" aria-label="Document zoom">
                <button
                  type="button"
                  aria-label="Zoom out"
                  disabled={zoom <= 1}
                  onClick={() => setZoom((value) => Math.max(1, value - 0.25))}
                >
                  −
                </button>
                <output>{Math.round(zoom * 100)}%</output>
                <button
                  type="button"
                  aria-label="Zoom in"
                  disabled={zoom >= 2}
                  onClick={() => setZoom((value) => Math.min(2, value + 0.25))}
                >
                  +
                </button>
              </div>
            )}
            {cvDocument.downloadAvailable !== false && (
              <a
                className="cv-viewer__download"
                href={cvDocument.url}
                download={cvDocument.filename || undefined}
              >
                Download PDF <span aria-hidden="true">↓</span>
              </a>
            )}
          </footer>
        </div>
      </dialog>
    </>
  );
}

export default CvViewer;
