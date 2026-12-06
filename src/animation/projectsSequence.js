import { gsap } from './gsap.js';

const clamp = gsap.utils.clamp;
const smooth = (value) => {
  const t = clamp(0, 1, value);
  return t * t * (3 - 2 * t);
};

/* Signed distance is the sole source of card transforms on both sides. */
export function perspectiveCard(relative, fieldWidth, fieldHeight, direction = 1) {
  const distance = Math.abs(relative);
  const side = Math.sign(relative) * direction;
  const mobile = fieldWidth < 620;
  // Open a clear passage at half progress, then settle into a compact side stack.
  // The same curve serves passed and upcoming cards, so neither crosses the other.
  const spread = Math.min(fieldWidth * (mobile ? 0.31 : 0.37), mobile ? 115 : 285);
  const lateral = Math.tanh(distance * 3) / Math.tanh(3);
  const baseTilt = -direction * 6;
  return {
    x: side * spread * lateral,
    y: distance * fieldHeight * (mobile ? 0.025 : 0.035),
    z: -distance * (mobile ? 170 : 260),
    rotationY: baseTilt + side * Math.min(40, distance * 17),
    rotationZ: -direction * 0.8 + side * Math.min(5, distance * 1.8),
    scale: Math.max(mobile ? 0.36 : 0.42, 1 - distance * (mobile ? 0.9 : 0.22)),
    opacity: Math.max(0, 1 - distance * 0.34),
    visible: distance < 2.95,
  };
}

export function createProjectsSequence(root) {
  const scene = root.querySelector('.projects');
  const skills = root.querySelector('.skills-stage');
  const skillsCopy = skills?.querySelector('.skills-stage__copy');
  const skillsHeader = skills?.querySelector('.skills-stage__header');
  const icons = [...(skills?.querySelectorAll('[data-skill-index]') ?? [])];
  const build = scene?.querySelector('.projects__chapter--build');
  const design = scene?.querySelector('.projects__chapter--design');
  const cards = () => [...scene.querySelectorAll('[data-project-card]')];
  const arts = () => [...scene.querySelectorAll('[data-artwork]')];
  const buildDetails = () => [...scene.querySelectorAll('[data-project-detail]')];
  const artDetails = () => [...scene.querySelectorAll('[data-art-detail]')];
  const buildField = scene?.querySelector('.projects__field--build');
  const artField = scene?.querySelector('.projects__field--design');
  const indicator = scene?.querySelector('.projects__indicator');
  const buildControls = scene?.querySelectorAll(
    '.projects__chapter--build .projects__controls, .projects__chapter--build .projects__continue',
  );
  const designControls = scene?.querySelectorAll(
    '.projects__chapter--design .projects__controls, .projects__chapter--design .projects__continue',
  );
  const developmentLabel = indicator?.querySelector(
    '[data-projects-discipline="development"]',
  );
  const creativeLabel = indicator?.querySelector('[data-projects-discipline="creative"]');
  const buildCount = Number(scene?.dataset.projectCount || 0);
  const artCount = Number(scene?.dataset.artCount || 0);
  const projectIds = JSON.parse(scene?.dataset.projectIds || '[]');
  const artIds = JSON.parse(scene?.dataset.artIds || '[]');
  const buildStart = 0.85;
  const handoffStart = buildStart + buildCount + 0.35;
  const designStart = handoffStart + 1;
  const total = 3 + buildCount + artCount;
  let progress = 0;
  let currentBuild = -1;
  let currentArt = -1;
  let buildSize = { width: 1, height: 1 };
  let artSize = { width: 1, height: 1 };
  if (!scene || !skills || !build || !design)
    return {
      setProgress() {},
      resetBoundary() {},
      applyReduced() {},
      destroy() {},
      getDistance: () => 0,
      getAnchor: () => 0,
      total: 1,
    };

  const measureFields = () => {
    buildSize = { width: buildField.clientWidth, height: buildField.clientHeight };
    artSize = { width: artField.clientWidth, height: artField.clientHeight };
    arts().forEach((card) => {
      if (card.classList.contains('projects__artwork--ending')) return;
      const ratio = Number(card.dataset.artworkRatio) || 0.75;
      card.style.width = '';
      const baseWidth = Number.parseFloat(getComputedStyle(card).width);
      card.style.width = `${Math.max(1, Math.min((baseWidth * ratio) / 0.75, artSize.width * 0.85, (artSize.height - 16) * ratio))}px`;
      card.style.aspectRatio = String(ratio);
    });
  };
  measureFields();
  window.addEventListener('resize', measureFields);
  let currentWindow = { build: -1, design: -1 };
  let currentDensity = '';
  const onWindowReady = () => {
    if (
      Number(scene.dataset.projectCount) !== buildCount ||
      Number(scene.dataset.artCount) !== artCount
    )
      return;
    measureFields();
    setProgress(progress);
  };
  window.addEventListener('portfolio:projects-window-ready', onWindowReady);
  const controls = (kind, selected, max) => {
    const counter = scene.querySelector('[data-chapter-counter="' + kind + '"]');
    const previous = scene.querySelector('[data-chapter-previous="' + kind + '"]');
    const next = scene.querySelector('[data-chapter-next="' + kind + '"]');
    if (kind === 'build' && selected === currentBuild) return;
    if (kind === 'design' && selected === currentArt) return;
    counter.textContent =
      String(selected + 1).padStart(2, '0') + ' / ' + String(max + 1).padStart(2, '0');
    previous.disabled = selected === 0;
    next.disabled = selected === max;
    if (kind === 'build') currentBuild = selected;
    else currentArt = selected;
  };
  const details = (elements, position, reveal) => {
    elements.forEach((element) => {
      // The text withdraws before its neighbor arrives, while the cards keep
      // moving continuously. No two long descriptions occupy the same space.
      const index = Number(element.dataset.projectDetail ?? element.dataset.artDetail);
      const opacity = reveal * smooth((0.5 - Math.abs(index - position)) * 2);
      gsap.set(element, {
        opacity,
        y: (index - position) * 14,
        visibility: opacity > 0.005 ? 'visible' : 'hidden',
      });
      element.inert = opacity < 0.7;
      element.setAttribute('aria-hidden', String(element.inert));
    });
  };
  const field = (elements, size, position, direction, reveal) => {
    elements.forEach((card) => {
      const index = Number(card.dataset.projectCard ?? card.dataset.artwork);
      if (Math.abs(index - position) > 4.2) {
        if (card.style.visibility !== 'hidden') gsap.set(card, { visibility: 'hidden' });
        card.inert = true;
        if (card.getAttribute('aria-hidden') !== 'true')
          card.setAttribute('aria-hidden', 'true');
        return;
      }
      const geometry = perspectiveCard(
        index - position,
        size.width,
        size.height,
        direction,
      );
      gsap.set(card, {
        xPercent: -50,
        yPercent: -50,
        x: geometry.x,
        y: geometry.y,
        z: geometry.z,
        rotationY: geometry.rotationY,
        rotationZ: geometry.rotationZ,
        scale: geometry.scale,
        opacity: reveal * geometry.opacity,
        visibility: geometry.visible && reveal > 0.005 ? 'visible' : 'hidden',
        force3D: true,
      });
      const accessible =
        Math.abs(index - position) < 0.25 && reveal > 0.7 && geometry.visible;
      card.inert = !accessible;
      if (card.getAttribute('aria-hidden') !== String(!accessible))
        card.setAttribute('aria-hidden', String(!accessible));
      // Depth is resolved by the 3D field, not a rounded z-index that flips
      // abruptly when two cards exchange nearest status.
    });
  };
  const setProgress = (value) => {
    progress = clamp(0, 1, value);
    const u = progress * total;
    const exit = smooth((u - 0.1) / 0.72);
    const handoff = clamp(0, 1, u - handoffStart);
    const fieldArrival = smooth((u - 0.3) / 0.53);
    const editorialArrival = smooth((u - 0.66) / 0.17);
    const turn = smooth(handoff);
    const viewportHeight =
      window.__kineticViewport?.readStable?.().height || window.innerHeight;
    const compactHandoff = window.innerWidth <= 600 || viewportHeight < 500;
    const chapterTravel = viewportHeight * (compactHandoff ? 0.18 : 0.24);
    const buildPosition = clamp(0, buildCount, u - buildStart);
    const artPosition = clamp(0, artCount, u - designStart);
    const nextWindow = {
      build: Math.floor(buildPosition),
      design: Math.floor(artPosition),
    };
    if (
      nextWindow.build !== currentWindow.build ||
      nextWindow.design !== currentWindow.design
    ) {
      currentWindow = nextWindow;
      window.dispatchEvent(
        new CustomEvent('portfolio:projects-window', { detail: nextWindow }),
      );
    }
    gsap.set(scene, { autoAlpha: u > 0.01 ? 1 : 0 });
    scene.dataset.projectsState =
      u < buildStart
        ? 'build-entrance'
        : u < handoffStart
          ? 'development'
          : u < designStart
            ? 'handoff'
            : 'design';
    scene.dataset.buildProgress = buildPosition.toFixed(3);
    scene.dataset.artProgress = artPosition.toFixed(3);
    scene.dataset.timelineUnits = String(total);
    scene.dataset.projectsDiscipline = handoff < 0.5 ? 'development' : 'creative';
    indicator.setAttribute(
      'aria-label',
      `Projects, ${handoff < 0.5 ? 'Development' : 'Creative'}`,
    );
    const indicatorVisibility =
      1 - smooth((handoff - 0.12) / 0.3) + smooth((handoff - 0.58) / 0.3);
    gsap.set(indicator, {
      opacity: editorialArrival * indicatorVisibility,
    });
    gsap.set(developmentLabel, {
      opacity: 1 - smooth(handoff / 0.5),
      y: -6 * handoff,
    });
    gsap.set(creativeLabel, {
      opacity: smooth((handoff - 0.5) / 0.5),
      y: 6 * (1 - handoff),
    });
    icons.forEach((icon) => {
      const col = Number(icon.dataset.skillColumn || 0);
      const siblings = icon.parentElement?.children.length || 1;
      const signed = col - (siblings - 1) / 2;
      gsap.set(icon, {
        x: signed * icon.offsetWidth * exit * 0.72,
        y:
          exit *
          ((window.__kineticViewport?.readStable?.().height || window.innerHeight) *
            0.55 -
            Math.abs(signed) * icon.offsetHeight * 0.15),
        rotation: signed * exit * 24,
        scale: 1 - exit * 0.18,
        opacity: 1 - smooth((u - (compactHandoff ? 0.5 : 0.69)) / 0.18),
      });
    });
    gsap.set(skills, { autoAlpha: u < 0.86 ? 1 : 0 });
    gsap.set(skillsHeader, {
      y: -viewportHeight * 0.04 * exit,
      opacity: 1 - smooth((u - 0.4) / 0.18),
    });
    gsap.set(skillsCopy, {
      x: -window.innerWidth * (compactHandoff ? 0.02 : 0.055) * exit,
      y: -viewportHeight * 0.04 * exit,
      opacity: 1 - smooth((u - (compactHandoff ? 0.4 : 0.6)) / 0.2),
    });
    gsap.set(build, {
      autoAlpha: u > 0.3 ? 1 - smooth((handoff - 0.16) / 0.28) : 0,
      y: -chapterTravel * turn,
      z: -200 * turn,
      scale: 1 - 0.06 * turn,
      force3D: true,
    });
    gsap.set(design, {
      autoAlpha: smooth((handoff - 0.22) / 0.3),
      y: chapterTravel * (1 - turn),
      z: -200 * (1 - turn),
      scale: 0.94 + 0.06 * turn,
      force3D: true,
    });
    gsap.set(designControls, { opacity: smooth((handoff - 0.65) / 0.25) });
    gsap.set(buildControls, { opacity: editorialArrival });
    gsap.set(build.querySelector('.projects__editorial'), {
      x: -(1 - editorialArrival) * window.innerWidth * (compactHandoff ? 0.08 : 0.16),
      y: (1 - editorialArrival) * viewportHeight * 0.12,
      opacity: editorialArrival,
      scale: 0.96 + editorialArrival * 0.04,
      transformOrigin: 'left center',
    });
    gsap.set(design.querySelector('.projects__editorial'), {
      x: window.innerWidth * 0.06 * (1 - turn),
      y: 0,
      scale: 0.97 + 0.03 * turn,
    });
    gsap.set(buildField, {
      x:
        (1 - fieldArrival) * window.innerWidth * (compactHandoff ? 0.18 : 0.27) -
        window.innerWidth * 0.08 * turn,
      y:
        (1 - fieldArrival) *
        (compactHandoff ? viewportHeight * 0.1 : -viewportHeight * 0.05),
      z: -(1 - fieldArrival) * 320 - 120 * turn,
      scale: 1,
      rotationY: -12 * (1 - fieldArrival) - 6 * turn,
      opacity: fieldArrival,
    });
    gsap.set(artField, {
      x: -window.innerWidth * 0.12 * (1 - turn),
      y: 0,
      z: -120 * (1 - turn),
      scale: 0.94 + 0.06 * turn,
      rotationY: 6 * (1 - turn),
    });
    build.inert = editorialArrival < 0.95 || handoff > 0.4;
    design.inert = handoff < 0.8;
    build.setAttribute('aria-hidden', String(build.inert));
    design.setAttribute('aria-hidden', String(design.inert));
    details(buildDetails(), buildPosition, 1);
    details(artDetails(), artPosition, 1);
    const density = `${build.querySelector('.projects__detail[aria-hidden="false"]')?.dataset.dense || 'false'}:${design.querySelector('.projects__detail[aria-hidden="false"]')?.dataset.dense || 'false'}`;
    if (density !== currentDensity) {
      currentDensity = density;
      measureFields();
    }
    field(cards(), buildSize, buildPosition, 1, 1);
    field(arts(), artSize, artPosition, -1, 1);
    controls('build', Math.round(buildPosition), buildCount);
    controls('design', Math.round(artPosition), artCount);
    scene.dataset.artIndex = String(Math.round(artPosition));
    scene.dataset.buildSelectedId = projectIds[Math.round(buildPosition)] || '';
    scene.dataset.artSelectedId = artIds[Math.round(artPosition)] || '';
    scene.inert = u < 0.35;
    scene.setAttribute('aria-hidden', String(scene.inert));
  };
  return {
    setProgress,
    rebuild: measureFields,
    resetBoundary() {
      gsap.set(scene, { autoAlpha: 0 });
      scene.inert = true;
      scene.setAttribute('aria-hidden', 'true');
      if (progress > 0) {
        gsap.set(skills, { autoAlpha: 1 });
        gsap.set([skillsHeader, skillsCopy], { clearProps: 'x,y,opacity' });
        gsap.set(icons, { clearProps: 'x,y,rotation,scale,opacity' });
        progress = 0;
      }
    },
    applyReduced() {
      scene.inert = false;
      scene.setAttribute('aria-hidden', 'false');
      scene.querySelector('.projects__scene').inert = true;
      scene.querySelector('.projects__reduced').inert = false;
    },
    destroy({ preserveScene = false } = {}) {
      window.removeEventListener('resize', measureFields);
      window.removeEventListener('portfolio:projects-window-ready', onWindowReady);
      if (preserveScene) return;
      gsap.set(
        [
          scene,
          skills,
          skillsHeader,
          skillsCopy,
          ...icons,
          ...cards(),
          ...arts(),
          ...buildDetails(),
          ...artDetails(),
          build,
          design,
          indicator,
          developmentLabel,
          creativeLabel,
          ...designControls,
          ...buildControls,
        ],
        { clearProps: 'all' },
      );
    },
    getDistance: () =>
      Math.round(
        (window.__kineticViewport?.readStable?.().height || window.innerHeight) *
          total *
          0.83,
      ),
    getRecordAnchor: (kind, index) =>
      kind === 'project'
        ? buildStart + clamp(0, buildCount, index)
        : designStart + clamp(0, artCount, index),
    getAnchor: (destination) => {
      const u = progress * total;
      const p = clamp(0, buildCount, u - buildStart);
      if (destination === 'build') return buildStart + 0.05;
      if (destination === 'design') return designStart + 0.05;
      if (destination === 'end') return total - 0.03;
      if (destination === 'next')
        return buildStart + Math.min(buildCount, Math.floor(p + 0.18) + 1);
      if (destination === 'previous')
        return buildStart + Math.max(0, Math.ceil(p - 0.18) - 1);
      const a = clamp(0, artCount, u - designStart);
      if (destination === 'art-next')
        return designStart + Math.min(artCount, Math.floor(a + 0.18) + 1);
      if (destination === 'art-previous')
        return designStart + Math.max(0, Math.ceil(a - 0.18) - 1);
      return buildStart;
    },
    total,
  };
}
