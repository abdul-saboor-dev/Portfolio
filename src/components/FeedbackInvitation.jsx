import { useEffect, useRef, useState } from 'react';
import '../styles/feedback-invitation.css';

const SESSION_KEY = 'portfolio-feedback-invitation-v1';
let seenWithoutStorage = false;

function alreadySeen() {
  try {
    return sessionStorage.getItem(SESSION_KEY) === '1';
  } catch {
    return seenWithoutStorage;
  }
}

function markSeen() {
  seenWithoutStorage = true;
  try {
    sessionStorage.setItem(SESSION_KEY, '1');
  } catch {
    // Keep the in-memory guard when session storage is unavailable.
  }
}

export default function FeedbackInvitation({ rootRef, contact }) {
  const [visible, setVisible] = useState(false);
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState('');
  const [status, setStatus] = useState('idle');
  const [error, setError] = useState('');
  const visibleRef = useRef(false);
  const requestId = useRef(null);
  const dismissRef = useRef(() => {});
  const successTimerRef = useRef(null);

  useEffect(() => {
    if (!contact.feedbackEnabled || window.__PORTFOLIO_PREVIEW__ || alreadySeen())
      return undefined;
    const root = rootRef.current;
    if (!root) return undefined;
    let timer;
    let resolved = false;
    const dismiss = () => {
      if (resolved) return;
      resolved = true;
      clearTimeout(timer);
      clearTimeout(successTimerRef.current);
      if (visibleRef.current) {
        visibleRef.current = false;
        setVisible(false);
      }
      markSeen();
    };
    dismissRef.current = dismiss;
    const blocked = () =>
      document.querySelector('dialog[open]') ||
      document.documentElement.dataset.fullscreenInvitation !== 'resolved' ||
      document.documentElement.dataset.themeTransition ||
      root.querySelector('.hero-navigation__mobile[open]');
    const check = () => {
      if (resolved) return;
      const settled = root.dataset.contactActive === 'true';
      if (!settled) {
        clearTimeout(timer);
        timer = undefined;
        if (visibleRef.current) dismiss();
        return;
      }
      if (blocked()) {
        clearTimeout(timer);
        timer = undefined;
        if (visibleRef.current) dismiss();
        return;
      }
      if (!timer && !visibleRef.current) {
        timer = setTimeout(() => {
          timer = undefined;
          if (resolved || root.dataset.contactActive !== 'true' || blocked()) return;
          markSeen();
          visibleRef.current = true;
          setVisible(true);
          window.dispatchEvent(new Event('portfolio:feedback-invitation-shown'));
        }, 2000);
      }
    };
    const observer = new MutationObserver(check);
    observer.observe(root, {
      attributes: true,
      attributeFilter: ['data-contact-active'],
    });
    observer.observe(document.body, {
      subtree: true,
      childList: true,
      attributes: true,
      attributeFilter: ['open'],
    });
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['data-fullscreen-invitation', 'data-theme-transition'],
    });
    const escape = (event) => {
      if (event.key === 'Escape' && visibleRef.current) dismiss();
    };
    window.addEventListener('keydown', escape);
    check();
    return () => {
      clearTimeout(timer);
      clearTimeout(successTimerRef.current);
      observer.disconnect();
      window.removeEventListener('keydown', escape);
      dismissRef.current = () => {};
    };
  }, [contact.feedbackEnabled, rootRef]);

  const dismiss = () => dismissRef.current();
  const submit = async (event) => {
    event.preventDefault();
    if (rating < 1 || rating > 5 || comment.length > 500 || status === 'submitting')
      return;
    requestId.current ||= crypto.randomUUID();
    setStatus('submitting');
    setError('');
    try {
      const response = await fetch('/api/feedback', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify({
          id: requestId.current,
          rating,
          comment: comment.trim(),
          theme: document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light',
        }),
      });
      if (!response.ok) throw new Error('submission failed');
      setStatus('success');
      window.dispatchEvent(new Event('portfolio:feedback-submitted'));
      successTimerRef.current = setTimeout(() => dismissRef.current(), 1800);
    } catch {
      setStatus('error');
      setError('Feedback could not be sent. Please try again.');
    }
  };

  return (
    <aside
      className={`feedback-invitation${visible ? ' feedback-invitation--visible' : ''}`}
      aria-label="Portfolio feedback"
      aria-hidden={!visible}
      inert={!visible}
    >
      <button
        type="button"
        className="feedback-invitation__close"
        aria-label="Dismiss feedback invitation"
        onClick={dismiss}
      >
        ×
      </button>
      {status === 'success' ? (
        <p className="feedback-invitation__thanks" role="status">
          Thank you for your feedback.
        </p>
      ) : (
        <form onSubmit={submit}>
          <h2>{contact.feedbackHeading}</h2>
          <p>{contact.feedbackCopy}</p>
          <div
            className="feedback-invitation__rating"
            role="group"
            aria-label="Rate your experience"
          >
            {[1, 2, 3, 4, 5].map((value) => (
              <button
                key={value}
                type="button"
                aria-label={`${value} ${value === 1 ? 'star' : 'stars'}`}
                aria-pressed={rating === value}
                className={value <= rating ? 'feedback-invitation__star--selected' : ''}
                onClick={() => setRating(value)}
              >
                ★
              </button>
            ))}
          </div>
          <label htmlFor="portfolio-feedback-comment">
            Anything you'd like to share? <span>Optional</span>
          </label>
          <textarea
            id="portfolio-feedback-comment"
            maxLength={500}
            rows={2}
            value={comment}
            onChange={(event) => setComment(event.target.value)}
          />
          <div className="feedback-invitation__actions">
            <small>{comment.length}/500</small>
            <button type="submit" disabled={!rating || status === 'submitting'}>
              {status === 'submitting' ? 'Sending…' : 'Submit feedback'}{' '}
              <span aria-hidden="true">↗</span>
            </button>
          </div>
          {error ? (
            <p className="feedback-invitation__error" role="status">
              {error}
            </p>
          ) : null}
        </form>
      )}
    </aside>
  );
}
