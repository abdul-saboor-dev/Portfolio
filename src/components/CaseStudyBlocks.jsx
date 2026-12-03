function BlockHeading({ number, label, title }) {
  return (
    <div className="case-block__heading">
      {number != null && (
        <p className="case-block__index">
          {String(number).padStart(2, '0')}
          {label ? ` / ${label}` : ''}
        </p>
      )}
      <h2>{title}</h2>
    </div>
  );
}

import BentoGallery from './BentoGallery.jsx';

function CaseStudyBlock({ block, number, onReturn, gallery, onInspect }) {
  const title = block.heading || block.headline || block.title || block.requirement;
  const common = {
    className: `case-block case-block--${block._type}`,
    'data-case-block': block._type,
    'data-case-number': number,
  };
  if (block._type === 'caseStatement')
    return (
      <section {...common}>
        <BlockHeading number={number} label={block.chapterLabel} title={block.headline} />
        {block.supporting && <p className="case-block__supporting">{block.supporting}</p>}
      </section>
    );
  if (block._type === 'caseTextMedia')
    return (
      <section {...common} data-image-side={block.alignment}>
        <BlockHeading number={number} label={block.chapterLabel} title={title} />
        <div className="case-block__text-media">
          <div className="case-block__prose">
            {block.paragraphs.map((paragraph, index) => (
              <p key={index}>{paragraph}</p>
            ))}
          </div>
          {block.imageUrl && (
            <figure>
              <img
                src={block.imageUrl}
                alt={block.imageAlt || ''}
                width={block.imageWidth || undefined}
                height={block.imageHeight || undefined}
                loading="lazy"
              />
              {block.caption && <figcaption>{block.caption}</figcaption>}
            </figure>
          )}
        </div>
      </section>
    );
  if (block._type === 'caseContribution')
    return (
      <section {...common}>
        <BlockHeading number={number} label={block.chapterLabel} title={title} />
        {block.introduction && (
          <p className="case-block__supporting">{block.introduction}</p>
        )}
        <ol className="case-block__list">
          {block.responsibilities.map((item, index) => (
            <li key={index}>
              <strong>{item.title}</strong>
              {item.description && <p>{item.description}</p>}
            </li>
          ))}
        </ol>
      </section>
    );
  if (block._type === 'caseFeature')
    return (
      <section {...common}>
        <BlockHeading number={number} label={block.chapterLabel} title={title} />
        <p className="case-block__supporting">{block.explanation}</p>
        {block.annotation && (
          <p className="case-block__annotation">
            <span aria-hidden="true">↘</span>
            {block.annotation}
          </p>
        )}
      </section>
    );
  if (block._type === 'caseEngineering')
    return (
      <section {...common}>
        <BlockHeading
          number={number}
          label={block.chapterLabel}
          title={block.requirement}
        />
        <div className="case-block__decision">
          <div>
            <small>Decision</small>
            <p>{block.decision}</p>
          </div>
          <div>
            <small>Reasoning</small>
            <p>{block.reasoning}</p>
          </div>
        </div>
        {block.tradeoff && (
          <p className="case-block__tradeoff">
            <strong>Trade-off</strong> {block.tradeoff}
          </p>
        )}
      </section>
    );
  if (block._type === 'caseArchitecture')
    return (
      <section {...common}>
        <BlockHeading number={number} label={block.chapterLabel} title={title} />
        {block.explanation && (
          <p className="case-block__supporting">{block.explanation}</p>
        )}
        <ol className="case-block__layers">
          {block.layers.map((layer, index) => (
            <li key={index}>
              <span>{String(index + 1).padStart(2, '0')}</span>
              <strong>{layer.name}</strong>
              <p>{layer.description}</p>
            </li>
          ))}
        </ol>
      </section>
    );
  if (block._type === 'caseTechnology')
    return (
      <section {...common}>
        <BlockHeading number={number} label={block.chapterLabel} title={title} />
        <ul className="case-block__technologies">
          {block.technologyRefs.map((item) => (
            <li key={item._id}>
              {item.logoUrl && <img src={item.logoUrl} alt="" loading="lazy" />}
              <span>{item.name}</span>
            </li>
          ))}
        </ul>
      </section>
    );
  if (block._type === 'caseOutcome')
    return (
      <section {...common}>
        <BlockHeading number={number} label={block.chapterLabel} title={title} />
        <p className="case-block__supporting">{block.currentOutcome}</p>
        <div className="case-block__roadmap">
          <div>
            <h3>Implemented</h3>
            <ul>
              {block.implemented.map((item, index) => (
                <li key={index}>{item}</li>
              ))}
            </ul>
          </div>
          <div>
            <h3>Planned</h3>
            <ul>
              {block.planned.map((item, index) => (
                <li key={index}>{item}</li>
              ))}
            </ul>
          </div>
        </div>
        {block.evidence && <p className="case-block__evidence">{block.evidence}</p>}
      </section>
    );
  if (block._type === 'caseClosing')
    return (
      <section {...common}>
        <BlockHeading number={null} label={block.chapterLabel} title={block.headline} />
        {block.supporting && <p className="case-block__supporting">{block.supporting}</p>}
        <button type="button" className="case-block__return" onClick={onReturn}>
          Return to portfolio ↗
        </button>
      </section>
    );
  if (block._type === 'caseGalleryChapter')
    return (
      <section {...common}>
        <p className="case-block__index">
          {String(number).padStart(2, '0')}
          {block.chapterLabel ? ` / ${block.chapterLabel}` : ''}
        </p>
        <BentoGallery
          gallery={gallery}
          heading={block.heading}
          introduction={block.introduction}
          onInspect={onInspect}
        />
      </section>
    );
  return null;
}

function CaseStudyBlocks({ project, kind, onReturn, onInspect }) {
  const study = project.caseStudy;
  if (!study?.blocks?.length) return null;
  const visibleBlocks = study.blocks.filter(
    (block) =>
      block._type !== 'caseGalleryChapter' ||
      (project.gallery?.enabled && project.gallery.images?.length),
  );
  return (
    <div
      className="case-study__chapters"
      data-cms-edit={`${kind === 'creative' ? 'creativeWork' : 'project'}|${project._id}|caseStudy.blocks`}
    >
      {study.introduction && (
        <p className="case-study__introduction">{study.introduction}</p>
      )}
      {visibleBlocks.map((block, index) => (
        <CaseStudyBlock
          key={block._key || `${block._type}-${index}`}
          block={block}
          number={index + 1}
          onReturn={onReturn}
          gallery={project.gallery}
          onInspect={onInspect}
        />
      ))}
    </div>
  );
}

export default CaseStudyBlocks;
