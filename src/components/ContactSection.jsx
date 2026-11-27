import { useState, useSyncExternalStore } from 'react';
import CrowdCanvas from './CrowdCanvas.jsx';
import '../styles/contact.css';

const goHome = () =>
  window.dispatchEvent(
    new CustomEvent('kinetic:navigate-section', { detail: { id: 'home' } }),
  );
const subscribe = () => () => {};

export default function ContactSection({ contact }) {
  const [copyStatus, setCopyStatus] = useState('');
  const mounted = useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  );
  const lines = contact.headline.split(/\r?\n/).filter(Boolean);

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
        <p className="contact__indicator">Contact</p>
        <div className="contact__body">
          <div className="contact__editorial">
            <h2>
              {lines.map((line) => (
                <span key={line}>{line}</span>
              ))}
            </h2>
            <p className="contact__intro">{contact.supportingCopy}</p>
          </div>
          <div className="contact__details">
            <div className="contact__email-block">
              <a className="contact__email" href={`mailto:${contact.email}`}>
                {contact.email}
                <span aria-hidden="true">↗</span>
              </a>
              <button type="button" className="contact__copy" onClick={copyEmail}>
                Copy email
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
      <CrowdCanvas />
      <footer className="contact__footer">
        <span className="contact__signature" aria-hidden="true">
          AS
        </span>
        <span>© {new Date().getFullYear()} Abdul Saboor.</span>
        <button type="button" onClick={goHome}>
          Back to top <span aria-hidden="true">↑</span>
        </button>
        <span className="contact__credits">
          Animation:{' '}
          <a
            href="https://skiper-ui.com/v1/skiper39"
            target="_blank"
            rel="noopener noreferrer"
          >
            Skiper UI
          </a>
          <span aria-hidden="true"> · </span>
          Illustrations:{' '}
          <a href="https://www.openpeeps.com/" target="_blank" rel="noopener noreferrer">
            Open Peeps
          </a>
        </span>
      </footer>
    </section>
  );
}
