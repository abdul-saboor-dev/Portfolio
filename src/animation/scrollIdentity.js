import { getAsMonogramLayout } from '../identity/asMonogram.js';
import {
  createEducationSequence,
  EDUCATION_ACTIVE_THRESHOLD,
  EDUCATION_CAROUSEL_END,
  EDUCATION_CAROUSEL_START,
  EDUCATION_INTRO_END,
} from './educationSequence.js';
import { gsap, ScrollTrigger } from './gsap.js';
import { createContactSequence } from './contactSequence.js';
import { createProjectsSequence } from './projectsSequence.js';
import {
  createSkillsSequence,
  SKILLS_ACTIVE_THRESHOLD,
  SKILLS_FORMATION_END,
} from './skillsSequence.js';

const A_SOURCE_ID = 'glyph-a-01';
const S_SOURCE_ID = 'glyph-s-01';
const GLYPH_SELECTOR = '[data-glyph-id]';
const WORDMARK_SELECTOR = '[data-testid="kinetic-wordmark"]';
const SUPPORT_SELECTOR = '.kinetic-hero__support';
const CUE_SELECTOR = '.kinetic-hero__scroll-cue';
const ABOUT_SELECTOR = '.kinetic-about';
const ABOUT_CONTENT_SELECTOR = '.kinetic-about__content';
const ABOUT_NARRATIVE_SELECTOR = '[data-about-narrative]';
const ABOUT_WORD_SELECTOR = '[data-about-word]';

const IDENTITY_SOURCE_DURATION = 0.94;
const ABOUT_REVEAL_START = 0.12;
const IDENTITY_HANDOFF = 0.42;
const READING_START = 0.425;
const READING_END = 0.9;
const ACTIVE_ABOUT_THRESHOLD = 0.22;
const UNREAD_PROGRESS = 0;
const READ_PROGRESS = 1;

const identityTime = (sourceTime) =>
  (sourceTime / IDENTITY_SOURCE_DURATION) * IDENTITY_HANDOFF;

const getVisibleViewportHeight = () =>
  window.__kineticViewport?.readStable?.().height ??
  window.visualViewport?.height ??
  window.innerHeight;

const getIdentityScrollDistance = () => {
  const compact = window.matchMedia('(max-width: 600px)').matches;
  const landscape = window.matchMedia(
    '(max-height: 540px) and (orientation: landscape)',
  ).matches;
  const multiplier = compact ? 2.85 : landscape ? 2.45 : 2.55;
  return Math.round(getVisibleViewportHeight() * multiplier);
};

const relativeRect = (rect, rootRect) => ({
  height: rect.height,
  left: rect.left - rootRect.left,
  top: rect.top - rootRect.top,
  width: rect.width,
});

const measureInkRect = (glyph) => {
  const marker = document.createElement('span');
  marker.setAttribute('aria-hidden', 'true');
  marker.style.cssText =
    'display:inline-block;width:0;height:0;padding:0;margin:0;line-height:0;vertical-align:baseline;';
  glyph.append(marker);
  const baseline = marker.getBoundingClientRect().top;
  marker.remove();

  const glyphRect = glyph.getBoundingClientRect();
  const style = getComputedStyle(glyph);
  const canvas = document.createElement('canvas');
  const context = canvas.getContext('2d');
  context.font = `${style.fontStyle} ${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
  const metrics = context.measureText(glyph.dataset.character ?? glyph.textContent);

  return {
    height: metrics.actualBoundingBoxAscent + metrics.actualBoundingBoxDescent,
    left: glyphRect.left - metrics.actualBoundingBoxLeft,
    top: baseline - metrics.actualBoundingBoxAscent,
    width: metrics.actualBoundingBoxLeft + metrics.actualBoundingBoxRight,
  };
};

const createDestination = (root) => {
  const destination = document.createElement('span');
  destination.className = 'kinetic-monogram__destination';
  destination.setAttribute('role', 'img');
  destination.setAttribute('aria-label', 'Abdul Saboor monogram');
  destination.setAttribute('aria-hidden', 'true');
  root.append(destination);
  return destination;
};

const configureCue = (cue) => {
  cue.hidden = false;
  cue.href = '#about';
  cue.removeAttribute('aria-hidden');
  cue.removeAttribute('tabindex');
  gsap.set(cue, { autoAlpha: 1, y: 0 });
};

const getGlyphTransform = ({ element, ink, target }) => {
  const scale = target.height / ink.height;
  const origin = {
    x: element.left + element.width / 2,
    y: element.top + element.height / 2,
  };
  const inkCenter = {
    x: ink.left + ink.width / 2,
    y: ink.top + ink.height / 2,
  };
  const targetCenter = {
    x: target.left + target.width / 2,
    y: target.top + target.height / 2,
  };

  return {
    scale,
    x: targetCenter.x - (origin.x + (inkCenter.x - origin.x) * scale),
    y: targetCenter.y - (origin.y + (inkCenter.y - origin.y) * scale),
  };
};

export function createScrollIdentity(root) {
  const glyphs = [...root.querySelectorAll(GLYPH_SELECTOR)];
  const aGlyph = root.querySelector(`#${A_SOURCE_ID}`);
  const sGlyph = root.querySelector(`#${S_SOURCE_ID}`);
  const wordmark = root.querySelector(WORDMARK_SELECTOR);
  const support = root.querySelector(SUPPORT_SELECTOR);
  const cue = root.querySelector(CUE_SELECTOR);
  const about = root.querySelector(ABOUT_SELECTOR);
  const aboutContent = about?.querySelector(ABOUT_CONTENT_SELECTOR);
  const aboutNarrative = about?.querySelector(ABOUT_NARRATIVE_SELECTOR);
  const educationStage = root.querySelector('.education-stage');
  const educationContent = educationStage?.querySelector('.education-stage__content');
  const skillsStage = root.querySelector('.skills-stage');
  const projectsStage = root.querySelector('.projects');
  const contactStage = root.querySelector('.contact');

  if (
    !aGlyph ||
    !sGlyph ||
    !wordmark ||
    !support ||
    !cue ||
    !about ||
    !aboutContent ||
    !aboutNarrative ||
    !educationStage ||
    !educationContent ||
    !skillsStage ||
    !projectsStage ||
    !contactStage ||
    glyphs.length !== 11
  ) {
    root.dataset.scrollIdentity = 'unavailable';
    return { destroy() {} };
  }

  const nonLogoGlyphs = glyphs.filter((glyph) => glyph !== aGlyph && glyph !== sGlyph);
  const upperExitGlyphs = nonLogoGlyphs.filter(
    (glyph) => Number(glyph.dataset.glyphIndex) < 5,
  );
  const lowerExitGlyphs = nonLogoGlyphs.filter(
    (glyph) => Number(glyph.dataset.glyphIndex) > 5,
  );
  const destination = createDestination(root);
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const geometry = { a: null, artwork: null, s: null };
  const phaseState = { hold: 0 };
  let aboutWords = [...about.querySelectorAll(ABOUT_WORD_SELECTOR)];
  let finalAccessibleState = false;
  let activeSection = null;
  let refreshState = { education: 0, identity: 0, skills: 0, projects: 0, contact: 0 };
  let resizeFrame = 0;
  let resizeTimer = 0;
  let resizeRestoredScroll = null;
  let resizeSourceScroll = null;
  let resizeState = null;
  let contentFrame = 0;
  let cueRevealTween;
  let timeline;
  let trigger;
  let scrollGeometryRevision = 0;
  let identityDistance = getIdentityScrollDistance();
  let educationDistance = 0;
  let skillsDistance = 0;
  let projectsDistance = 0;
  let contactDistance = 0;
  let totalDistance = identityDistance;

  configureCue(cue);
  root.dataset.scrollIdentity = 'preparing';
  root.dataset.scrollProgress = '0.000';
  root.dataset.identityHandoffProgress = IDENTITY_HANDOFF.toFixed(3);

  const clearIdentityTransforms = () => {
    gsap.set([aGlyph, sGlyph], { clearProps: 'transform' });
    gsap.set(sGlyph, { clearProps: 'webkitTextStrokeWidth' });
  };

  const measure = () => {
    const rootRect = root.getBoundingClientRect();
    const destinationRect = relativeRect(destination.getBoundingClientRect(), rootRect);
    const layout = getAsMonogramLayout(destinationRect.height);
    const measureGlyph = (glyph) => ({
      element: relativeRect(glyph.getBoundingClientRect(), rootRect),
      ink: relativeRect(measureInkRect(glyph), rootRect),
    });
    const aSource = measureGlyph(aGlyph);
    const sSource = measureGlyph(sGlyph);
    const aTarget = {
      height: layout.a.height,
      left: destinationRect.left + layout.a.left,
      top: destinationRect.top + layout.a.top,
      width: layout.a.width,
    };
    const sTarget = {
      height: layout.s.height,
      left: destinationRect.left + layout.s.left,
      top: destinationRect.top + layout.s.top,
      width: layout.s.width,
    };

    geometry.a = {
      target: aTarget,
      transform: getGlyphTransform({ ...aSource, target: aTarget }),
    };
    geometry.s = {
      separation: layout.separation,
      target: sTarget,
      transform: getGlyphTransform({ ...sSource, target: sTarget }),
    };
    geometry.artwork = {
      height: layout.height,
      left: destinationRect.left,
      top: destinationRect.top,
      width: layout.width,
    };

    root.dataset.monogramVisibleHeight = layout.height.toFixed(2);
    root.dataset.monogramVisibleWidth = layout.width.toFixed(2);
    for (const [glyph, item] of [
      [aGlyph, geometry.a],
      [sGlyph, geometry.s],
    ]) {
      glyph.dataset.monogramTargetLeft = item.target.left.toFixed(2);
      glyph.dataset.monogramTargetTop = item.target.top.toFixed(2);
      glyph.dataset.monogramTargetWidth = item.target.width.toFixed(2);
      glyph.dataset.monogramTargetHeight = item.target.height.toFixed(2);
    }
  };

  const syncAccessibleState = (progress) => {
    const nextFinal = progress >= IDENTITY_HANDOFF - 0.01;
    if (nextFinal !== finalAccessibleState) {
      finalAccessibleState = nextFinal;
      destination.setAttribute('aria-hidden', String(!nextFinal));
      if (nextFinal) wordmark.setAttribute('aria-hidden', 'true');
      else wordmark.removeAttribute('aria-hidden');
    }
  };

  const syncSceneAccessibility = (
    identityProgress,
    educationProgress = 0,
    skillsProgress = 0,
    projectsProgress = 0,
    contactProgress = 0,
  ) => {
    const contactAccessible = contactProgress > 0.5;
    const projectsAccessible =
      projectsProgress * Number(projectsStage.dataset.timelineUnits || 1) > 0.78 &&
      !contactAccessible;
    const skillsAccessible = skillsProgress > 0.12 && !projectsAccessible;
    const educationAccessible =
      educationProgress > 0.03 && !skillsAccessible && !projectsAccessible;
    const aboutAccessible =
      identityProgress >= ABOUT_REVEAL_START &&
      !educationAccessible &&
      skillsProgress <= 0.0001;

    about.setAttribute('aria-hidden', String(!aboutAccessible));
    about.inert = !aboutAccessible;
    educationStage.setAttribute('aria-hidden', String(!educationAccessible));
    educationStage.inert = !educationAccessible;
    skillsStage.setAttribute('aria-hidden', String(!skillsAccessible));
    skillsStage.inert = !skillsAccessible;
    projectsStage.setAttribute('aria-hidden', String(!projectsAccessible));
    projectsStage.inert = !projectsAccessible;
    contactStage.setAttribute('aria-hidden', String(!contactAccessible));
    contactStage.inert = !contactAccessible;
  };

  const syncActiveSection = (
    identityProgress,
    educationProgress = 0,
    skillsProgress = 0,
    projectsProgress = 0,
    contactProgress = 0,
  ) => {
    const nextSection =
      contactProgress > 0.68
        ? 'contact'
        : projectsProgress * Number(projectsStage.dataset.timelineUnits || 1) > 0.78
          ? 'projects'
          : skillsProgress >= SKILLS_ACTIVE_THRESHOLD
            ? 'skills'
            : educationProgress >= EDUCATION_ACTIVE_THRESHOLD
              ? 'education'
              : identityProgress >= ACTIVE_ABOUT_THRESHOLD
                ? 'about'
                : 'home';
    if (nextSection === activeSection) return;
    activeSection = nextSection;
    window.dispatchEvent(
      new CustomEvent('kinetic:section-change', { detail: { id: nextSection } }),
    );
  };

  const onProgress = (progress) => {
    if (progress > 0.001 && cueRevealTween) {
      cueRevealTween.kill();
      cueRevealTween = null;
      root.dataset.cueReveal = 'complete';
    }

    const identityProgress = gsap.utils.clamp(0, 1, progress / IDENTITY_HANDOFF);
    const revealProgress = gsap.utils.clamp(
      0,
      1,
      (progress - ABOUT_REVEAL_START) / (IDENTITY_HANDOFF - ABOUT_REVEAL_START),
    );
    const readingProgress = gsap.utils.clamp(
      0,
      1,
      (progress - READING_START) / (READING_END - READING_START),
    );

    gsap.set(about, {
      autoAlpha: progress >= ABOUT_REVEAL_START ? 1 : 0,
    });

    if (!reducedMotion) {
      const cueProgress = gsap.utils.clamp(0, 1, progress / 0.07);
      gsap.set(cue, { autoAlpha: 1 - cueProgress, y: -6 * cueProgress });
    }
    if (progress <= 0.001 && !reducedMotion) {
      clearIdentityTransforms();
      gsap.set(nonLogoGlyphs, { clearProps: 'opacity,visibility,transform' });
      gsap.set(support, { clearProps: 'opacity,visibility,transform' });
    }

    root.dataset.scrollProgress = progress.toFixed(3);
    root.dataset.identityProgress = identityProgress.toFixed(3);
    root.dataset.aboutRevealProgress = revealProgress.toFixed(3);
    root.dataset.readingProgress = readingProgress.toFixed(3);
    root.dataset.identityState =
      progress <= 0.001
        ? 'hero'
        : progress < IDENTITY_HANDOFF
          ? 'transforming'
          : progress < READING_END
            ? 'reading'
            : 'about-complete';
    about.dataset.readingProgress = readingProgress.toFixed(3);
    syncAccessibleState(progress);
  };

  const buildTimeline = () => {
    if (!timeline) timeline = gsap.timeline({ paused: true });
    else timeline.clear();

    aboutWords = [...about.querySelectorAll(ABOUT_WORD_SELECTOR)];
    phaseState.hold = 0;
    const readingDuration = READING_END - READING_START;
    const wordDuration = Math.min(
      0.032,
      Math.max(0.014, (readingDuration / Math.max(aboutWords.length, 1)) * 4),
    );
    const wordStagger =
      aboutWords.length > 1
        ? (readingDuration - wordDuration) / (aboutWords.length - 1)
        : 0;

    timeline
      .set(aboutContent, { clipPath: 'inset(0 0 100% 0)' }, 0)
      .set(aboutWords, { '--reading-progress': UNREAD_PROGRESS }, 0)
      .to(
        upperExitGlyphs,
        {
          autoAlpha: 0,
          duration: identityTime(0.5),
          ease: 'power2.inOut',
          stagger: identityTime(0.018),
          x: () => -Math.min(window.innerWidth * 0.085, 96),
          y: () => -Math.min(getVisibleViewportHeight() * 0.055, 48),
        },
        identityTime(0.06),
      )
      .to(
        lowerExitGlyphs,
        {
          autoAlpha: 0,
          duration: identityTime(0.52),
          ease: 'power2.inOut',
          stagger: identityTime(0.016),
          x: () => Math.min(window.innerWidth * 0.075, 88),
          y: () => Math.min(getVisibleViewportHeight() * 0.06, 52),
        },
        identityTime(0.07),
      )
      .to(
        support,
        {
          autoAlpha: 0,
          duration: identityTime(0.46),
          ease: 'power2.inOut',
          y: -12,
        },
        identityTime(0.08),
      )
      .to(
        aGlyph,
        {
          duration: identityTime(0.9),
          ease: 'power1.inOut',
          scale: () => geometry.a.transform.scale,
          x: () => geometry.a.transform.x,
          y: () => geometry.a.transform.y,
        },
        identityTime(0.04),
      )
      .to(
        sGlyph,
        {
          duration: identityTime(0.9),
          ease: 'power1.inOut',
          scale: () => geometry.s.transform.scale,
          x: () => geometry.s.transform.x,
          y: () => geometry.s.transform.y,
        },
        identityTime(0.04),
      )
      .to(
        sGlyph,
        {
          duration: identityTime(0.44),
          ease: 'power1.inOut',
          webkitTextStrokeWidth: () => geometry.s.separation / geometry.s.transform.scale,
        },
        identityTime(0.42),
      )
      .to(
        aboutContent,
        {
          clipPath: 'inset(0 0 0% 0)',
          duration: IDENTITY_HANDOFF - ABOUT_REVEAL_START,
          ease: 'power2.inOut',
        },
        ABOUT_REVEAL_START,
      )
      .to(
        aboutWords,
        {
          '--reading-progress': READ_PROGRESS,
          duration: wordDuration,
          ease: 'none',
          stagger: wordStagger,
        },
        READING_START,
      )
      .to(phaseState, { hold: 1, duration: 1 - READING_END, ease: 'none' }, READING_END);

    root.dataset.aboutWordCount = aboutWords.length.toString();
    return timeline;
  };

  const applyReducedComposition = () => {
    about.setAttribute('aria-hidden', 'false');
    about.inert = false;
    wordmark.removeAttribute('aria-hidden');
    destination.setAttribute('aria-hidden', 'true');
    gsap.set(about, { autoAlpha: 1 });
    gsap.set(aboutContent, { clearProps: 'clipPath' });
    gsap.set(aboutWords, { '--reading-progress': READ_PROGRESS });
    root.dataset.identityState = 'reduced';
    root.dataset.scrollProgress = '0.000';
    root.dataset.identityProgress = '0.000';
    root.dataset.aboutRevealProgress = '1.000';
    root.dataset.readingProgress = '1.000';
    root.dataset.scrollStart = '0';
    root.dataset.scrollDistance = '0';
    root.dataset.aboutWordCount = aboutWords.length.toString();
    about.dataset.readingProgress = '1.000';
  };

  const navigateToSection = (id) => {
    if (reducedMotion || !trigger) {
      document.getElementById(id)?.scrollIntoView({ block: 'start' });
      return;
    }
    const targetOffset =
      id === 'contact'
        ? identityDistance +
          educationDistance +
          skillsDistance +
          projectsDistance +
          contactDistance
        : id === 'projects'
          ? identityDistance +
            educationDistance +
            skillsDistance +
            projectsDistance *
              (projectsSequence.getAnchor('build') / projectsSequence.total)
          : id === 'skills'
            ? identityDistance +
              educationDistance +
              skillsDistance * (SKILLS_FORMATION_END + (1 - SKILLS_FORMATION_END) / 2)
            : id === 'education'
              ? identityDistance + educationDistance * EDUCATION_INTRO_END
              : id === 'about'
                ? identityDistance * IDENTITY_HANDOFF
                : 0;
    window.scrollTo({
      top: trigger.start + targetOffset,
      behavior: 'smooth',
    });
  };

  const onNavigationRequest = (event) => {
    if (
      event.detail?.id === 'home' ||
      event.detail?.id === 'about' ||
      event.detail?.id === 'education' ||
      event.detail?.id === 'skills' ||
      event.detail?.id === 'projects' ||
      event.detail?.id === 'contact'
    ) {
      navigateToSection(event.detail.id);
    }
  };
  const onCueClick = (event) => {
    event.preventDefault();
    navigateToSection('about');
  };

  clearIdentityTransforms();
  measure();

  const educationSequence = createEducationSequence({
    aboutContent,
    root,
  });
  const skillsSequence = createSkillsSequence({
    educationStage,
    root,
  });
  let projectsSequence = createProjectsSequence(root);
  const contactSequence = createContactSequence(root);
  const onProjectsNavigation = (event) => {
    if (!trigger) return;
    if (event.detail?.destination === 'end') {
      navigateToSection('contact');
      return;
    }
    const target =
      trigger.start +
      identityDistance +
      educationDistance +
      skillsDistance +
      projectsDistance *
        (projectsSequence.getAnchor(event.detail?.destination) / projectsSequence.total);
    window.scrollTo({ top: target, behavior: 'smooth' });
  };
  const onPreviewNavigation = (event) => {
    const { type, id } = event.detail || {};
    if (!id || !trigger) return;
    if (type === 'education') {
      const records = [...root.querySelectorAll('[data-education-record]')];
      const index = records.findIndex(
        (item) => item.dataset.recordId?.replace(/^drafts\./, '') === id,
      );
      if (index < 0) return;
      const fraction = records.length > 1 ? index / (records.length - 1) : 0;
      const sceneProgress =
        EDUCATION_CAROUSEL_START +
        (EDUCATION_CAROUSEL_END - EDUCATION_CAROUSEL_START) * fraction;
      window.scrollTo({
        top: trigger.start + identityDistance + educationDistance * sceneProgress,
      });
      return;
    }
    if (type === 'project' || type === 'creativeWork') {
      const key = type === 'project' ? 'projectIds' : 'artIds';
      const ids = JSON.parse(projectsStage.dataset[key] || '[]');
      const index = ids.findIndex((recordId) => recordId.replace(/^drafts\./, '') === id);
      if (index < 0) return;
      const anchor = projectsSequence.getRecordAnchor(type, index);
      window.scrollTo({
        top:
          trigger.start +
          identityDistance +
          educationDistance +
          skillsDistance +
          projectsDistance * (anchor / projectsSequence.total),
      });
      return;
    }
    if (type === 'skill') navigateToSection('skills');
  };

  const measureScrollDistances = () => {
    identityDistance = getIdentityScrollDistance();
    educationDistance = educationSequence.getScrollDistance();
    skillsDistance = skillsSequence.getScrollDistance();
    projectsDistance = projectsSequence.getDistance();
    contactDistance = contactSequence.getDistance();
    totalDistance =
      identityDistance +
      educationDistance +
      skillsDistance +
      projectsDistance +
      contactDistance;
    root.dataset.scrollDistance = Math.round(identityDistance).toString();
    root.dataset.educationScrollDistance = Math.round(educationDistance).toString();
    root.dataset.skillsScrollDistance = Math.round(skillsDistance).toString();
    root.dataset.projectsScrollDistance = Math.round(projectsDistance).toString();
    root.dataset.contactScrollDistance = Math.round(contactDistance).toString();
    root.dataset.masterScrollDistance = Math.round(totalDistance).toString();
  };

  const readScrollState = (self) => {
    const offset = gsap.utils.clamp(0, totalDistance, self.scroll() - self.start);
    return {
      education:
        educationDistance > 0
          ? gsap.utils.clamp(0, 1, (offset - identityDistance) / educationDistance)
          : 0,
      identity:
        identityDistance > 0 ? gsap.utils.clamp(0, 1, offset / identityDistance) : 0,
      skills:
        skillsDistance > 0
          ? gsap.utils.clamp(
              0,
              1,
              (offset - identityDistance - educationDistance) / skillsDistance,
            )
          : 0,
      projects:
        projectsDistance > 0
          ? gsap.utils.clamp(
              0,
              1,
              (offset - identityDistance - educationDistance - skillsDistance) /
                projectsDistance,
            )
          : 0,
      contact:
        contactDistance > 0
          ? gsap.utils.clamp(
              0,
              1,
              (offset -
                identityDistance -
                educationDistance -
                skillsDistance -
                projectsDistance) /
                contactDistance,
            )
          : 0,
    };
  };

  const applyScrollState = ({
    education,
    identity,
    skills,
    projects = 0,
    contact = 0,
  }) => {
    if (projects > 0.0001) {
      timeline.progress(identity, true);
      onProgress(identity);
      educationSequence.setProgress(education);
      skillsSequence.setProgress(skills);
      projectsSequence.setProgress(projects);
      contactSequence.setProgress(contact);
    } else if (skills > 0.0001) {
      contactSequence.resetBoundary();
      projectsSequence.resetBoundary();
      timeline.progress(identity, true);
      onProgress(identity);
      educationSequence.setProgress(education);
      skillsSequence.setProgress(skills);
    } else if (education > 0.0001) {
      contactSequence.resetBoundary();
      projectsSequence.resetBoundary();
      skillsSequence.resetBoundary();
      timeline.progress(identity, true);
      onProgress(identity);
      educationSequence.setProgress(education);
    } else {
      contactSequence.resetBoundary();
      projectsSequence.resetBoundary();
      skillsSequence.resetBoundary();
      educationSequence.resetBoundary();
      timeline.progress(identity, true);
      onProgress(identity);
    }

    if (skills <= 0.0001 && education >= EDUCATION_INTRO_END) {
      gsap.set(educationContent, {
        clipPath: 'inset(0 0 0 0)',
        xPercent: 0,
      });
    }
    if (education <= 0.0001 && identity >= 0.999) {
      gsap.set(aboutContent, { clipPath: 'inset(0 0 0 0)' });
    }

    root.dataset.masterScrollProgress = (
      totalDistance > 0
        ? (identity * identityDistance +
            education * educationDistance +
            skills * skillsDistance +
            projects * projectsDistance +
            contact * contactDistance) /
          totalDistance
        : 0
    ).toFixed(3);
    syncSceneAccessibility(identity, education, skills, projects, contact);
    const calloutsReady =
      skills >= SKILLS_FORMATION_END &&
      projects * projectsSequence.total <= 0.1 &&
      skillsStage.getAttribute('aria-hidden') === 'false';
    const nextCalloutState = String(calloutsReady);
    if (skillsStage.dataset.calloutsReady !== nextCalloutState)
      skillsStage.dataset.calloutsReady = nextCalloutState;
    syncActiveSection(identity, education, skills, projects, contact);
  };

  if (reducedMotion) {
    applyReducedComposition();
    educationSequence.applyReduced();
    skillsSequence.applyReduced();
    projectsSequence.applyReduced();
    contactSequence.applyReduced();
    about.setAttribute('aria-hidden', 'false');
    about.inert = false;
    educationStage.setAttribute('aria-hidden', 'false');
    educationStage.inert = false;
    skillsStage.setAttribute('aria-hidden', 'false');
    skillsStage.inert = false;
    skillsStage.dataset.calloutsReady = 'true';
    projectsStage.setAttribute('aria-hidden', 'false');
    projectsStage.inert = false;
    contactStage.setAttribute('aria-hidden', 'false');
    contactStage.inert = false;
    root.dataset.educationScrollDistance = '0';
    root.dataset.skillsScrollDistance = '0';
    root.dataset.projectsScrollDistance = '0';
    root.dataset.contactScrollDistance = '0';
    root.dataset.masterScrollDistance = '0';
    root.dataset.masterScrollProgress = '0.000';
  } else {
    buildTimeline();
    contactSequence.measure();
    measureScrollDistances();
    trigger = ScrollTrigger.create({
      anticipatePin: 1,
      end: () => `+=${totalDistance}`,
      invalidateOnRefresh: true,
      onRefreshInit: (self) => {
        // A visitor may scroll during the frame between a resize and its
        // refresh. In that case, preserve the new scroll position instead of
        // restoring the chapter that was active when resizing began.
        refreshState =
          resizeState !== null &&
          (resizeSourceScroll === null ||
            Math.abs(self.scroll() - resizeSourceScroll) <= 1)
            ? resizeState
            : readScrollState(self);
        timeline.progress(0, true);
        educationSequence.resetBoundary();
        skillsSequence.resetBoundary();
        projectsSequence.resetBoundary();
        contactSequence.resetBoundary();
        clearIdentityTransforms();
        measure();
        timeline.invalidate();
        educationSequence.rebuild();
        skillsSequence.rebuild();
        projectsSequence.rebuild?.();
        contactSequence.measure();
        measureScrollDistances();
      },
      onRefresh: (self) => {
        const restoredScroll =
          self.start +
          refreshState.identity * identityDistance +
          refreshState.education * educationDistance;
        const skillsRestoredScroll =
          restoredScroll +
          refreshState.skills * skillsDistance +
          (refreshState.projects ?? 0) * projectsDistance +
          (refreshState.contact ?? 0) * contactDistance;
        if (Math.abs(self.scroll() - skillsRestoredScroll) > 1)
          self.scroll(skillsRestoredScroll);
        applyScrollState(refreshState);
        contactSequence.measure();
        if (resizeTimer) resizeRestoredScroll = skillsRestoredScroll;
        resizeState = null;
        resizeSourceScroll = null;
        root.dataset.scrollStart = Math.round(self.start).toString();
        measureScrollDistances();
        root.dataset.scrollGeometryRevision = (++scrollGeometryRevision).toString();
      },
      onUpdate: (self) => applyScrollState(readScrollState(self)),
      pin: true,
      pinSpacing: true,
      scrub: true,
      start: 'top top',
      trigger: root,
    });
  }

  window.addEventListener('kinetic:navigate-section', onNavigationRequest);
  window.addEventListener('kinetic:projects-navigate', onProjectsNavigation);
  window.addEventListener('kinetic:preview-navigate', onPreviewNavigation);
  cue.addEventListener('click', onCueClick);

  const contentObserver = new MutationObserver(() => {
    aboutWords = [...about.querySelectorAll(ABOUT_WORD_SELECTOR)];
    if (reducedMotion) {
      gsap.set(aboutWords, { '--reading-progress': READ_PROGRESS });
      root.dataset.aboutWordCount = aboutWords.length.toString();
      return;
    }

    const preservedState = trigger
      ? readScrollState(trigger)
      : { education: 0, identity: 0, skills: 0, projects: 0, contact: 0 };
    window.cancelAnimationFrame(contentFrame);
    contentFrame = window.requestAnimationFrame(() => {
      timeline.progress(0, true);
      clearIdentityTransforms();
      buildTimeline();
      applyScrollState(preservedState);
      resizeState = preservedState;
      ScrollTrigger.refresh();
    });
  });
  contentObserver.observe(aboutNarrative, {
    characterData: true,
    childList: true,
    subtree: true,
  });

  const educationTrack = root.querySelector('[data-education-track]');
  const educationObserver = new MutationObserver(() => {
    if (reducedMotion) {
      educationSequence.applyReduced();
      return;
    }

    const preservedState = trigger
      ? readScrollState(trigger)
      : { education: 0, identity: 0, skills: 0, projects: 0, contact: 0 };
    window.cancelAnimationFrame(contentFrame);
    contentFrame = window.requestAnimationFrame(() => {
      educationSequence.rebuild();
      measureScrollDistances();
      resizeState = preservedState;
      ScrollTrigger.refresh();
    });
  });
  if (educationTrack) {
    educationObserver.observe(educationTrack, {
      characterData: true,
      childList: true,
      subtree: true,
    });
  }

  const skillsFormation = root.querySelector('[data-skills-formation]');
  const skillsObserver = new MutationObserver(() => {
    if (reducedMotion) {
      skillsSequence.applyReduced();
      return;
    }
    const preservedState = trigger
      ? readScrollState(trigger)
      : { education: 0, identity: 0, skills: 0, projects: 0, contact: 0 };
    window.cancelAnimationFrame(contentFrame);
    contentFrame = window.requestAnimationFrame(() => {
      skillsSequence.rebuild();
      measureScrollDistances();
      resizeState = preservedState;
      ScrollTrigger.refresh();
    });
  });
  if (skillsFormation) {
    skillsObserver.observe(skillsFormation, {
      childList: true,
      subtree: true,
    });
  }

  root.dataset.scrollIdentity = 'ready';
  if (reducedMotion) {
    root.dataset.cueReveal = 'complete';
  } else {
    root.dataset.cueReveal = 'revealing';
    cueRevealTween = gsap.fromTo(
      cue,
      { autoAlpha: 0, y: 6 },
      {
        autoAlpha: 1,
        y: 0,
        duration: 0.34,
        ease: 'power2.out',
        onComplete: () => {
          cueRevealTween = null;
          root.dataset.cueReveal = 'complete';
        },
      },
    );
  }
  root.dispatchEvent(new CustomEvent('kinetic:scroll-identity-ready', { bubbles: true }));

  const onResize = () => {
    if (reducedMotion) return;
    resizeRestoredScroll = null;
    resizeSourceScroll = trigger?.scroll() ?? window.scrollY;
    resizeState = trigger
      ? readScrollState(trigger)
      : { education: 0, identity: 0, skills: 0, projects: 0, contact: 0 };
    window.clearTimeout(resizeTimer);
    window.cancelAnimationFrame(resizeFrame);
    resizeFrame = window.requestAnimationFrame(() => ScrollTrigger.refresh());
    resizeTimer = window.setTimeout(() => {
      resizeTimer = 0;
      // Recheck settled geometry only if no new scroll has followed the resize.
      if (
        resizeRestoredScroll !== null &&
        Math.abs(window.scrollY - resizeRestoredScroll) > 1
      )
        return;
      resizeState = trigger ? readScrollState(trigger) : resizeState;
      resizeFrame = window.requestAnimationFrame(() => ScrollTrigger.refresh());
    }, 160);
  };
  window.addEventListener('kinetic:viewport-geometry-change', onResize);

  return {
    refreshProjects() {
      if (reducedMotion || !trigger) return;
      const oldState = readScrollState(trigger);
      const oldScene = projectsStage.dataset;
      const inDesign = oldScene.projectsState === 'design';
      const oldPosition = Number(
        oldScene[inDesign ? 'artProgress' : 'buildProgress'] || 0,
      );
      const selectedId = oldScene[inDesign ? 'artSelectedId' : 'buildSelectedId'];
      const ids = JSON.parse(oldScene[inDesign ? 'artIds' : 'projectIds'] || '[]');
      const nextIndex = selectedId ? ids.indexOf(selectedId) : ids.length;
      projectsSequence.destroy({ preserveScene: true });
      projectsSequence = createProjectsSequence(root);
      if (oldState.projects > 0 && oldState.contact === 0) {
        const targetIndex = Math.max(
          0,
          nextIndex < 0 ? Math.min(Math.round(oldPosition), ids.length) : nextIndex,
        );
        const fractional = oldPosition - Math.round(oldPosition);
        const anchor = projectsSequence.getRecordAnchor(
          inDesign ? 'creativeWork' : 'project',
          Math.max(0, Math.min(ids.length, targetIndex + fractional)),
        );
        oldState.projects = anchor / projectsSequence.total;
      }
      resizeState = oldState;
      ScrollTrigger.refresh();
    },
    destroy() {
      window.removeEventListener('kinetic:viewport-geometry-change', onResize);
      window.removeEventListener('kinetic:navigate-section', onNavigationRequest);
      window.removeEventListener('kinetic:projects-navigate', onProjectsNavigation);
      window.removeEventListener('kinetic:preview-navigate', onPreviewNavigation);
      cue.removeEventListener('click', onCueClick);
      contentObserver.disconnect();
      educationObserver.disconnect();
      skillsObserver.disconnect();
      window.cancelAnimationFrame(resizeFrame);
      window.clearTimeout(resizeTimer);
      window.cancelAnimationFrame(contentFrame);
      trigger?.kill();
      timeline?.kill();
      educationSequence.destroy();
      skillsSequence.destroy();
      projectsSequence.destroy();
      contactSequence.destroy();
      cueRevealTween?.kill();
      destination.setAttribute('aria-hidden', 'true');
      wordmark.removeAttribute('aria-hidden');
      about.setAttribute('aria-hidden', 'true');
      about.inert = true;
      gsap.set(glyphs, {
        clearProps:
          'opacity,visibility,transform,color,zIndex,webkitTextFillColor,webkitTextStrokeColor,webkitTextStrokeWidth',
      });
      gsap.set(support, { clearProps: 'opacity,visibility,transform' });
      gsap.set(cue, { clearProps: 'opacity,visibility,transform' });
      gsap.set(about, { clearProps: 'opacity,visibility' });
      gsap.set(aboutContent, { clearProps: 'clipPath' });
      gsap.set(aboutWords, { clearProps: 'color' });
      cue.hidden = true;
      cue.removeAttribute('href');
      cue.setAttribute('aria-hidden', 'true');
      cue.tabIndex = -1;
      destination.remove();
      for (const glyph of [aGlyph, sGlyph]) {
        delete glyph.dataset.monogramTargetLeft;
        delete glyph.dataset.monogramTargetTop;
        delete glyph.dataset.monogramTargetWidth;
        delete glyph.dataset.monogramTargetHeight;
      }
      delete root.dataset.scrollIdentity;
      delete root.dataset.scrollProgress;
      delete root.dataset.scrollStart;
      delete root.dataset.scrollGeometryRevision;
      delete root.dataset.scrollDistance;
      delete root.dataset.educationScrollDistance;
      delete root.dataset.skillsScrollDistance;
      delete root.dataset.masterScrollDistance;
      delete root.dataset.masterScrollProgress;
      delete root.dataset.identityState;
      delete root.dataset.identityProgress;
      delete root.dataset.identityHandoffProgress;
      delete root.dataset.aboutRevealProgress;
      delete root.dataset.readingProgress;
      delete root.dataset.aboutWordCount;
      delete root.dataset.cueReveal;
      delete root.dataset.monogramVisibleHeight;
      delete root.dataset.monogramVisibleWidth;
    },
  };
}
