import KineticHero from './components/KineticHero.jsx';
import GlobalViewingControls from './components/GlobalViewingControls.jsx';
import { usePortfolioContent } from './cms/index.js';
import { useSiteMetadata } from './cms/useSiteMetadata.js';

function App() {
  const { content, status } = usePortfolioContent();
  const displayName =
    content.profile.fullName === 'ABDUL SABOOR'
      ? 'Abdul Saboor'
      : content.profile.fullName;
  useSiteMetadata(content.siteSettings);
  return (
    <>
      <a className="skip-link" href="#main-content">
        Skip to portfolio
      </a>
      <main id="main-content" aria-label={`${displayName} portfolio`} tabIndex="-1">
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
          displayName={displayName}
          contentStatus={status}
          siteSettings={content.siteSettings}
        />
      </main>
      <GlobalViewingControls />
    </>
  );
}

export default App;
