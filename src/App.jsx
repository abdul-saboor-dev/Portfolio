import { useSyncExternalStore } from 'react';
import KineticHero from './components/KineticHero.jsx';
import { usePortfolioContent } from './cms/index.js';

const subscribe = () => () => {};

function App() {
  const { content, status } = usePortfolioContent();
  const mounted = useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  );

  return (
    <>
      <a className="skip-link" href="#main-content">
        Skip to portfolio
      </a>
      <main id="main-content" aria-label="Abdul Saboor portfolio" tabIndex="-1">
        <KineticHero
          about={content.about}
          education={content.education}
          skills={content.skills}
          skillsPresentation={content.skillsPresentation}
          projects={content.projects}
          creativeWork={content.creativeWork}
          projectsCopy={content.projectsCopy}
          contact={content.contact}
          profile={content.profile}
          contentStatus={status}
        />
        {mounted && <div className="contact-tail" aria-hidden="true" />}
      </main>
    </>
  );
}

export default App;
