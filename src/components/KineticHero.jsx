import { useRef } from 'react';
import { KINETIC_TIMING } from '../animation/kineticTiming.js';
import { useKineticEntrance } from '../animation/useKineticEntrance.js';
import { useScrollIdentity } from '../animation/useScrollIdentity.js';
import AboutSection from './AboutSection.jsx';
import EducationSection from './EducationSection.jsx';
import HeroActions from './HeroActions.jsx';
import HeroNavigation from './HeroNavigation.jsx';
import HeroScrollCue from './HeroScrollCue.jsx';
import KineticWordmark from './KineticWordmark.jsx';
import SkillsSection from './SkillsSection.jsx';
import ProjectsSection from './ProjectsSection.jsx';
import ContactSection from './ContactSection.jsx';
import FullscreenInvitation from './FullscreenInvitation.jsx';
import FeedbackInvitation from './FeedbackInvitation.jsx';
import PortfolioAnalytics from '../analytics/PortfolioAnalytics.jsx';

function KineticHero({
  about,
  education,
  skills,
  skillsPresentation,
  projects,
  creativeWork,
  projectsCopy,
  contact,
  profile,
  displayName,
  contentStatus,
  siteSettings,
}) {
  const heroRef = useRef(null);
  useKineticEntrance(heroRef);
  useScrollIdentity(heroRef);

  return (
    <header
      id="home"
      ref={heroRef}
      className="kinetic-hero"
      data-content-status={contentStatus}
      data-entrance="preparing"
      data-entrance-stage="orbit"
      data-entrance-progress="0.000"
      data-loader-minimum-ms={KINETIC_TIMING.minimumLoaderPresentationMs}
    >
      <div className="kinetic-hero__frame">
        <HeroNavigation labels={siteSettings?.navigationLabels} />

        <div className="kinetic-hero__composition">
          <KineticWordmark accessibleName={profile.fullName.toUpperCase()} />

          <div className="kinetic-hero__support" aria-label="Professional identity">
            <div className="kinetic-hero__identity">
              <div className="kinetic-hero__statements">
                {profile.heroStatements.map((statement) => (
                  <p className="kinetic-hero__statement-line" key={statement}>
                    <span data-hero-statement>{statement}</span>
                  </p>
                ))}
              </div>

              {profile.heroIntroduction ? (
                <p className="kinetic-hero__introduction">{profile.heroIntroduction}</p>
              ) : null}
            </div>

            <HeroActions
              cvActionLabel={profile.cvActionLabel}
              cvDocument={profile.cv}
              cvVisible={profile.cvVisible}
              projectsAction={profile.projectsAction}
            />
            <HeroScrollCue />
          </div>
        </div>
      </div>

      <AboutSection narrative={about.narrative} heading={about.heading} />
      <EducationSection
        records={education}
        indicator={siteSettings?.sectionIndicators?.education}
      />
      <SkillsSection
        presentation={skillsPresentation}
        skills={skills}
        indicator={siteSettings?.sectionIndicators?.skills}
      />
      <ProjectsSection
        projects={projects}
        creativeWork={creativeWork}
        copy={projectsCopy}
        indicator={siteSettings?.sectionIndicators?.projects}
        uiLabels={siteSettings?.uiLabels}
      />
      <ContactSection
        contact={contact}
        indicator={siteSettings?.sectionIndicators?.contact}
        copyrightYear={siteSettings?.copyrightYear}
        useManualCopyrightYear={siteSettings?.useManualCopyrightYear}
        fullName={displayName}
        uiLabels={siteSettings?.uiLabels}
        analyticsEnabled={siteSettings?.analyticsEnabled}
      />
      <FullscreenInvitation rootRef={heroRef} />
      <FeedbackInvitation rootRef={heroRef} contact={contact} />
      <PortfolioAnalytics rootRef={heroRef} enabled={siteSettings?.analyticsEnabled} />
    </header>
  );
}

export default KineticHero;
