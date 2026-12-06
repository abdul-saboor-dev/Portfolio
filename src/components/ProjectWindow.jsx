import { createPortal } from 'react-dom';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { gsap } from '../animation/gsap.js';
import { projectExternalActions } from '../projects/actions.js';
import CaseStudyBlocks from './CaseStudyBlocks.jsx';
import BentoGallery from './BentoGallery.jsx';
import GalleryInspector from './GalleryInspector.jsx';
import LoadedImage from './LoadedImage.jsx';
import { displayImageUrl } from '../projects/media.js';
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
  sourceTitle,
  trigger,
  onRequestClose,
  onClosed,
}) {
  const sourceRef = useRef(source);
  const sourceTitleRef = useRef(sourceTitle);
  const dialogRef = useRef(null);
  const scrollRef = useRef(null);
  const coverRef = useRef(null);
  const titleRef = useRef(null);
  const closeRef = useRef(null);
  const timelineRef = useRef(null);
  const overlayRef = useRef(null);
  const hiddenSourceRef = useRef(null);
  const titleOpacityRef = useRef(null);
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
    if (hiddenSourceRef.current) {
      const { card, cardOpacity, title, titleOpacity } = hiddenSourceRef.current;
      card.style.opacity = cardOpacity;
      if (title) title.style.opacity = titleOpacity;
      hiddenSourceRef.current = null;
    }
    if (coverRef.current) coverRef.current.style.opacity = '';
    if (titleRef.current && titleOpacityRef.current != null) {
      titleRef.current.style.opacity = titleOpacityRef.current;
      titleOpacityRef.current = null;
    }
  };

  const animateImage = (from, to, onComplete, closing = false) => {
    const card = sourceRef.current?.closest('.projects__card, .projects__artwork');
    const field = card?.parentElement;
    const fieldBounds = rectOf(field);
    if (!card || !fieldBounds || sourceRef.current?.dataset.imageState !== 'ready') {
      onComplete();
      return;
    }

    const stage = document.createElement('div');
    Object.assign(stage.style, {
      position: 'fixed',
      left: `${fieldBounds.left}px`,
      top: `${fieldBounds.top}px`,
      width: `${fieldBounds.width}px`,
      height: `${fieldBounds.height}px`,
      perspective: getComputedStyle(field).perspective,
      overflow: 'visible',
      pointerEvents: 'none',
      zIndex: '2147483647',
    });
    stage.setAttribute('aria-hidden', 'true');
    stage.dataset.sharedProjectStage = closing ? 'closing' : 'opening';
    const sharedCard = card.cloneNode(true);
    sharedCard.dataset.sharedProjectCard = 'true';
    sharedCard.style.visibility = 'visible';
    sharedCard.style.opacity = '1';
    sharedCard.style.pointerEvents = 'none';
    stage.append(sharedCard);

    const sourceTitleBounds = rectOf(sourceTitleRef.current);
    const destinationTitleBounds = rectOf(titleRef.current);
    const sourceTitleStyle = sourceTitleBounds
      ? getComputedStyle(sourceTitleRef.current)
      : null;
    const destinationTitleStyle = destinationTitleBounds
      ? getComputedStyle(titleRef.current)
      : null;
    let sharedTitle = null;
    if (sourceTitleBounds && destinationTitleBounds) {
      sharedTitle = document.createElement('span');
      sharedTitle.dataset.sharedProjectTitle = 'true';
      sharedTitle.textContent = project.title;
      Object.assign(sharedTitle.style, {
        position: 'absolute',
        display: 'block',
        margin: '0',
        left: `${sourceTitleBounds.left - fieldBounds.left}px`,
        top: `${sourceTitleBounds.top - fieldBounds.top}px`,
        width: `${sourceTitleBounds.width}px`,
        fontFamily: sourceTitleStyle.fontFamily,
        fontSize: sourceTitleStyle.fontSize,
        fontWeight: sourceTitleStyle.fontWeight,
        lineHeight: sourceTitleStyle.lineHeight,
        textTransform: closing
          ? destinationTitleStyle.textTransform
          : sourceTitleStyle.textTransform,
        color: 'var(--ink)',
        whiteSpace: 'nowrap',
        pointerEvents: 'none',
        zIndex: '2147483647',
      });
      stage.append(sharedTitle);
    }
    dialogRef.current.append(stage);
    overlayRef.current = stage;
    hiddenSourceRef.current = {
      card,
      cardOpacity: card.style.opacity,
      title: sourceTitleRef.current,
      titleOpacity: sourceTitleRef.current?.style.opacity,
    };
    card.style.opacity = '0';
    if (sourceTitleRef.current) sourceTitleRef.current.style.opacity = '0';
    if (coverRef.current) coverRef.current.style.opacity = '0';
    if (titleRef.current) {
      titleOpacityRef.current = titleRef.current.style.opacity;
      titleRef.current.style.opacity = '0';
    }

    const galleryState = {
      left: '50%',
      top: '50%',
      width: card.offsetWidth,
      height: card.offsetHeight,
      xPercent: -50,
      yPercent: -50,
      x: gsap.getProperty(card, 'x'),
      y: gsap.getProperty(card, 'y'),
      z: gsap.getProperty(card, 'z'),
      rotationY: gsap.getProperty(card, 'rotationY'),
      rotationZ: gsap.getProperty(card, 'rotationZ'),
      scale: gsap.getProperty(card, 'scale'),
      borderRadius: getComputedStyle(card).borderRadius,
    };
    const editorialState = {
      left: to.left - fieldBounds.left + to.width / 2,
      top: to.top - fieldBounds.top + to.height / 2,
      width: to.width,
      height: to.height,
      xPercent: -50,
      yPercent: -50,
      x: 0,
      y: 0,
      z: 0,
      rotationY: 0,
      rotationZ: 0,
      scale: 1,
      borderRadius: '0px',
    };
    if (closing) {
      gsap.set(sharedCard, {
        ...editorialState,
        left: from.left - fieldBounds.left + from.width / 2,
        top: from.top - fieldBounds.top + from.height / 2,
        width: from.width,
        height: from.height,
      });
      if (sharedTitle)
        gsap.set(sharedTitle, {
          left: destinationTitleBounds.left - fieldBounds.left,
          top: destinationTitleBounds.top - fieldBounds.top,
          fontSize: destinationTitleStyle.fontSize,
          lineHeight: destinationTitleStyle.lineHeight,
        });
    }
    const timeline = gsap.timeline({
      onComplete: () => {
        clearOverlay();
        onComplete();
      },
    });
    const canvasColor = getComputedStyle(scrollRef.current).backgroundColor;
    const transparentCanvasColor = canvasColor.replace(/^rgb\((.*)\)$/, 'rgba($1, 0)');
    gsap.set(dialogRef.current, {
      backgroundColor: closing ? canvasColor : transparentCanvasColor,
    });
    timeline.to(
      dialogRef.current,
      {
        backgroundColor: closing ? transparentCanvasColor : canvasColor,
        duration: closing ? 0.2 : 0.25,
        ease: 'none',
      },
      closing ? 0.5 : 0.08,
    );
    timeline.to(
      sharedCard,
      {
        ...(closing ? galleryState : editorialState),
        duration: 0.72,
        ease: 'power3.inOut',
      },
      0,
    );
    if (sharedTitle)
      timeline.to(
        sharedTitle,
        {
          left:
            (closing ? sourceTitleBounds.left : destinationTitleBounds.left) -
            fieldBounds.left,
          top:
            (closing ? sourceTitleBounds.top : destinationTitleBounds.top) -
            fieldBounds.top,
          fontSize: closing ? sourceTitleStyle.fontSize : destinationTitleStyle.fontSize,
          lineHeight: closing
            ? sourceTitleStyle.lineHeight
            : destinationTitleStyle.lineHeight,
          duration: 0.66,
          ease: 'power3.inOut',
        },
        0,
      );
    if (sharedTitle) {
      timeline.set(
        sharedTitle,
        {
          textTransform: closing
            ? sourceTitleStyle.textTransform
            : destinationTitleStyle.textTransform,
        },
        closing ? 0.56 : 0.58,
      );
      if (!closing) timeline.to(sharedTitle, { opacity: 0, duration: 0.14 }, 0.58);
    }
    timeline.to(
      [closeRef.current, scrollRef.current],
      { opacity: closing ? 0 : 1, duration: closing ? 0.18 : 0.22, ease: 'none' },
      closing ? 0 : 0.48,
    );
    if (!closing && titleRef.current)
      timeline.to(titleRef.current, { opacity: 1, duration: 0.14 }, 0.58);
    timelineRef.current = timeline;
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
        animateImage(
          destination,
          origin,
          () => {
            finishClose();
          },
          true,
        );
      } else if (reduced()) finishClose();
      else
        gsap.to([scroller, closeRef.current], {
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
    const origin = rectOf(sourceRef.current);
    const destination = rectOf(coverRef.current);
    if (
      origin &&
      destination &&
      sourceRef.current?.dataset.imageState === 'ready' &&
      !reduced()
    ) {
      gsap.set([closeRef.current, scrollRef.current], { opacity: 0 });
      animateImage(origin, destination, () => {});
    } else if (reduced()) {
      gsap.set(dialog, { y: 0 });
    } else {
      dialog.style.background = 'var(--canvas)';
      timelineRef.current = gsap.fromTo(
        scrollRef.current,
        { y: '5vh', opacity: 0 },
        { y: 0, opacity: 1, duration: 0.48, ease: 'power3.out' },
      );
    }
    return () => {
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
      data-record-id={project?._id}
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
            <h1 ref={titleRef} data-cms-edit={`${editSource}title`}>
              {project.title}
            </h1>
            <div className="project-window__opening">
              <div className="project-window__cover" ref={coverRef}>
                <LoadedImage
                  data-cms-edit={`${editSource}${kind === 'creative' ? 'artwork' : 'desktopPreview'}`}
                  src={displayImageUrl(
                    kind === 'creative' ? project.artworkUrl : project.desktopPreviewUrl,
                    kind === 'creative' ? 1200 : 1800,
                  )}
                  fallbackSrc={source?.currentSrc || undefined}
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
