import { useEffect } from 'react';

function setMeta(name, value, attribute = 'name') {
  if (!value) return;
  let element = document.head.querySelector(`meta[${attribute}="${name}"]`);
  if (!element) {
    element = document.createElement('meta');
    element.setAttribute(attribute, name);
    document.head.append(element);
  }
  element.content = value;
}

export function useSiteMetadata(settings) {
  useEffect(() => {
    document.head.querySelectorAll('link[rel="icon"]').forEach((icon) => {
      icon.dataset.originalHref ||= icon.getAttribute('href') || '';
      icon.dataset.originalType ||= icon.getAttribute('type') || '';
      icon.href = settings?.faviconUrl || icon.dataset.originalHref;
      if (settings?.faviconUrl) icon.removeAttribute('type');
      else if (icon.dataset.originalType) icon.type = icon.dataset.originalType;
    });
    if (!settings) return;
    document.title = settings.seo?.metaTitle || settings.siteTitle;
    setMeta('description', settings.seo?.metaDescription);
    setMeta('og:title', settings.seo?.metaTitle || settings.siteTitle, 'property');
    setMeta('og:description', settings.seo?.metaDescription, 'property');
    setMeta('og:image', settings.seo?.openGraphImageUrl, 'property');
    setMeta('robots', settings.seo?.noIndex ? 'noindex, nofollow' : 'index, follow');
    if (settings.seo?.canonicalUrl) {
      let canonical = document.head.querySelector('link[rel="canonical"]');
      if (!canonical) {
        canonical = document.createElement('link');
        canonical.rel = 'canonical';
        document.head.append(canonical);
      }
      canonical.href = settings.seo.canonicalUrl;
    }
  }, [settings]);
}
