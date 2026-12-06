import { useEffect, useState } from 'react';
import { analyticsConsent } from './consent.js';

const SESSION_KEY = 'portfolio-insights-session-v1';
const INACTIVITY = 30 * 60 * 1000;
const INTERACTION_IDLE = 2 * 60 * 1000;
const MAX_QUEUE = 20;

function currentSession() {
  const now = Date.now();
  try {
    const stored = JSON.parse(sessionStorage.getItem(SESSION_KEY) || 'null');
    if (stored?.id && now - stored.last < INACTIVITY) {
      sessionStorage.setItem(SESSION_KEY, JSON.stringify({ id: stored.id, last: now }));
      return stored.id;
    }
    const id = crypto.randomUUID();
    sessionStorage.setItem(SESSION_KEY, JSON.stringify({ id, last: now }));
    return id;
  } catch {
    return crypto.randomUUID();
  }
}

function broadDevice() {
  if (matchMedia('(max-width: 600px)').matches) return 'mobile';
  if (matchMedia('(max-width: 1024px)').matches) return 'tablet';
  return 'desktop';
}

export default function PortfolioAnalytics({ rootRef, enabled }) {
  const [consent, setConsent] = useState(analyticsConsent);
  useEffect(() => {
    const update = () => setConsent(analyticsConsent());
    window.addEventListener('portfolio:analytics-consent', update);
    return () => window.removeEventListener('portfolio:analytics-consent', update);
  }, []);
  useEffect(() => {
    if (
      !enabled ||
      !consent ||
      window.__PORTFOLIO_PREVIEW__ ||
      location.pathname === '/preview' ||
      import.meta.env.DEV ||
      navigator.doNotTrack === '1' ||
      navigator.globalPrivacyControl === true ||
      navigator.webdriver
    )
      return undefined;

    const root = rootRef.current;
    if (!root) return undefined;
    let sessionId = currentSession();
    const queue = [];
    const reached = new Set();
    const viewed = new Set();
    let activeSection = 'home';
    let lastInteraction = Date.now();
    let activeSeconds = 0;
    let sectionTimer;
    let sending = false;
    let stopped = false;
    const record = (event) => {
      if (stopped || !analyticsConsent()) return;
      if (queue.length >= MAX_QUEUE) flush();
      if (queue.length >= MAX_QUEUE) queue.shift();
      queue.push({ id: crypto.randomUUID(), ...event });
    };
    const flush = (beacon = false) => {
      if (!queue.length || sending || !analyticsConsent()) return;
      const events = queue.splice(0, MAX_QUEUE);
      const body = JSON.stringify({ sessionId, events });
      if (beacon && navigator.sendBeacon) {
        navigator.sendBeacon(
          '/api/analytics',
          new Blob([body], { type: 'application/json' }),
        );
        return;
      }
      sending = true;
      fetch('/api/analytics', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body,
        keepalive: true,
      })
        .catch(() => {})
        .finally(() => {
          sending = false;
        });
    };
    const markEngaged = () => {
      if (reached.has('engaged')) return;
      reached.add('engaged');
      record({ type: 'engaged' });
    };
    const measure = () => {
      if (
        document.hidden ||
        !document.hasFocus() ||
        Date.now() - lastInteraction > INTERACTION_IDLE
      )
        return;
      activeSeconds += 10;
      record({ type: 'active_seconds', value: 10 });
      if (activeSeconds >= 30) markEngaged();
    };
    const settle = () => {
      clearTimeout(sectionTimer);
      sectionTimer = setTimeout(() => {
        let section = activeSection;
        if (section === 'projects') {
          section =
            root.querySelector('.projects')?.dataset.projectsDiscipline || 'development';
          const projectId =
            root.querySelector('.projects')?.dataset[
              section === 'creative' ? 'artSelectedId' : 'buildSelectedId'
            ];
          const key = `${section}:${projectId}`;
          if (projectId && !viewed.has(key)) {
            viewed.add(key);
            record({ type: 'project', discipline: section, projectId, action: 'view' });
          }
        }
        if (!reached.has(section)) {
          reached.add(section);
          record({ type: 'section_reach', section });
          if ([...reached].filter((item) => !['engaged'].includes(item)).length >= 2)
            markEngaged();
        }
      }, 800);
    };
    const onSection = (event) => {
      activeSection = event.detail?.id || 'home';
      settle();
    };
    const onInteraction = () => {
      if (Date.now() - lastInteraction >= INACTIVITY) {
        flush();
        sessionId = currentSession();
        reached.clear();
        viewed.clear();
        activeSeconds = 0;
        record({ type: 'session_start' });
        settle();
      }
      lastInteraction = Date.now();
      try {
        sessionStorage.setItem(
          SESSION_KEY,
          JSON.stringify({ id: sessionId, last: lastInteraction }),
        );
      } catch {
        /* Session storage is optional. */
      }
    };
    const onClick = (event) => {
      const target = event.target.closest('a,button');
      if (!target) return;
      const project = target.closest('[data-record-id]');
      const projectId = project?.dataset.recordId;
      const discipline = project?.closest('[data-art-detail]') || project?.dataset.kind === 'creative'
        ? 'creative'
        : 'development';
      const label = (target.textContent || '').trim().toLowerCase();
      if (projectId && /live|github|view artwork/i.test(label)) {
        const action = label.includes('github')
              ? 'github_click'
              : label.includes('live')
                ? 'live_click'
                : 'image_inspected';
        record({ type: 'project', discipline, projectId, action });
        markEngaged();
      } else if (target.closest('.contact') && target.matches('a.contact__email'))
        record({ type: 'interaction', action: 'email_click' });
      else if (target.closest('.contact') && target.matches('.contact__copy'))
        record({ type: 'interaction', action: 'copy_email' });
      else if (target.closest('.contact__socials')) {
        const social = label.includes('linkedin')
          ? 'linkedin_click'
          : label.includes('instagram')
            ? 'instagram_click'
            : 'github_click';
        record({ type: 'interaction', action: social });
      } else if (target.closest('.cv-viewer__download'))
        record({ type: 'interaction', action: 'cv_download' });
      else if (target.matches('[data-cms-edit="profile|profile|cvActionLabel"]')) {
        record({ type: 'interaction', action: 'cv_open' });
        markEngaged();
      } else if (target.getAttribute('aria-label') === 'Enter fullscreen')
        record({ type: 'interaction', action: 'fullscreen' });
      else if (target.getAttribute('aria-label') === 'Switch to light theme')
        record({ type: 'interaction', action: 'theme_light' });
      else if (target.getAttribute('aria-label') === 'Switch to dark theme')
        record({ type: 'interaction', action: 'theme_dark' });
    };
    const onCustom = (event) => {
      const actions = {
        'portfolio:feedback-invitation-shown': 'feedback_shown',
        'portfolio:feedback-submitted': 'feedback_submitted',
      };
      if (actions[event.type])
        record({ type: 'interaction', action: actions[event.type] });
    };
    let readingDialog = null;
    let readingCleanup = () => {};
    const inspectProjectWindow = () => {
      const dialog = document.querySelector('.project-window[open][data-record-id]');
      if (dialog === readingDialog) return;
      readingCleanup();
      readingCleanup = () => {};
      readingDialog = dialog;
      if (!dialog) return;
      const projectId = dialog.dataset.recordId;
      const discipline = dialog.dataset.kind === 'creative' ? 'creative' : 'development';
      const action = dialog.dataset.mode === 'caseStudy' ? 'case_open' : 'details_open';
      record({ type: 'project', discipline, projectId, action });
      markEngaged();
      const scroller = dialog.querySelector('.project-window__scroll');
      const milestones = new Set();
      let readingSeconds = 0;
      const onReadingScroll = () => {
        if (!scroller) return;
        const max = scroller.scrollHeight - scroller.clientHeight;
        const progress = max > 0 ? scroller.scrollTop / max : 0;
        for (const [threshold, name] of [[0.25, 'milestone_25'], [0.5, 'milestone_50'], [0.75, 'milestone_75'], [0.97, 'end_reached']]) {
          if (progress >= threshold && !milestones.has(name)) {
            milestones.add(name);
            record({ type: 'project', discipline, projectId, action: name });
          }
        }
      };
      scroller?.addEventListener('scroll', onReadingScroll, { passive: true });
      const interval = setInterval(() => {
        if (document.hidden || !document.hasFocus() || !dialog.open) return;
        readingSeconds += 10;
        record({ type: 'project', discipline, projectId, action: 'reading_seconds', value: 10 });
      }, 10000);
      readingCleanup = () => {
        scroller?.removeEventListener('scroll', onReadingScroll);
        clearInterval(interval);
        if (readingSeconds) flush();
      };
    };
    const dialogObserver = new MutationObserver(inspectProjectWindow);
    dialogObserver.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['open'] });
    inspectProjectWindow();
    const onVisibility = () => {
      if (document.hidden) flush(true);
    };
    const onPageHide = () => flush(true);
    record({ type: 'page_open' });
    record({ type: 'device', category: broadDevice() });
    settle();
    const sendInterval = setInterval(() => flush(), 10000);
    const activeInterval = setInterval(measure, 10000);
    window.addEventListener('kinetic:section-change', onSection);
    window.addEventListener('scroll', settle, { passive: true });
    window.addEventListener('pointerdown', onInteraction, { passive: true });
    window.addEventListener('keydown', onInteraction);
    document.addEventListener('click', onClick, true);
    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('pagehide', onPageHide);
    window.addEventListener('portfolio:feedback-invitation-shown', onCustom);
    window.addEventListener('portfolio:feedback-submitted', onCustom);
    return () => {
      stopped = true;
      clearTimeout(sectionTimer);
      clearInterval(sendInterval);
      clearInterval(activeInterval);
      dialogObserver.disconnect();
      readingCleanup();
      window.removeEventListener('kinetic:section-change', onSection);
      window.removeEventListener('scroll', settle);
      window.removeEventListener('pointerdown', onInteraction);
      window.removeEventListener('keydown', onInteraction);
      document.removeEventListener('click', onClick, true);
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('pagehide', onPageHide);
      window.removeEventListener('portfolio:feedback-invitation-shown', onCustom);
      window.removeEventListener('portfolio:feedback-submitted', onCustom);
    };
  }, [rootRef, enabled, consent]);
  return null;
}
