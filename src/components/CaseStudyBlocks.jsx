import { useLayoutEffect, useRef } from 'react';
import BentoGallery from './BentoGallery.jsx';
import LoadedImage from './LoadedImage.jsx';
import { displayImageUrl } from '../projects/media.js';

function BlockHeading({ number, label, title, labelEdit, titleEdit, headingRef }) {
  return (
    <div className="case-block__heading">
      {number != null && (
        <p className="case-block__index" data-cms-edit={labelEdit}>
          {String(number).padStart(2, '0')}
          {label ? ` / ${label}` : ''}
        </p>
      )}
      <h2 ref={headingRef} data-cms-edit={titleEdit}>
        {title}
      </h2>
    </div>
  );
}

function EditorialComposition({
  heading,
  common,
  children,
  supportingLength = 0,
  side = 'left',
}) {
  const sectionRef = useRef(null);
  const headingRef = useRef(null);
  const titleLength = heading.title?.length || 0;
  const headingShare = Math.min(
    1.3,
    Math.max(0.92, 1.08 + (titleLength - 30) / 180 - (supportingLength - 120) / 800),
  );

  useLayoutEffect(() => {
    const title = headingRef.current;
    const section = sectionRef.current;
    if (!title || !section) return undefined;
    const update = () =>
      section.style.setProperty(
        '--statement-heading-midpoint',
        `${title.getBoundingClientRect().height / 2}px`,
      );
    update();
    const observer = new ResizeObserver(update);
    observer.observe(title);
    return () => observer.disconnect();
  }, [heading.title]);

  return (
    <section
      {...common}
      ref={sectionRef}
      data-heading-side={side}
      style={{ '--statement-heading-share': `${headingShare}fr` }}
    >
      <BlockHeading {...heading} headingRef={headingRef} />
      {children && <div className="case-block__editorial-copy">{children}</div>}
    </section>
  );
}

function CaseStudyBlock({
  block,
  number,
  onReturn,
  gallery,
  onInspect,
  editRoot,
  galleryEditRoot,
  editorialIndex,
}) {
  const title = block.heading || block.headline || block.title || block.requirement;
  const source = block._key ? `${editRoot}[_key=="${block._key}"]` : editRoot;
  const edit = (name) => `${source}.${name}`;
  const heading = {
    number,
    label: block.chapterLabel,
    title,
    labelEdit: edit('chapterLabel'),
    titleEdit: edit(
      block.heading
        ? 'heading'
        : block.headline
          ? 'headline'
          : block.title
            ? 'title'
            : 'requirement',
    ),
  };
  const common = {
    className: `case-block case-block--${block._type}`,
    'data-case-block': block._type,
    'data-case-number': number,
  };
  if (block._type === 'caseStatement')
    return (
      <EditorialComposition
        heading={heading}
        common={{ ...common, className: `${common.className} case-block--editorial` }}
        supportingLength={block.supporting?.length || 0}
        side={editorialIndex % 2 === 0 ? 'left' : 'right'}
      >
        {block.supporting && (
          <p className="case-block__supporting" data-cms-edit={edit('supporting')}>
            {block.supporting}
          </p>
        )}
      </EditorialComposition>
    );
  if (block._type === 'caseTextMedia' && !block.imageUrl)
    return (
      <EditorialComposition
        heading={heading}
        common={{ ...common, className: `${common.className} case-block--editorial` }}
        supportingLength={block.paragraphs.join('').length}
        side={editorialIndex % 2 === 0 ? 'left' : 'right'}
      >
        {block.paragraphs.map((paragraph, index) => (
          <p key={index} data-cms-edit={edit(`paragraphs[${index}]`)}>
            {paragraph}
          </p>
        ))}
      </EditorialComposition>
    );
  if (block._type === 'caseTextMedia')
    return (
      <section {...common} data-image-side={block.alignment}>
        <BlockHeading {...heading} />
        <div className="case-block__text-media">
          <div className="case-block__prose">
            {block.paragraphs.map((paragraph, index) => (
              <p key={index} data-cms-edit={edit(`paragraphs[${index}]`)}>
                {paragraph}
              </p>
            ))}
          </div>
          {block.imageUrl && (
            <figure>
              <LoadedImage
                data-cms-edit={edit('image')}
                src={displayImageUrl(block.imageUrl, 1440)}
                alt={block.imageAlt || ''}
                width={block.imageWidth || undefined}
                height={block.imageHeight || undefined}
                loading="lazy"
                style={
                  block.imageWidth && block.imageHeight
                    ? { aspectRatio: `${block.imageWidth} / ${block.imageHeight}` }
                    : undefined
                }
              />
              {block.caption && (
                <figcaption data-cms-edit={edit('caption')}>{block.caption}</figcaption>
              )}
            </figure>
          )}
        </div>
      </section>
    );
  if (block._type === 'caseContribution')
    return (
      <section {...common}>
        <BlockHeading {...heading} />
        {block.introduction && (
          <p className="case-block__supporting" data-cms-edit={edit('introduction')}>
            {block.introduction}
          </p>
        )}
        <ol className="case-block__list">
          {block.responsibilities.map((item, index) => (
            <li key={index}>
              <strong data-cms-edit={edit(`responsibilities[${index}].title`)}>
                {item.title}
              </strong>
              {item.description && (
                <p data-cms-edit={edit(`responsibilities[${index}].description`)}>
                  {item.description}
                </p>
              )}
            </li>
          ))}
        </ol>
      </section>
    );
  if (block._type === 'caseFeature')
    return (
      <section {...common}>
        <BlockHeading {...heading} />
        <p className="case-block__supporting" data-cms-edit={edit('explanation')}>
          {block.explanation}
        </p>
        {block.annotation && (
          <p className="case-block__annotation" data-cms-edit={edit('annotation')}>
            <span aria-hidden="true">↘</span>
            {block.annotation}
          </p>
        )}
      </section>
    );
  if (block._type === 'caseEngineering')
    return (
      <section {...common}>
        <BlockHeading {...heading} />
        <div className="case-block__decision">
          <div>
            <small>Decision</small>
            <p data-cms-edit={edit('decision')}>{block.decision}</p>
          </div>
          <div>
            <small>Reasoning</small>
            <p data-cms-edit={edit('reasoning')}>{block.reasoning}</p>
          </div>
        </div>
        {block.tradeoff && (
          <p className="case-block__tradeoff" data-cms-edit={edit('tradeoff')}>
            <strong>Trade-off</strong> {block.tradeoff}
          </p>
        )}
      </section>
    );
  if (block._type === 'caseArchitecture')
    return (
      <section {...common}>
        <BlockHeading {...heading} />
        {block.explanation && (
          <p className="case-block__supporting" data-cms-edit={edit('explanation')}>
            {block.explanation}
          </p>
        )}
        <ol className="case-block__layers">
          {block.layers.map((layer, index) => (
            <li key={index}>
              <span>{String(index + 1).padStart(2, '0')}</span>
              <strong data-cms-edit={edit(`layers[${index}].name`)}>{layer.name}</strong>
              <p data-cms-edit={edit(`layers[${index}].description`)}>
                {layer.description}
              </p>
            </li>
          ))}
        </ol>
      </section>
    );
  if (block._type === 'caseTechnology')
    return (
      <section {...common}>
        <BlockHeading {...heading} />
        <ul className="case-block__technologies">
          {block.technologyRefs.map((item) => (
            <li key={item._id} data-skill-id={item._id}>
              {item.logoUrl && <img src={item.logoUrl} alt="" loading="lazy" />}
              <span data-cms-edit={`skill|${item._id}|name`}>{item.name}</span>
            </li>
          ))}
        </ul>
      </section>
    );
  if (block._type === 'caseOutcome')
    return (
      <section {...common}>
        <BlockHeading {...heading} />
        <p className="case-block__supporting" data-cms-edit={edit('currentOutcome')}>
          {block.currentOutcome}
        </p>
        <div className="case-block__roadmap">
          <div>
            <h3>Implemented</h3>
            <ul data-cms-edit={edit('implemented')}>
              {block.implemented.map((item, index) => (
                <li key={index}>{item}</li>
              ))}
            </ul>
          </div>
          <div>
            <h3>Planned</h3>
            <ul data-cms-edit={edit('planned')}>
              {block.planned.map((item, index) => (
                <li key={index}>{item}</li>
              ))}
            </ul>
          </div>
        </div>
        {block.evidence && (
          <p className="case-block__evidence" data-cms-edit={edit('evidence')}>
            {block.evidence}
          </p>
        )}
      </section>
    );
  if (block._type === 'caseClosing')
    return (
      <section {...common}>
        <BlockHeading {...heading} number={null} />
        {block.supporting && (
          <p className="case-block__supporting" data-cms-edit={edit('supporting')}>
            {block.supporting}
          </p>
        )}
        <button type="button" className="case-block__return" onClick={onReturn}>
          Return to portfolio ↗
        </button>
      </section>
    );
  if (block._type === 'caseGalleryChapter')
    return (
      <section {...common}>
        <p className="case-block__index" data-cms-edit={edit('chapterLabel')}>
          {String(number).padStart(2, '0')}
          {block.chapterLabel ? ` / ${block.chapterLabel}` : ''}
        </p>
        <BentoGallery
          gallery={gallery}
          heading={block.heading}
          introduction={block.introduction}
          editSource={galleryEditRoot}
          headingEdit={edit('heading')}
          introductionEdit={edit('introduction')}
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
  const editBase = `${kind === 'creative' ? 'creativeWork' : 'project'}|${project._id}|`;
  const editRoot = `${editBase}caseStudy.blocks`;
  return (
    <div className="case-study__chapters">
      {study.introduction && (
        <p
          className="case-study__introduction"
          data-cms-edit={`${editBase}caseStudy.introduction`}
        >
          {study.introduction}
        </p>
      )}
      {visibleBlocks.map((block, index) => (
        <CaseStudyBlock
          key={block._key || `${block._type}-${index}`}
          block={block}
          number={index + 1}
          editorialIndex={
            visibleBlocks
              .slice(0, index)
              .filter(
                (item) =>
                  item._type === 'caseStatement' ||
                  (item._type === 'caseTextMedia' && !item.imageUrl),
              ).length
          }
          onReturn={onReturn}
          gallery={project.gallery}
          onInspect={onInspect}
          editRoot={editRoot}
          galleryEditRoot={`${editBase}gallery`}
        />
      ))}
    </div>
  );
}

export default CaseStudyBlocks;
