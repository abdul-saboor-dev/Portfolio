import { useMemo, useRef, useSyncExternalStore } from 'react';
import { buildPyramidRows, getIrregularRowPlacement } from '../skills/pyramidLayout.js';
import useSkillCallouts from './SkillCallouts.jsx';

function SkillIcon({ skill, index, callouts }) {
  const handleError = (event) => {
    const image = event.currentTarget;
    if (image.dataset.fallbackApplied !== 'true' && skill.alternateLogoUrl) {
      image.dataset.fallbackApplied = 'true';
      image.src = skill.alternateLogoUrl;
      return;
    }
    image.hidden = true;
    image.nextElementSibling?.removeAttribute('hidden');
  };

  return (
    <li
      className="skills-stage__item"
      data-skill-index={index}
      data-skill-id={skill._id}
      data-skill-row={skill.rowIndex}
      data-skill-column={skill.columnIndex}
      style={{
        '--skills-item-x': `calc(${skill.constellation.x} * var(--skills-icon-size))`,
        '--skills-item-y': `calc(${skill.constellation.y} * var(--skills-icon-size))`,
      }}
      onPointerEnter={(event) => {
        if (event.pointerType === 'mouse' || event.pointerType === 'pen')
          callouts.open(skill);
      }}
      onPointerLeave={(event) => {
        if (event.pointerType === 'mouse' || event.pointerType === 'pen')
          callouts.close();
      }}
    >
      <button
        className="skills-stage__trigger"
        type="button"
        aria-label={skill.name}
        tabIndex={callouts.ready ? 0 : -1}
        onFocus={(event) => {
          if (event.currentTarget.matches(':focus-visible')) callouts.open(skill);
        }}
        onBlur={callouts.close}
        onClick={() => {
          if (matchMedia('(hover: none)').matches) {
            if (callouts.active?.id === skill._id) callouts.close();
            else callouts.open(skill);
          }
        }}
      >
        <img
          className="skills-stage__icon"
          data-cms-edit={`skill|${skill._id}|logo`}
          src={skill.logoUrl}
          alt=""
          width="72"
          height="72"
          decoding="async"
          loading="eager"
          onError={handleError}
        />
        <span className="skills-stage__fallback" hidden>
          {skill.name}
        </span>
      </button>
    </li>
  );
}

function SkillsSection({ presentation, skills, indicator = 'Skills' }) {
  const stageRef = useRef(null);
  const mounted = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  );
  const callouts = useSkillCallouts(stageRef, mounted);
  const rows = useMemo(() => buildPyramidRows(skills), [skills]);
  const maxRow = Math.max(1, ...rows.map((row) => row.length));
  if (!mounted || rows.length === 0) return null;

  return (
    <section
      ref={stageRef}
      id="skills"
      className="skills-stage"
      aria-labelledby="skills-heading"
      aria-hidden="true"
      data-skills-state="pending"
      inert
    >
      <div
        className="skills-stage__content"
        style={{
          '--skills-max-row': maxRow,
          '--skills-row-count': rows.length,
        }}
      >
        <header className="skills-stage__header">
          <h2
            id="skills-heading"
            data-cms-edit="siteSettings|siteSettings|sectionIndicators.skills"
          >
            {indicator}
          </h2>
        </header>

        <div className="skills-stage__body">
          <div className="skills-stage__copy" data-skills-copy>
            <h3 data-cms-edit="skillsPresentation|skillsPresentation|heading">
              {presentation.heading}
            </h3>
            <p data-cms-edit="skillsPresentation|skillsPresentation|description">
              {presentation.description}
            </p>
          </div>

          <div className="skills-stage__formation" data-skills-formation>
            {rows.map((row, rowIndex) => {
              const placement = getIrregularRowPlacement(rowIndex, row.length, maxRow);
              return (
                <ul
                  className="skills-stage__row"
                  key={`skill-row-${rowIndex}`}
                  style={{
                    '--skills-row-x': `calc(${placement.x} * var(--skills-icon-size))`,
                    '--skills-row-y': `calc(${placement.y} * var(--skills-icon-size))`,
                  }}
                >
                  {row.map((skill) => (
                    <SkillIcon
                      key={skill._id}
                      skill={skill}
                      index={skill.itemIndex}
                      callouts={callouts}
                    />
                  ))}
                </ul>
              );
            })}
          </div>
        </div>
      </div>
      {callouts.overlay}
    </section>
  );
}

export default SkillsSection;
