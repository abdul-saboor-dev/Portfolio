import { createDataAttribute, enableVisualEditing } from '@sanity/visual-editing';

const annotate = () => {
  const hydratedTargets = [
    ['.kinetic-hero__introduction', 'profile|profile|heroIntroduction'],
    [
      '.kinetic-hero__statement-line [data-hero-statement]',
      'profile|profile|heroStatements',
    ],
  ];
  for (const [selector, source] of hydratedTargets) {
    document.querySelectorAll(selector).forEach((element) => {
      element.dataset.cmsEdit ||= source;
    });
  }
  const sections = ['home', 'about', 'education', 'skills', 'projects', 'contact'];
  document
    .querySelectorAll(
      '.hero-navigation__desktop .hero-navigation__label .hero-navigation__weight-layer',
    )
    .forEach((element, index) => {
      if (sections[index])
        element.dataset.cmsEdit ||= `siteSettings|siteSettings|navigationLabels.${sections[index]}`;
    });
  document
    .querySelectorAll(
      '.hero-navigation__dialog nav li .hero-navigation__item > span:last-child',
    )
    .forEach((element, index) => {
      if (sections[index])
        element.dataset.cmsEdit ||= `siteSettings|siteSettings|navigationLabels.${sections[index]}`;
    });
  document
    .querySelector('.kinetic-hero__actions .kinetic-hero__action:first-child')
    ?.setAttribute('data-cms-edit', 'profile|profile|projectsAction.label');
  document.querySelectorAll('[data-cms-edit]:not([data-sanity])').forEach((element) => {
    const [type, id, path] = element.dataset.cmsEdit.split('|');
    if (!type || !id || !path) return;
    element.dataset.sanity = String(
      createDataAttribute({ type, id, path, baseUrl: window.__PORTFOLIO_STUDIO_URL__ }),
    );
  });
};
let pendingNavigation = false;
const navigateToLocation = () => {
  const url = new URL(location.href);
  const type = url.searchParams.get('cmsType');
  const id = url.searchParams.get('cmsId');
  if (type && id) {
    const selector = {
      education: '[data-education-record]',
      project: '[data-project-card]',
      creativeWork: '[data-artwork]',
    }[type];
    if (
      selector &&
      ![...document.querySelectorAll(selector)].some(
        (item) => item.dataset.recordId?.replace(/^drafts\./, '') === id,
      )
    ) {
      pendingNavigation = true;
      return;
    }
    pendingNavigation = false;
    window.dispatchEvent(
      new CustomEvent('kinetic:preview-navigate', { detail: { type, id } }),
    );
  } else if (url.hash)
    window.dispatchEvent(
      new CustomEvent('kinetic:navigate-section', {
        detail: { id: url.hash.slice(1) },
      }),
    );
};

annotate();
const observer = new MutationObserver(() => {
  annotate();
  if (pendingNavigation) navigateToLocation();
});
// Project windows render in a portal beside #root, so include them in click-to-edit.
observer.observe(document.body, { childList: true, subtree: true });
const onContentUpdated = () => {
  annotate();
  if (pendingNavigation) navigateToLocation();
};
window.addEventListener('portfolio:content-updated', onContentUpdated);
document
  .getElementById('root')
  ?.addEventListener('kinetic:scroll-identity-ready', navigateToLocation);
if (document.querySelector('.kinetic-hero')?.dataset.scrollIdentity === 'ready')
  queueMicrotask(navigateToLocation);

const disable =
  window.parent === window
    ? () => {}
    : enableVisualEditing({
        history: {
          subscribe: (navigate) => {
            const handler = () => navigate({ type: 'pop', url: location.href });
            addEventListener('popstate', handler);
            return () => removeEventListener('popstate', handler);
          },
          update: (update) => {
            if (update.type === 'push') history.pushState(null, '', update.url);
            if (update.type === 'replace') history.replaceState(null, '', update.url);
            navigateToLocation();
          },
        },
        refresh: () => {
          window.dispatchEvent(new Event('portfolio:preview-refresh'));
          return false;
        },
        onPerspectiveChange: async (perspective) => {
          const value = Array.isArray(perspective) ? perspective.join(',') : perspective;
          const response = await fetch(
            `/api/draft-mode/perspective?perspective=${encodeURIComponent(value)}`,
            { credentials: 'same-origin', cache: 'no-store' },
          );
          if (response.status === 200)
            window.dispatchEvent(new Event('portfolio:preview-refresh'));
        },
      });

addEventListener(
  'pagehide',
  () => {
    observer.disconnect();
    window.removeEventListener('portfolio:content-updated', onContentUpdated);
    document
      .getElementById('root')
      ?.removeEventListener('kinetic:scroll-identity-ready', navigateToLocation);
    disable();
  },
  { once: true },
);
