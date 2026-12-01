import { useEffect, useState, useSyncExternalStore } from 'react';
import CrowdCanvas from './CrowdCanvas.jsx';
import '../styles/contact.css';

const subscribe = () => () => {};

export default function ContactSection({
  contact,
  indicator = 'Contact',
  copyrightYear,
  useManualCopyrightYear = false,
  fullName = 'Abdul Saboor',
  uiLabels,
}) {
  const [copyStatus, setCopyStatus] = useState('');
  const [automaticYear, setAutomaticYear] = useState(() => new Date().getFullYear());
  const mounted = useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  );
  const lines = contact.headline.split(/\r?\n/).filter(Boolean);

  useEffect(() => {
    let timeoutId;
    const refreshYear = () => {
      window.clearTimeout(timeoutId);
      const now = new Date();
      setAutomaticYear(now.getFullYear());
      const tomorrow = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
      timeoutId = window.setTimeout(refreshYear, tomorrow.getTime() - now.getTime() + 10);
    };
    refreshYear();
    document.addEventListener('visibilitychange', refreshYear);
    return () => {
      window.clearTimeout(timeoutId);
      document.removeEventListener('visibilitychange', refreshYear);
    };
  }, []);

  const copyEmail = async () => {
    try {
      await navigator.clipboard.writeText(contact.email);
      setCopyStatus('Email address copied');
    } catch {
      setCopyStatus('Copy unavailable. Use the email link instead.');
    }
  };

  if (!mounted) return null;

  return (
    <section
      id="contact"
      className="contact"
      aria-label="Contact"
      aria-hidden="true"
      inert
    >
      <div className="contact__inner">
        <p
          className="contact__indicator"
          data-cms-edit="siteSettings|siteSettings|sectionIndicators.contact"
        >
          {indicator}
        </p>
        <div className="contact__body">
          <div className="contact__editorial">
            <h2 data-cms-edit="contact|contact|headline">
              {lines.map((line) => (
                <span key={line}>{line}</span>
              ))}
            </h2>
            <p className="contact__intro" data-cms-edit="contact|contact|supportingCopy">
              {contact.supportingCopy}
            </p>
          </div>
          <div className="contact__details">
            <div className="contact__email-block">
              <a
                className="contact__email"
                href={`mailto:${contact.email}`}
                data-cms-edit="contact|contact|email"
              >
                {contact.email}
                <span aria-hidden="true">↗</span>
              </a>
              <button type="button" className="contact__copy" onClick={copyEmail}>
                {uiLabels?.copyEmail || 'Copy email'}
              </button>
              <span className="contact__copy-status" role="status" aria-live="polite">
                {copyStatus}
              </span>
            </div>
            <nav aria-label="Social links" className="contact__socials">
              {contact.socialLinks
                .filter((link) => link.visible)
                .map((link) => (
                  <a
                    key={`${link.label}-${link.url}`}
                    href={link.url}
                    data-cms-edit="contact|contact|socialLinks"
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    {link.label}
                    <span aria-hidden="true">↗</span>
                  </a>
                ))}
            </nav>
          </div>
        </div>
      </div>
      <div className="contact__crowd-scene">
        <CrowdCanvas src={contact.crowdSpriteUrl || undefined} />
        <div className="contact__ground">
          <span>
            © {useManualCopyrightYear && copyrightYear ? copyrightYear : automaticYear}{' '}
            {fullName}.
          </span>
          <button
            type="button"
            onClick={() =>
              window.dispatchEvent(
                new CustomEvent('kinetic:navigate-section', {
                  detail: { id: 'home' },
                }),
              )
            }
          >
            {uiLabels?.backToTop || 'Back to top'} <span aria-hidden="true">↑</span>
          </button>
        </div>
      </div>
    </section>
  );
}
