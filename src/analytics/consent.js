const KEY = 'portfolio-anonymous-insights-v1';

export function analyticsConsent() {
  try {
    return localStorage.getItem(KEY) === 'allow';
  } catch {
    return false;
  }
}

export function setAnalyticsConsent(allowed) {
  try {
    localStorage.setItem(KEY, allowed ? 'allow' : 'deny');
  } catch {
    // Storage may be unavailable; the safe default is no collection.
    if (allowed) return false;
  }
  window.dispatchEvent(new Event('portfolio:analytics-consent'));
  return true;
}
