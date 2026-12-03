import { forwardRef, useLayoutEffect, useRef, useState } from 'react';
import '../styles/loaded-image.css';

const readySources = new Set();

const LoadedImage = forwardRef(function LoadedImage(
  {
    src,
    alt,
    className = '',
    style,
    loading = 'lazy',
    fallbackSrc,
    onReady,
    ...imageProps
  },
  forwardedRef,
) {
  const imageRef = useRef(null);
  const initialStatus = (value) =>
    !value ? 'error' : readySources.has(value) ? 'ready' : 'loading';
  const [request, setRequest] = useState({ src, attempt: 0, status: initialStatus(src) });
  const current =
    request.src === src ? request : { src, attempt: 0, status: initialStatus(src) };
  const requestUrl = current.attempt
    ? `${src}${src.includes('?') ? '&' : '?'}retry=${current.attempt}`
    : src;

  useLayoutEffect(() => {
    let disposed = false;
    const image = imageRef.current;
    if (!src || !image) return undefined;
    if (readySources.has(src)) {
      onReady?.(image);
      return undefined;
    }
    const settle = async () => {
      if (!image.complete || !image.naturalWidth) return;
      try {
        if (image.decode) await image.decode();
        if (disposed || imageRef.current !== image) return;
        readySources.add(src);
        image.dataset.imageState = 'ready';
        setRequest({ src, attempt: current.attempt, status: 'ready' });
        image.dispatchEvent(new Event('portfolio:image-settled'));
        onReady?.(image);
      } catch {
        if (disposed) return;
        image.dataset.imageState = 'error';
        setRequest({ src, attempt: current.attempt, status: 'error' });
        image.dispatchEvent(new Event('portfolio:image-settled'));
      }
    };
    const fail = () => {
      if (disposed) return;
      image.dataset.imageState = 'error';
      setRequest({ src, attempt: current.attempt, status: 'error' });
      image.dispatchEvent(new Event('portfolio:image-settled'));
    };
    image.addEventListener('load', settle);
    image.addEventListener('error', fail);
    void settle();
    return () => {
      disposed = true;
      image.removeEventListener('load', settle);
      image.removeEventListener('error', fail);
    };
  }, [src, requestUrl, current.attempt, onReady]);

  return (
    <span
      className={`portfolio-image ${className}`}
      data-image-state={current.status}
      style={
        current.status === 'loading' && fallbackSrc && readySources.has(fallbackSrc)
          ? {
              ...style,
              backgroundImage: `url("${fallbackSrc}")`,
              backgroundSize: 'contain',
              backgroundPosition: 'center',
              backgroundRepeat: 'no-repeat',
            }
          : style
      }
    >
      <img
        {...imageProps}
        ref={(node) => {
          imageRef.current = node;
          if (typeof forwardedRef === 'function') forwardedRef(node);
          else if (forwardedRef) forwardedRef.current = node;
        }}
        src={requestUrl}
        data-image-state={current.status}
        alt={alt}
        loading={loading}
        decoding="async"
      />
      {current.status === 'loading' &&
        !(fallbackSrc && readySources.has(fallbackSrc)) && (
          <span
            className="portfolio-image__loading"
            role="status"
            aria-label={`Loading image: ${alt || 'artwork'}`}
          >
            <span aria-hidden="true" />
          </span>
        )}
      {current.status === 'error' && (
        <span className="portfolio-image__error">
          <span role="status">Image unavailable</span>
          {src && (
            <button
              type="button"
              onClick={() =>
                setRequest({ src, attempt: current.attempt + 1, status: 'loading' })
              }
              aria-label={`Retry image: ${alt || 'artwork'}`}
            >
              Retry ↗
            </button>
          )}
        </span>
      )}
    </span>
  );
});

export default LoadedImage;
