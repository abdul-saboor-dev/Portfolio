import { currentTheme, setTheme } from './theme.js';

let activeTransition;

export async function transitionTheme(nextTheme, button) {
  if (activeTransition || nextTheme === currentTheme()) return activeTransition;

  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (
    reducedMotion ||
    typeof document.startViewTransition !== 'function' ||
    typeof document.documentElement.animate !== 'function' ||
    !CSS.supports('clip-path', 'circle(0px at 0px 0px)')
  ) {
    setTheme(nextTheme);
    return undefined;
  }

  const bounds = button.getBoundingClientRect();
  const x = bounds.left + bounds.width / 2;
  const y = bounds.top + bounds.height / 2;
  const radius = Math.ceil(
    Math.max(
      Math.hypot(x, y),
      Math.hypot(innerWidth - x, y),
      Math.hypot(x, innerHeight - y),
      Math.hypot(innerWidth - x, innerHeight - y),
    ),
  );
  const reverse = nextTheme === 'light';
  const root = document.documentElement;
  root.dataset.themeTransition = reverse ? 'retracting' : 'expanding';

  activeTransition = (async () => {
    try {
      const transition = document.startViewTransition(() => setTheme(nextTheme));
      await transition.ready;
      const animation = root.animate(
        {
          clipPath: reverse
            ? [`circle(${radius}px at ${x}px ${y}px)`, `circle(0px at ${x}px ${y}px)`]
            : [`circle(0px at ${x}px ${y}px)`, `circle(${radius}px at ${x}px ${y}px)`],
        },
        {
          duration: 820,
          easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
          fill: 'both',
          pseudoElement: reverse
            ? '::view-transition-old(root)'
            : '::view-transition-new(root)',
        },
      );
      await animation.finished;
      await transition.finished;
    } catch {
      // The authoritative theme update must still complete if snapshots fail.
      if (currentTheme() !== nextTheme) setTheme(nextTheme);
    } finally {
      delete root.dataset.themeTransition;
      activeTransition = undefined;
    }
  })();

  return activeTransition;
}
