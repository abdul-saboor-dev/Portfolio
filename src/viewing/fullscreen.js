// Browser fullscreen (F11) is not exposed by the Fullscreen API. The display-mode
// media query is the only reliable positive signal; viewport geometry also matches
// ordinary headless and window-manager layouts, so it cannot establish fullscreen.
export function fullscreenState() {
  if (document.fullscreenElement) return 'document';
  if (window.matchMedia?.('(display-mode: fullscreen)').matches) return 'browser';
  return 'normal';
}
