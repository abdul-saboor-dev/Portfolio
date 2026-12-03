import { useLayoutEffect, useMemo, useRef, useState } from 'react';
import { calculateBentoLayout } from '../projects/bentoLayout.js';

const EMPTY_IMAGES = [];

function imageSource(image, width) {
  if (!image.url.startsWith('https://cdn.sanity.io/images/')) return image.url;
  const target = Math.min(image.width, Math.max(320, Math.ceil(width * 2)));
  return `${image.url}?w=${target}&fit=max&auto=format&q=85`;
}

function GalleryImage({ item }) {
  const { image, width } = item;
  return (
    <figure
      className="bento-gallery__tile"
      data-gallery-key={image._key}
      style={{ width: `${width}px` }}
    >
      <img
        src={imageSource(image, width)}
        alt={image.alt}
        width={image.width}
        height={image.height}
        loading="lazy"
        decoding="async"
      />
      {image.caption && <figcaption>{image.caption}</figcaption>}
    </figure>
  );
}

function BentoGallery({ gallery, heading, introduction }) {
  const containerRef = useRef(null);
  const [width, setWidth] = useState(0);
  const images =
    gallery?.enabled && gallery.images?.length ? gallery.images : EMPTY_IMAGES;
  useLayoutEffect(() => {
    const container = containerRef.current;
    if (!container) return undefined;
    const resize = () =>
      setWidth((current) => {
        const next = Math.floor(container.getBoundingClientRect().width);
        return current === next ? current : next;
      });
    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(container);
    return () => observer.disconnect();
  }, [images?.length]);
  const rows = useMemo(
    () => calculateBentoLayout(images || [], width, 16),
    [images, width],
  );
  if (!images?.length) return null;
  return (
    <section
      className="bento-gallery"
      aria-label={heading || gallery.heading || 'Project images'}
    >
      {(heading || gallery.heading) && <h2>{heading || gallery.heading}</h2>}
      {(introduction || gallery.introduction) && (
        <p className="bento-gallery__introduction">
          {introduction || gallery.introduction}
        </p>
      )}
      <div ref={containerRef} className="bento-gallery__images">
        {rows.map((row, rowIndex) => (
          <div
            key={rowIndex}
            className={`bento-gallery__row bento-gallery__row--${row.type}`}
            style={{ width: `${row.width}px` }}
          >
            {row.type === 'row' ? (
              row.items.map((item) => <GalleryImage key={item.image._key} item={item} />)
            ) : (
              <>
                {row.portraitOffset === 0 && <GalleryImage item={row.items[0]} />}
                <div
                  className="bento-gallery__stack"
                  style={{
                    width: `${row.items.find((_, index) => index !== row.portraitOffset).width}px`,
                  }}
                >
                  {row.items
                    .filter((_, index) => index !== row.portraitOffset)
                    .map((item) => (
                      <GalleryImage key={item.image._key} item={item} />
                    ))}
                </div>
                {row.portraitOffset === 2 && <GalleryImage item={row.items[2]} />}
              </>
            )}
          </div>
        ))}
      </div>
    </section>
  );
}

export default BentoGallery;
