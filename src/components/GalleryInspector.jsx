import { createPortal } from 'react-dom';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { gsap } from '../animation/gsap.js';
import ViewerCloseButton from './ViewerCloseButton.jsx';
import LoadedImage from './LoadedImage.jsx';

const reducedMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const rectOf = (element) => {
  const rect = element?.getBoundingClientRect();
  return rect?.width && rect?.height ? rect : null;
};

function GalleryInspector({ images, initialIndex, source, caseScrollerRef, onClosed }) {
  const [index, setIndex] = useState(initialIndex);
  const [direction, setDirection] = useState(1);
  const dialogRef = useRef(null);
  const imageRef = useRef(null);
  const closeRef = useRef(null);
  const overlayRef = useRef(null);
  const timelineRef = useRef(null);
  const closingRef = useRef(false);
  const navigationRef = useRef(false);
  const sourceRef = useRef(source);
  const image = images[index];

  const tileFor = (selected) =>
    [...document.querySelectorAll('[data-gallery-key]')]
      .find((tile) => tile.dataset.galleryKey === images[selected]._key)
      ?.querySelector('img') || null;

  const clearOverlay = () => {
    overlayRef.current?.remove();
    overlayRef.current = null;
    if (sourceRef.current) sourceRef.current.style.opacity = '';
    if (imageRef.current) imageRef.current.style.opacity = '';
  };

  const travel = (from, to, sourceUrl, finish) => {
    const overlay = document.createElement('img');
    overlay.src = sourceUrl;
    overlay.alt = '';
    Object.assign(overlay.style, {
      position: 'fixed',
      left: `${from.left}px`,
      top: `${from.top}px`,
      width: `${from.width}px`,
      height: `${from.height}px`,
      objectFit: 'contain',
      borderRadius: '8px',
      pointerEvents: 'none',
      zIndex: '20',
    });
    dialogRef.current.append(overlay);
    overlayRef.current = overlay;
    if (sourceRef.current) sourceRef.current.style.opacity = '0';
    if (imageRef.current) imageRef.current.style.opacity = '0';
    timelineRef.current = gsap.to(overlay, {
      left: to.left,
      top: to.top,
      width: to.width,
      height: to.height,
      duration: 0.6,
      ease: 'power3.inOut',
      onComplete: () => {
        if (
          imageRef.current?.dataset.imageState === 'ready' ||
          imageRef.current?.dataset.imageState === 'error'
        ) {
          clearOverlay();
          finish();
        } else {
          const done = () => {
            clearOverlay();
            finish();
          };
          imageRef.current?.addEventListener('portfolio:image-settled', done, {
            once: true,
          });
        }
      },
    });
  };

  const finishClose = () => {
    clearOverlay();
    if (dialogRef.current?.open) dialogRef.current.close();
    const tile = tileFor(index);
    requestAnimationFrame(() =>
      (
        tile?.closest('[data-gallery-key]')?.querySelector('.bento-gallery__inspect') ||
        sourceRef.current
          ?.closest('[data-gallery-key]')
          ?.querySelector('.bento-gallery__inspect')
      )?.focus({
        preventScroll: true,
      }),
    );
    onClosed();
  };

  const close = () => {
    if (closingRef.current) return;
    closingRef.current = true;
    timelineRef.current?.kill();
    gsap.killTweensOf(dialogRef.current?.querySelectorAll('.gallery-inspector__surface'));
    clearOverlay();
    const tile = tileFor(index);
    const depart = () => {
      const from = rectOf(imageRef.current);
      const to = rectOf(tile);
      if (
        from &&
        to &&
        sourceRef.current?.dataset.imageState === 'ready' &&
        !reducedMotion()
      ) {
        sourceRef.current = tile;
        travel(from, to, imageRef.current?.currentSrc || image.url, finishClose);
        gsap.to(dialogRef.current.querySelectorAll('.gallery-inspector__surface'), {
          opacity: 0,
          duration: 0.42,
          ease: 'power2.in',
        });
      } else if (reducedMotion()) finishClose();
      else
        timelineRef.current = gsap.to(dialogRef.current, {
          opacity: 0,
          y: '-3vh',
          duration: 0.3,
          ease: 'power2.in',
          onComplete: finishClose,
        });
    };
    const caseScroller = caseScrollerRef.current;
    if (tile && caseScroller && !reducedMotion()) {
      const rect = tile.getBoundingClientRect();
      const scrollerRect = caseScroller.getBoundingClientRect();
      if (rect.top < scrollerRect.top || rect.bottom > scrollerRect.bottom) {
        const target =
          caseScroller.scrollTop +
          rect.top -
          scrollerRect.top -
          scrollerRect.height * 0.16;
        timelineRef.current = gsap.to(caseScroller, {
          scrollTop: target,
          duration: 0.38,
          ease: 'power2.inOut',
          onComplete: depart,
        });
        return;
      }
    }
    depart();
  };

  const move = (step) => {
    if (navigationRef.current || closingRef.current || images.length < 2) return;
    const next = (index + step + images.length) % images.length;
    navigationRef.current = true;
    const preload = new Image();
    const finish = () => {
      if (!navigationRef.current || closingRef.current) return;
      setDirection(step);
      setIndex(next);
      navigationRef.current = false;
    };
    preload.onload = finish;
    preload.onerror = () => {
      navigationRef.current = false;
    };
    preload.src = images[next].url;
    if (preload.complete && preload.naturalWidth) finish();
  };

  useLayoutEffect(() => {
    const dialog = dialogRef.current;
    dialog.showModal();
    closeRef.current?.focus({ preventScroll: true });
    const frame = requestAnimationFrame(() => {
      const from = rectOf(sourceRef.current);
      const to = rectOf(imageRef.current);
      if (from && to && !reducedMotion()) {
        const surfaces = dialog.querySelectorAll('.gallery-inspector__surface');
        gsap.set(surfaces, { opacity: 0 });
        travel(from, to, sourceRef.current.currentSrc || image.url, () => {});
        gsap.to(surfaces, { opacity: 1, delay: 0.1, duration: 0.45 });
      }
    });
    return () => {
      cancelAnimationFrame(frame);
      timelineRef.current?.kill();
      gsap.killTweensOf(dialog.querySelectorAll('.gallery-inspector__surface'));
      clearOverlay();
      if (dialog.open) dialog.close();
    };
    // Initial tile geometry is captured once. Image changes use the navigation effect.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (index === initialIndex || reducedMotion()) return;
    const element = imageRef.current;
    gsap.fromTo(
      element,
      { x: direction * 28, opacity: 0.65 },
      { x: 0, opacity: 1, duration: 0.28, ease: 'power2.out' },
    );
  }, [index, direction, initialIndex]);

  useEffect(() => {
    window.addEventListener('portfolio:gallery-inspector-close', close);
    return () => window.removeEventListener('portfolio:gallery-inspector-close', close);
  });

  return createPortal(
    <dialog
      ref={dialogRef}
      className="gallery-inspector"
      aria-label={`Gallery image ${index + 1} of ${images.length}`}
      onCancel={(event) => {
        event.preventDefault();
        event.stopPropagation();
        close();
      }}
      onKeyDown={(event) => {
        event.stopPropagation();
        if (event.key === 'Escape') {
          event.preventDefault();
          close();
        }
        if (event.key === 'ArrowLeft') {
          event.preventDefault();
          move(-1);
        }
        if (event.key === 'ArrowRight') {
          event.preventDefault();
          move(1);
        }
      }}
    >
      <header className="gallery-inspector__header gallery-inspector__surface">
        <p>
          Project images{' '}
          <span>
            {String(index + 1).padStart(2, '0')} /{' '}
            {String(images.length).padStart(2, '0')}
          </span>
        </p>
        <ViewerCloseButton ref={closeRef} label="Close image viewer" onClick={close} />
      </header>
      <div className="gallery-inspector__body gallery-inspector__surface">
        <LoadedImage
          ref={imageRef}
          key={image._key}
          src={image.url}
          fallbackSrc={source?.currentSrc}
          alt={image.alt}
          width={image.width}
          height={image.height}
          loading="eager"
          style={{
            aspectRatio: `${image.width} / ${image.height}`,
            width: `min(90vw, calc((100dvh - 14rem) * ${image.width / image.height}), 1800px)`,
            height: 'auto',
          }}
        />
      </div>
      <footer className="gallery-inspector__footer gallery-inspector__surface">
        <p>{image.caption || image.alt}</p>
        {images.length > 1 && (
          <div className="gallery-inspector__nav">
            <button type="button" aria-label="Previous image" onClick={() => move(-1)}>
              ←
            </button>
            <button type="button" aria-label="Next image" onClick={() => move(1)}>
              →
            </button>
          </div>
        )}
      </footer>
    </dialog>,
    document.body,
  );
}

export default GalleryInspector;
