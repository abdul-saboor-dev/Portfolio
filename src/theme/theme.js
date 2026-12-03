export const THEME_STORAGE_KEY = 'portfolio-theme';

export function currentTheme() {
  if (typeof document === 'undefined') return 'light';
  return document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light';
}

export function setTheme(theme) {
  const selected = theme === 'dark' ? 'dark' : 'light';
  document.documentElement.dataset.theme = selected;
  document
    .querySelector('meta[name="theme-color"]')
    ?.setAttribute('content', selected === 'dark' ? '#101010' : '#f5f5f2');
  try {
    localStorage.setItem(THEME_STORAGE_KEY, selected);
  } catch {
    /* Theme still works for the current page when storage is restricted. */
  }
  window.dispatchEvent(new Event('portfolio:theme-change'));
}

export function subscribeTheme(listener) {
  window.addEventListener('portfolio:theme-change', listener);
  return () => window.removeEventListener('portfolio:theme-change', listener);
}
