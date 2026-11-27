import { gsap } from './gsap.js';

const clamp = gsap.utils.clamp;
const smooth = (value) => {
  const t = clamp(0, 1, value);
  return t * t * (3 - 2 * t);
};

export function createContactSequence(root) {
  const stage = root.querySelector('.contact');
  const projects = root.querySelector('.projects__scene');
  const inner = stage?.querySelector('.contact__inner');
  const headline = stage?.querySelector('h2');
  const details = stage?.querySelector('.contact__details');
  const crowd = stage?.querySelector('.contact__crowd');
  const tail = document.querySelector('.contact-tail');
  if (!stage || !projects || !inner || !headline || !details || !crowd || !tail)
    return {
      setProgress() {},
      resetBoundary() {},
      applyReduced() {},
      measure() {},
      destroy() {},
      getDistance: () => 0,
    };

  const measure = () => {
    tail.style.setProperty(
      '--contact-tail-height',
      `${Math.max(0, stage.offsetHeight - root.clientHeight)}px`,
    );
  };
  const sizeObserver = new ResizeObserver(measure);
  if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches)
    sizeObserver.observe(stage);
  const setProgress = (value) => {
    const progress = clamp(0, 1, value);
    const travel = smooth(progress / 0.72);
    const viewport = window.visualViewport?.height || window.innerHeight;
    gsap.set(projects, {
      y: -viewport * 0.42 * travel,
      scale: 1 - 0.15 * travel,
      opacity: 1 - 0.6 * travel,
      transformOrigin: '50% 30%',
    });
    gsap.set(stage, {
      autoAlpha: progress > 0.0001 ? 1 : 0,
      clipPath: `inset(${(1 - travel) * 100}% 0 0 0)`,
      y: viewport * 0.3 * (1 - travel),
    });
    gsap.set(inner, { y: 50 * (1 - travel) });
    gsap.set(headline, { y: 28 * (1 - travel) });
    gsap.set(details, { y: 55 * (1 - travel) });
    gsap.set(crowd, { y: 75 * (1 - travel) });
    stage.dataset.contactProgress = progress.toFixed(3);
    root.dataset.contactActive = String(progress > 0.98);
  };
  return {
    setProgress,
    measure,
    getDistance: () =>
      Math.round((window.visualViewport?.height || window.innerHeight) * 1.45),
    resetBoundary() {
      setProgress(0);
    },
    applyReduced() {
      gsap.set([stage, projects, inner, headline, details, crowd], { clearProps: 'all' });
      stage.inert = false;
      stage.setAttribute('aria-hidden', 'false');
      tail.style.removeProperty('--contact-tail-height');
      root.dataset.contactActive = 'false';
    },
    destroy() {
      sizeObserver.disconnect();
      gsap.set([stage, projects, inner, headline, details, crowd], { clearProps: 'all' });
      tail.style.removeProperty('--contact-tail-height');
      delete root.dataset.contactActive;
    },
  };
}
