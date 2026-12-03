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
  const crowd = stage?.querySelector('.contact__crowd-scene');
  const indicator = projects?.querySelector('.projects__indicator');
  const outgoingControls = projects?.querySelectorAll(
    '.projects__chapter--design .projects__controls, .projects__chapter--design .projects__continue',
  );
  if (!stage || !projects || !inner || !headline || !details || !crowd)
    return {
      setProgress() {},
      resetBoundary() {},
      applyReduced() {},
      measure() {},
      destroy() {},
      getDistance: () => 0,
    };

  const measure = () => {};
  const setProgress = (value) => {
    const progress = clamp(0, 1, value);
    const departure = smooth(progress / 0.62);
    const projectVisibility = 1 - smooth((progress - 0.38) / 0.18);
    const controlVisibility = 1 - smooth((progress - 0.06) / 0.2);
    const arrival = smooth((progress - 0.32) / 0.44);
    const crowdArrival = smooth((progress - 0.15) / 0.6);
    const backdrop = smooth((progress - 0.45) / 0.34);
    const viewport =
      window.__kineticViewport?.readStable?.().height || window.innerHeight;
    const viewportWidth = window.visualViewport?.width || window.innerWidth;
    gsap.set(projects, {
      x: viewportWidth * 0.15 * departure,
      y: -viewport * 0.22 * departure,
      z: -150 * departure,
      rotationY: -7 * departure,
      scale: 1 - 0.38 * departure,
      opacity: projectVisibility,
      transformOrigin: '50% 34%',
      transformPerspective: 1400,
      force3D: true,
    });
    gsap.set(outgoingControls, { opacity: controlVisibility });
    if (progress > 0.0001) gsap.set(indicator, { opacity: controlVisibility });
    gsap.set(stage, {
      autoAlpha: progress > 0.0001 ? 1 : 0,
      backgroundColor: `rgba(245, 245, 242, ${backdrop})`,
      pointerEvents: progress > 0.5 ? 'auto' : 'none',
    });
    gsap.set(inner, {
      y: viewport * 0.16 * (1 - arrival),
      opacity: Math.sqrt(arrival),
    });
    gsap.set(headline, { y: 28 * (1 - arrival) });
    gsap.set(details, { y: 42 * (1 - arrival) });
    gsap.set(crowd, { y: viewport * 0.43 * (1 - crowdArrival) });
    stage.dataset.contactProgress = progress.toFixed(3);
    stage.dataset.contactReveal = String(progress > 0.05);
    root.dataset.contactActive = String(progress > 0.98);
  };
  return {
    setProgress,
    measure,
    getDistance: () =>
      Math.round(
        (window.__kineticViewport?.readStable?.().height || window.innerHeight) * 1.2,
      ),
    resetBoundary() {
      setProgress(0);
    },
    applyReduced() {
      gsap.set(
        [
          stage,
          projects,
          indicator,
          inner,
          headline,
          details,
          crowd,
          ...outgoingControls,
        ],
        {
          clearProps: 'all',
        },
      );
      stage.inert = false;
      stage.setAttribute('aria-hidden', 'false');
      root.dataset.contactActive = 'false';
    },
    destroy() {
      gsap.set(
        [
          stage,
          projects,
          indicator,
          inner,
          headline,
          details,
          crowd,
          ...outgoingControls,
        ],
        {
          clearProps: 'all',
        },
      );
      delete root.dataset.contactActive;
    },
  };
}
