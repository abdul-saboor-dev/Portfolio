import { createPortal } from 'react-dom';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { gsap } from '../animation/gsap.js';
import { projectExternalActions } from '../projects/actions.js';
import CaseStudyBlocks from './CaseStudyBlocks.jsx';
import BentoGallery from './BentoGallery.jsx';
import GalleryInspector from './GalleryInspector.jsx';
import LoadedImage from './LoadedImage.jsx';
import '../styles/project-window.css';

function rectOf(element) {
  const rect = element?.getBoundingClientRect();
  return rect && rect.width && rect.height ? rect : null;
}

function ProjectWindow({
  project,
  kind,
  mode,
  source,
  trigger,
  onRequestClose,
  onClosed,
}) {
  const sourceRef = useRef(source);
  const dialogRef = useRef(null);
  const scrollRef = useRef(null);
  const coverRef = useRef(null);
  const closeRef = useRef(null);
  const timelineRef = useRef(null);
  const overlayRef = useRef(null);
  const closingRef = useRef(false);
  const scrollYRef = useRef(0);
  const overflowRef = useRef('');
  const [inspector, setInspector] = useState(null);
  const actions = project ? projectExternalActions(project, kind) : null;
  const editSource = project
    ? `${kind === 'creative' ? 'creativeWork' : 'project'}|${project._id}|`
    : '';
  const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

  const clearOverlay = () => {
    overlayRef.current?.remove();
    overlayRef.current = null;
    if (sourceRef.current) sourceRef.current.style.opacity = '';
    if (coverRef.current) coverRef.current.style.opacity = '';
  };

  const makeOverlay = (from) => {
    if (!project?.desktopPreviewUrl && !project?.artworkUrl) return null;
    const image = document.createElement('img');
    image.src =
      sourceRef.current?.currentSrc ||
      (kind === 'creative' ? project.artworkUrl : project.desktopPreviewUrl);
    image.alt = '';
    Object.assign(image.style, {
      position: 'fixed',
      left: `${from.left}px`,
      top: `${from.top}px`,
      width: `${from.width}px`,
      height: `${from.height}px`,
      objectFit: 'contain',
      borderRadius: '14px',
      zIndex: '2147483647',
      pointerEvents: 'none',
      boxShadow: '0 15px 28px rgb(0 0 0 / 0.13)',
    });
    dialogRef.current.append(image);
    overlayRef.current = image;
    return image;
  };

  const animateImage = (from, to, onComplete) => {
    const overlay = makeOverlay(from);
    if (!overlay) {
      onComplete();
      return;
    }
    if (sourceRef.current) sourceRef.current.style.opacity = '0';
    if (coverRef.current) coverRef.current.style.opacity = '0';
    timelineRef.current = gsap.to(overlay, {
      left: to.left,
      top: to.top,
      width: to.width,
      height: to.height,
      rotationY: 0,
      duration: 0.72,
      ease: 'power3.inOut',
      onComplete: () => {
        clearOverlay();
        onComplete();
      },
    });
  };

  const finishClose = () => {
    clearOverlay();
    if (dialogRef.current?.open) dialogRef.current.close();
    document.documentElement.style.overflow = overflowRef.current;
    window.scrollTo(0, scrollYRef.current);
    requestAnimationFrame(() => trigger?.focus({ preventScroll: true }));
    onClosed();
  };

  const close = () => {
    if (inspector) {
      window.dispatchEvent(new Event('portfolio:gallery-inspector-close'));
      return;
    }
    if (closingRef.current) return;
    closingRef.current = true;
    timelineRef.current?.kill();
    clearOverlay();
    const dialog = dialogRef.current;
    const scroller = scrollRef.current;
    const depart = () => {
      const destination = rectOf(coverRef.current);
      const origin = rectOf(sourceRef.current);
      if (
        origin &&
        destination &&
        sourceRef.current?.dataset.imageState === 'ready' &&
        !reduced()
      ) {
        animateImage(destination, origin, () => {
          finishClose();
        });
        gsap.to([closeRef.current, scroller], {
          opacity: 0,
          duration: 0.45,
          ease: 'power2.in',
        });
      } else if (reduced()) finishClose();
      else
        gsap.to(dialog, {
          y: '-5vh',
          opacity: 0,
          duration: 0.38,
          ease: 'power2.in',
          onComplete: finishClose,
        });
    };
    if (scroller?.scrollTop > 4 && !reduced()) {
      timelineRef.current = gsap.to(scroller, {
        scrollTop: 0,
        duration: 0.38,
        ease: 'power2.inOut',
        onComplete: depart,
      });
    } else depart();
  };

  useLayoutEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return undefined;
    scrollYRef.current = window.scrollY;
    overflowRef.current = document.documentElement.style.overflow;
    document.documentElement.style.overflow = 'hidden';
    dialog.showModal();
    dialog.focus({ preventScroll: true });
    gsap.set(dialog, { y: 0, opacity: 1 });
    const frame = requestAnimationFrame(() => {
      const origin = rectOf(sourceRef.current);
      const destination = rectOf(coverRef.current);
      if (origin && destination && !reduced()) {
        const surfaces = [closeRef.current, scrollRef.current];
        gsap.set(surfaces, { opacity: 0 });
        animateImage(origin, destination, () => {});
        gsap.to(surfaces, {
          opacity: 1,
          duration: 0.48,
          delay: 0.14,
          ease: 'power2.out',
        });
      } else if (reduced()) {
        gsap.set(dialog, { y: 0 });
      } else {
        timelineRef.current = gsap.fromTo(
          dialog,
          { y: '5vh' },
          {
            y: 0,
            duration: 0.48,
            ease: 'power3.out',
          },
        );
      }
    });
    return () => {
      cancelAnimationFrame(frame);
      timelineRef.current?.kill();
      clearOverlay();
      if (dialog.open) dialog.close();
      document.documentElement.style.overflow = overflowRef.current;
    };
    // Opening is intentionally owned by this mount. Gallery changes do not restart it.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const onCloseSignal = () => close();
    window.addEventListener('portfolio:project-window-close', onCloseSignal);
    return () =>
      window.removeEventListener('portfolio:project-window-close', onCloseSignal);
  });

  return createPortal(
    <dialog
      ref={dialogRef}
      className="project-window"
      data-kind={kind}
      data-mode={mode}
      tabIndex={-1}
      aria-label={
        project
          ? `${project.title} ${mode === 'caseStudy' ? 'case study' : 'details'}`
          : 'Project unavailable'
      }
      onCancel={(event) => {
        event.preventDefault();
        onRequestClose();
      }}
      onKeyDown={(event) => {
        if (event.key === 'Escape') {
          event.preventDefault();
          onRequestClose();
        }
      }}
    >
      <button
        ref={closeRef}
        type="button"
        className="project-window__back"
        onClick={onRequestClose}
      >
        <span aria-hidden="true">←</span> Go Back
      </button>
      <div ref={scrollRef} className="project-window__scroll">
        {project ? (
          <article className="project-window__article">
            <p
              className="project-window__eyebrow"
              data-cms-edit={`${editSource}category`}
            >
              {kind === 'creative' ? 'Creative' : 'Development'} <span>·</span>{' '}
              {project.category}
            </p>
            <h1 data-cms-edit={`${editSource}title`}>{project.title}</h1>
            <div className="project-window__opening">
              <div className="project-window__cover" ref={coverRef}>
                <LoadedImage
                  data-cms-edit={`${editSource}${kind === 'creative' ? 'artwork' : 'desktopPreview'}`}
                  src={
                    kind === 'creative' ? project.artworkUrl : project.desktopPreviewUrl
                  }
                  alt={
                    kind === 'creative'
                      ? project.alt || project.title
                      : project.imageAlt || project.title
                  }
                  width={
                    kind === 'creative'
                      ? undefined
                      : project.desktopPreviewWidth || undefined
                  }
                  height={
                    kind === 'creative'
                      ? undefined
                      : project.desktopPreviewHeight || undefined
                  }
                  draggable="false"
                  loading="eager"
                  style={{
                    aspectRatio:
                      kind === 'creative'
                        ? project.artworkRatio || 0.75
                        : project.desktopPreviewWidth && project.desktopPreviewHeight
                          ? `${project.desktopPreviewWidth} / ${project.desktopPreviewHeight}`
                          : '16 / 9',
                  }}
                />
              </div>
              <div className="project-window__overview">
                <p
                  data-cms-edit={`${editSource}${kind === 'creative' ? 'description' : 'shortDescription'}`}
                >
                  {kind === 'creative' ? project.description : project.shortDescription}
                </p>
                {project.status && (
                  <small data-cms-edit={`${editSource}status`}>{project.status}</small>
                )}
                {project.projectRole && (
                  <small data-cms-edit={`${editSource}projectRole`}>
                    {project.projectRole}
                  </small>
                )}
                {(project.technologies?.length || project.tools?.length) > 0 && (
                  <p
                    className="project-window__technologies"
                    data-cms-edit={`${editSource}${kind === 'creative' ? (project.toolRefs?.length ? 'toolRefs' : 'tools') : project.technologyRefs?.length ? 'technologyRefs' : 'technologies'}`}
                  >
                    {(project.technologies || project.tools).join(' / ')}
                  </p>
                )}
                {(actions.live || actions.github) && (
                  <div className="project-window__actions">
                    {actions.live && (
                      <a
                        href={actions.live}
                        target="_blank"
                        rel="noreferrer"
                        data-cms-edit={`${editSource}${kind === 'creative' && !project.liveUrl ? 'externalUrl' : 'liveUrl'}`}
                      >
                        Live ↗
                      </a>
                    )}
                    {actions.github && (
                      <a
                        href={actions.github}
                        target="_blank"
                        rel="noreferrer"
                        data-cms-edit={`${editSource}githubUrl`}
                      >
                        GitHub ↗
                      </a>
                    )}
                  </div>
                )}
              </div>
            </div>
            {project.extendedDescription && (
              <section className="project-window__body" aria-label="Project overview">
                <p data-cms-edit={`${editSource}extendedDescription`}>
                  {project.extendedDescription}
                </p>
              </section>
            )}
            {mode === 'caseStudy' && (
              <CaseStudyBlocks
                project={project}
                kind={kind}
                onReturn={onRequestClose}
                onInspect={(index, trigger) =>
                  setInspector({ index, source: trigger.querySelector('img') })
                }
              />
            )}
            {mode === 'details' && (
              <BentoGallery
                gallery={project.gallery}
                editSource={`${editSource}gallery`}
                onInspect={(index, trigger) =>
                  setInspector({ index, source: trigger.querySelector('img') })
                }
              />
            )}
          </article>
        ) : (
          <div className="project-window__unavailable">
            <h1>Project unavailable.</h1>
            <p>This project is not published for exploration.</p>
          </div>
        )}
      </div>
      {inspector && (
        <GalleryInspector
          images={project.gallery.images}
          initialIndex={inspector.index}
          source={inspector.source}
          caseScrollerRef={scrollRef}
          onClosed={() => {
            setInspector(null);
            if (!window.location.pathname.startsWith('/projects/'))
              requestAnimationFrame(() =>
                window.dispatchEvent(new Event('portfolio:project-window-close')),
              );
          }}
        />
      )}
    </dialog>,
    document.body,
  );
}

export default ProjectWindow;
