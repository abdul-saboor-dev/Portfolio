import {
  Suspense,
  lazy,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from 'react';
import ViewerCloseButton from './ViewerCloseButton.jsx';
import { galleryWindow } from '../projects/galleryWindow.js';
import { projectExternalActions, projectWindowMode } from '../projects/actions.js';
import LoadedImage from './LoadedImage.jsx';
import { displayImageUrl } from '../projects/media.js';
import '../styles/projects.css';

const loadProjectWindow = () => import('./ProjectWindow.jsx');
const ProjectWindow = lazy(loadProjectWindow);

const subscribe = () => () => {};
const subscribeReducedMotion = (notify) => {
  const media = window.matchMedia('(prefers-reduced-motion: reduce)');
  media.addEventListener('change', notify);
  return () => media.removeEventListener('change', notify);
};
const navigate = (destination) =>
  window.dispatchEvent(
    new CustomEvent('kinetic:projects-navigate', { detail: { destination } }),
  );

function ProjectImage({ project, priority = false }) {
  return project.desktopPreviewUrl ? (
    <LoadedImage
      data-cms-edit={`project|${project._id}|desktopPreview`}
      src={displayImageUrl(project.desktopPreviewUrl, 1200)}
      alt={project.imageAlt || project.title + ' screenshot'}
      loading={priority ? 'eager' : 'lazy'}
      draggable="false"
    />
  ) : (
    <span
      className="projects__image-fallback"
      role="img"
      aria-label={'Screenshot unavailable for ' + project.title}
    >
      {project.title}
    </span>
  );
}

function DemoPoster({ work }) {
  return (
    <div
      className={'projects__poster projects__poster--' + work._id}
      role="img"
      aria-label={work.title + ', editorial artwork'}
    >
      <small>
        EXHIBITION <span>VOL. 01</span>
      </small>
      <strong>{work.title}</strong>
      <i aria-hidden="true" />
      <small>A STUDY IN FORM</small>
    </div>
  );
}
function Artwork({ work, priority = false }) {
  return work.artworkUrl ? (
    <LoadedImage
      src={displayImageUrl(work.artworkUrl, 960)}
      alt={work.alt || work.title}
      loading={priority ? 'eager' : 'lazy'}
      draggable="false"
      data-cms-edit={`creativeWork|${work._id}|artwork`}
    />
  ) : (
    <DemoPoster work={work} />
  );
}
function ProjectDetail({ project, uiLabels, onOpen }) {
  const actions = projectExternalActions(project);
  const mode = projectWindowMode(project);
  return (
    <>
      <p className="projects__category" data-cms-edit={`project|${project._id}|category`}>
        {project.category}
      </p>
      <h3 data-cms-edit={`project|${project._id}|title`}>{project.title}</h3>
      <p data-cms-edit={`project|${project._id}|shortDescription`}>
        {project.shortDescription}
      </p>
      {project.status && (
        <small data-cms-edit={`project|${project._id}|status`}>{project.status}</small>
      )}
      {project.technologies?.length > 0 && (
        <p
          className="projects__tech"
          data-cms-edit={`project|${project._id}|${project.technologyRefs?.length ? 'technologyRefs' : 'technologies'}`}
        >
          {project.technologies.join(' / ')}
        </p>
      )}
      <div className="projects__links">
        {actions.live && (
          <a
            href={actions.live}
            target="_blank"
            rel="noreferrer"
            data-cms-edit={`project|${project._id}|liveUrl`}
          >
            {uiLabels?.live || 'Live'} ↗
          </a>
        )}
        {actions.github && (
          <a
            href={actions.github}
            target="_blank"
            rel="noreferrer"
            data-cms-edit={`project|${project._id}|githubUrl`}
          >
            {uiLabels?.github || 'GitHub'} ↗
          </a>
        )}
        {mode && onOpen && (
          <button
            type="button"
            onClick={(event) => onOpen(project, 'development', event.currentTarget)}
            onPointerEnter={loadProjectWindow}
            onFocus={loadProjectWindow}
          >
            {mode === 'caseStudy' ? 'Case Study' : 'Details'} ↗
          </button>
        )}
      </div>
    </>
  );
}
function ChapterControls({ kind, total }) {
  return (
    <div className="projects__controls">
      <div className="projects__nav">
        <button
          type="button"
          data-chapter-previous={kind}
          aria-label={kind === 'build' ? 'Previous project' : 'Previous artwork'}
          onClick={() => navigate(kind === 'build' ? 'previous' : 'art-previous')}
        >
          ←
        </button>
        <output data-chapter-counter={kind}>01 / {String(total).padStart(2, '0')}</output>
        <button
          type="button"
          data-chapter-next={kind}
          aria-label={kind === 'build' ? 'Next project' : 'Next artwork'}
          onClick={() => navigate(kind === 'build' ? 'next' : 'art-next')}
        >
          →
        </button>
      </div>
    </div>
  );
}
function ChapterContinue({ kind, disabled = false, label = 'Continue' }) {
  return (
    <button
      type="button"
      className="projects__continue"
      disabled={disabled}
      onClick={() => navigate(kind === 'build' ? 'design' : 'end')}
    >
      {label} <span aria-hidden="true">→</span>
    </button>
  );
}
function ProjectsSection({
  projects,
  creativeWork,
  copy,
  indicator = 'Projects',
  uiLabels,
}) {
  const mounted = useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  );
  const reducedMotion = useSyncExternalStore(
    subscribeReducedMotion,
    () => window.matchMedia('(prefers-reduced-motion: reduce)').matches,
    () => false,
  );
  const [viewId, setViewId] = useState(null);
  const [projectWindow, setProjectWindow] = useState(() => {
    const match = window.location.pathname.match(/^\/projects\/([^/]+)\/?$/);
    return match
      ? { slug: decodeURIComponent(match[1]), source: null, trigger: null }
      : null;
  });
  const [windowPosition, setWindowPosition] = useState({ build: 0, design: 0 });
  const dialogRef = useRef(null);
  const viewerCloseRef = useRef(null);
  const focusRef = useRef(null);
  const pointerRef = useRef(null);
  const viewerScrollRef = useRef(0);
  const work = creativeWork.find((item) => item._id === viewId) || null;
  const hasWork = Boolean(work);
  const buildWindow = galleryWindow(projects.length, windowPosition.build);
  const designWindow = galleryWindow(creativeWork.length, windowPosition.design);
  const windowRecord = projectWindow
    ? [
        ...projects.map((item) => ({ item, kind: 'development' })),
        ...creativeWork.map((item) => ({ item, kind: 'creative' })),
      ].find(({ item }) => item.slug === projectWindow.slug)
    : null;
  const windowMode = windowRecord && projectWindowMode(windowRecord.item);
  const openProject = (item, kind, trigger) => {
    if (!item.slug || !projectWindowMode(item) || projectWindow) return;
    const card = [
      ...document.querySelectorAll(
        kind === 'creative' ? '[data-artwork]' : '[data-project-card]',
      ),
    ].find((element) => element.dataset.recordId === item._id);
    const source = card?.querySelector('img') || null;
    const detail = [
      ...document.querySelectorAll(
        kind === 'creative' ? '[data-art-detail]' : '[data-project-detail]',
      ),
    ].find((element) => element.dataset.recordId === item._id);
    const sourceTitle = detail?.querySelector('h3') || null;
    window.history.pushState(
      { portfolioProjectWindow: true },
      '',
      `/projects/${encodeURIComponent(item.slug)}`,
    );
    setProjectWindow({ slug: item.slug, source, sourceTitle, trigger });
  };
  const requestProjectClose = () => {
    if (window.history.state?.portfolioProjectWindow) window.history.back();
    else {
      window.history.replaceState(null, '', '/');
      window.dispatchEvent(new Event('portfolio:project-window-close'));
    }
  };
  useEffect(() => {
    const onPopState = () => {
      const match = window.location.pathname.match(/^\/projects\/([^/]+)\/?$/);
      if (match) {
        const slug = decodeURIComponent(match[1]);
        if (!projectWindow) setProjectWindow({ slug, source: null, trigger: null });
      } else if (projectWindow) {
        window.dispatchEvent(new Event('portfolio:project-window-close'));
      }
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, [projectWindow]);
  useEffect(() => {
    const update = (event) => {
      const { build, design } = event.detail || {};
      setWindowPosition((current) =>
        current.build === build && current.design === design
          ? current
          : { build, design },
      );
    };
    window.addEventListener('portfolio:projects-window', update);
    return () => window.removeEventListener('portfolio:projects-window', update);
  }, []);
  useLayoutEffect(() => {
    window.dispatchEvent(new Event('portfolio:projects-window-ready'));
  }, [windowPosition, projects, creativeWork]);
  useEffect(() => {
    if (!hasWork || !dialogRef.current) return undefined;
    const dialog = dialogRef.current;
    const root = document.documentElement;
    const priorOverflow = root.style.overflow;
    viewerScrollRef.current = window.scrollY;
    root.style.overflow = 'hidden';
    dialog.showModal();
    requestAnimationFrame(() => viewerCloseRef.current?.focus());
    return () => {
      if (dialog.open) dialog.close();
      root.style.overflow = priorOverflow;
      window.scrollTo(0, viewerScrollRef.current);
      requestAnimationFrame(() => focusRef.current?.focus({ preventScroll: true }));
    };
  }, [viewId, hasWork]);
  if (!mounted) return null;
  return (
    <section
      id="projects"
      className="projects"
      aria-label="Projects"
      aria-hidden="true"
      inert
      data-projects-state="pending"
      data-project-count={projects.length}
      data-art-count={creativeWork.length}
      data-project-ids={JSON.stringify(projects.map((item) => item._id))}
      data-art-ids={JSON.stringify(creativeWork.map((item) => item._id))}
      data-timeline-units={3 + projects.length + creativeWork.length}
    >
      <div className="projects__scene">
        <h2 className="projects__indicator" aria-label="Projects, Development">
          <span
            aria-hidden="true"
            data-cms-edit="siteSettings|siteSettings|sectionIndicators.projects"
          >
            {indicator}
          </span>
          <span className="projects__indicator-dot" aria-hidden="true" />
          <span className="projects__indicator-discipline" aria-hidden="true">
            <span
              data-projects-discipline="development"
              data-cms-edit="projectsSettings|projectsSettings|developmentLabel"
            >
              {copy.developmentLabel}
            </span>
            <span
              data-projects-discipline="creative"
              data-cms-edit="projectsSettings|projectsSettings|creativeLabel"
            >
              {copy.creativeLabel}
            </span>
          </span>
        </h2>
        <section
          className="projects__chapter projects__chapter--build"
          aria-label="I Build"
          aria-hidden="true"
          inert
        >
          <div className="projects__body">
            <div className="projects__editorial">
              <div className="projects__details">
                {buildWindow
                  .filter((index) => index < projects.length)
                  .map((index) => {
                    const project = projects[index];
                    return (
                      <article
                        key={project._id}
                        className="projects__detail"
                        data-project-detail={index}
                        data-record-id={project._id}
                        data-dense={
                          project.shortDescription.length > 180 ||
                          project.technologies.length > 7 ||
                          project.title.length > 32
                        }
                        aria-hidden="true"
                        inert
                      >
                        <ProjectDetail
                          project={project}
                          uiLabels={uiLabels}
                          onOpen={openProject}
                        />
                      </article>
                    );
                  })}
              </div>
              <ChapterControls kind="build" total={projects.length + 1} />
            </div>
            <div
              className="projects__field projects__field--build"
              aria-label="Project screenshots"
            >
              {buildWindow
                .filter((index) => index < projects.length)
                .map((index) => {
                  const project = projects[index];
                  return (
                    <div
                      key={project._id}
                      className="projects__card"
                      data-project-card={index}
                      data-record-id={project._id}
                      aria-hidden="true"
                    >
                      <ProjectImage
                        project={project}
                        priority={Math.abs(index - windowPosition.build) <= 1}
                      />
                    </div>
                  );
                })}
              {buildWindow.includes(projects.length) && (
                <div
                  className="projects__card projects__card--ending"
                  data-project-card={projects.length}
                  aria-hidden="true"
                >
                  <small>TO BE CONTINUED</small>
                  <strong data-cms-edit="projectsSettings|projectsSettings|closingTitle">
                    {copy.closingTitle}
                  </strong>
                  <span data-cms-edit="projectsSettings|projectsSettings|closingDescription">
                    {copy.closingDescription}
                  </span>
                </div>
              )}
            </div>
          </div>
          <ChapterContinue kind="build" label={uiLabels?.continue} />
        </section>
        <section
          className="projects__chapter projects__chapter--design"
          aria-label="I Design"
          aria-hidden="true"
          inert
        >
          <div className="projects__body">
            <div
              className="projects__field projects__field--design"
              aria-label="Creative artworks"
              onPointerDown={(event) => {
                pointerRef.current = { x: event.clientX, y: event.clientY };
              }}
              onPointerUp={(event) => {
                if (!pointerRef.current) return;
                const dx = event.clientX - pointerRef.current.x;
                const dy = event.clientY - pointerRef.current.y;
                if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy) * 1.3)
                  navigate(dx < 0 ? 'art-next' : 'art-previous');
                pointerRef.current = null;
              }}
              onPointerCancel={() => {
                pointerRef.current = null;
              }}
            >
              {designWindow
                .filter((index) => index < creativeWork.length)
                .map((index) => {
                  const item = creativeWork[index];
                  return (
                    <div
                      key={item._id}
                      className="projects__artwork"
                      data-artwork={index}
                      data-record-id={item._id}
                      data-artwork-ratio={item.artworkRatio || 0.75}
                      aria-hidden="true"
                    >
                      <Artwork
                        work={item}
                        priority={Math.abs(index - windowPosition.design) <= 1}
                      />
                    </div>
                  );
                })}
              {designWindow.includes(creativeWork.length) && (
                <div
                  className="projects__artwork projects__artwork--ending"
                  data-artwork={creativeWork.length}
                  aria-hidden="true"
                >
                  <small>MORE TO COME</small>
                  <strong data-cms-edit="projectsSettings|projectsSettings|creativeClosingTitle">
                    {copy.creativeClosingTitle}
                  </strong>
                  <span data-cms-edit="projectsSettings|projectsSettings|creativeClosingDescription">
                    {copy.creativeClosingDescription}
                  </span>
                </div>
              )}
            </div>
            <div className="projects__editorial">
              <div className="projects__art-details">
                {designWindow
                  .filter((index) => index < creativeWork.length)
                  .map((index) => {
                    const item = creativeWork[index];
                    return (
                      <article
                        key={item._id}
                        className="projects__detail"
                        data-art-detail={index}
                        data-record-id={item._id}
                        data-dense={
                          item.description.length > 180 || item.title.length > 32
                        }
                        aria-hidden="true"
                        inert
                      >
                        <p
                          className="projects__category"
                          data-cms-edit={`creativeWork|${item._id}|category`}
                        >
                          {item.category}
                        </p>
                        <h3 data-cms-edit={`creativeWork|${item._id}|title`}>
                          {item.title}
                        </h3>
                        <p data-cms-edit={`creativeWork|${item._id}|description`}>
                          {item.description}
                        </p>
                        {item.tools?.length > 0 && (
                          <p
                            className="projects__tech"
                            data-cms-edit={`creativeWork|${item._id}|tools`}
                          >
                            {item.tools.join(' / ')}
                          </p>
                        )}
                        <div className="projects__links">
                          <button
                            type="button"
                            onClick={() => {
                              focusRef.current = document.activeElement;
                              setViewId(item._id);
                            }}
                          >
                            {uiLabels?.viewArtwork || 'View artwork'}
                          </button>
                          {projectExternalActions(item, 'creative').live && (
                            <a
                              href={projectExternalActions(item, 'creative').live}
                              target="_blank"
                              rel="noreferrer"
                              data-cms-edit={`creativeWork|${item._id}|${item.liveUrl ? 'liveUrl' : 'externalUrl'}`}
                            >
                              {uiLabels?.live || 'Live'} ↗
                            </a>
                          )}
                          {projectExternalActions(item, 'creative').github && (
                            <a
                              href={item.githubUrl}
                              target="_blank"
                              rel="noreferrer"
                              data-cms-edit={`creativeWork|${item._id}|githubUrl`}
                            >
                              {uiLabels?.github || 'GitHub'} ↗
                            </a>
                          )}
                          {projectWindowMode(item) && (
                            <button
                              type="button"
                              onClick={(event) =>
                                openProject(item, 'creative', event.currentTarget)
                              }
                              onPointerEnter={loadProjectWindow}
                              onFocus={loadProjectWindow}
                            >
                              {projectWindowMode(item) === 'caseStudy'
                                ? 'Case Study'
                                : 'Details'}{' '}
                              ↗
                            </button>
                          )}
                        </div>
                      </article>
                    );
                  })}
              </div>
              <ChapterControls kind="design" total={creativeWork.length + 1} />
            </div>
          </div>
          <ChapterContinue kind="design" label={uiLabels?.continue} />
        </section>
      </div>
      {reducedMotion && (
        <div className="projects__reduced">
          <h2>Projects · Development</h2>
          {projects.map((project) => (
            <article key={project._id}>
              <ProjectImage project={project} />
              <ProjectDetail project={project} uiLabels={uiLabels} onOpen={openProject} />
            </article>
          ))}
          <h3>{copy.closingTitle}</h3>
          <h2>Projects · Creative</h2>
          {creativeWork.map((item) => (
            <article key={item._id}>
              <Artwork work={item} />
              <h3>{item.title}</h3>
              <p>{item.description}</p>
            </article>
          ))}
          <h3>{copy.creativeClosingTitle}</h3>
        </div>
      )}
      {work && (
        <dialog
          ref={dialogRef}
          className="projects__viewer"
          aria-label={work.title}
          onClose={() => setViewId(null)}
        >
          <ViewerCloseButton
            ref={viewerCloseRef}
            label="Close artwork viewer"
            onClick={() => dialogRef.current?.close()}
          />
          {work.artworkUrl ? (
            <LoadedImage
              className="projects__viewer-image"
              src={work.fullSizeUrl || work.artworkUrl}
              fallbackSrc={work.artworkUrl}
              alt={work.alt || work.title}
              loading="eager"
              style={{ aspectRatio: work.fullSizeRatio || work.artworkRatio || 0.75 }}
            />
          ) : (
            <DemoPoster work={work} />
          )}
        </dialog>
      )}
      {projectWindow && (
        <Suspense fallback={null}>
          <ProjectWindow
            key={projectWindow.slug}
            project={windowMode ? windowRecord.item : null}
            kind={windowRecord?.kind}
            mode={windowMode}
            source={projectWindow.source}
            sourceTitle={projectWindow.sourceTitle}
            trigger={projectWindow.trigger}
            onRequestClose={requestProjectClose}
            onClosed={() => setProjectWindow(null)}
          />
        </Suspense>
      )}
    </section>
  );
}
export default ProjectsSection;
