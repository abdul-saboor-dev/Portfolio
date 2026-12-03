import { getCliClient } from 'sanity/cli';
import { CONTENT_LIMITS } from '@portfolio/content-model';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

const client = getCliClient({ apiVersion: '2026-11-16' });
const apply = process.argv.includes('--apply');
const directory = new URL('../content/dae2uni/', import.meta.url);
const content = JSON.parse(await readFile(new URL('case-study.json', directory), 'utf8'));
const source = (filename) => fileURLToPath(new URL(filename, directory));
const die = (message) => {
  throw new Error(`DAE2UNI case study: ${message}`);
};
const checkText = (value, maximum, label) => {
  if (typeof value !== 'string' || !value.trim() || value.length > maximum)
    die(`${label} must be nonempty and at most ${maximum} characters.`);
};

checkText(content.category, 90, 'Category');
checkText(content.introduction, CONTENT_LIMITS.caseStudyCopy, 'Introduction');
if (content.gallery.images.length > CONTENT_LIMITS.caseStudyGalleryImages)
  die('Too many supporting images.');
if (new Set(content.technologyIds).size !== content.technologyIds.length)
  die('Technology references must be unique.');
if (
  new Set(content.gallery.images.map((item) => item.key)).size !==
  content.gallery.images.length
)
  die('Gallery keys must be unique.');
if (new Set(content.blocks.map((item) => item._key)).size !== content.blocks.length)
  die('Chapter keys must be unique.');
for (const item of content.gallery.images) {
  checkText(item.alt, 160, `${item.key} alt text`);
  checkText(item.caption, 160, `${item.key} caption`);
}
for (const block of content.blocks) {
  const heading = block.headline || block.heading || block.requirement;
  checkText(heading, CONTENT_LIMITS.caseStudyHeadline, `${block._key} heading`);
  for (const field of [
    'supporting',
    'explanation',
    'currentOutcome',
    'decision',
    'reasoning',
    'tradeoff',
    'introduction',
  ])
    if (block[field])
      checkText(block[field], CONTENT_LIMITS.caseStudyCopy, `${block._key}.${field}`);
  for (const paragraph of block.paragraphs || [])
    checkText(paragraph, CONTENT_LIMITS.caseStudyCopy, `${block._key} paragraph`);
  for (const layer of block.layers || []) {
    checkText(layer.name, 80, `${block._key} layer name`);
    checkText(
      layer.description,
      CONTENT_LIMITS.caseStudyCopy,
      `${block._key} layer description`,
    );
  }
  for (const list of ['implemented', 'planned'])
    for (const item of block[list] || [])
      checkText(item, CONTENT_LIMITS.caseStudyListItem, `${block._key} ${list} item`);
}

const [project, draft, technologies] = await Promise.all([
  client.getDocument(content.projectId),
  client.getDocument(`drafts.${content.projectId}`),
  client.fetch(
    '*[_type == "skill" && _id in $ids]{_id,name,visible,"logo":logo.asset->url}',
    {
      ids: content.technologyIds,
    },
  ),
]);
if (!project || project._type !== 'project')
  die('The existing published project is missing.');
if (draft)
  die(
    'An unpublished project draft exists. Review it before changing the published document.',
  );
if (!project.desktopPreview?.asset?._ref || !project.liveUrl || !project.githubUrl)
  die('The existing cover or project actions are missing.');
if (
  technologies.length !== content.technologyIds.length ||
  technologies.some((item) => !item.logo)
)
  die('Every selected technology needs an existing Sanity record and logo.');
const technologyRefs = content.technologyIds.map((_ref) => ({
  _type: 'reference',
  _ref,
  _key: _ref,
}));

const files = await Promise.all(
  content.gallery.images.map(async (item) => {
    const data = await readFile(source(item.file));
    const sha1hash = createHash('sha1').update(data).digest('hex');
    const asset = await client.fetch(
      '*[_type == "sanity.imageAsset" && sha1hash == $hash][0]{_id,url}',
      { hash: sha1hash },
    );
    return { ...item, data, sha1hash, asset };
  }),
);

console.log(
  JSON.stringify(
    {
      mode: apply ? 'apply' : 'dry-run',
      project: project._id,
      existingCover: project.desktopPreview.asset._ref,
      chapterCount: content.blocks.length,
      technologyNames: content.technologyIds.map(
        (id) => technologies.find((item) => item._id === id).name,
      ),
      supportingImages: files.map(({ file, sha1hash, asset }) => ({
        file,
        sha1: sha1hash.slice(0, 12),
        existingAsset: asset?._id || null,
      })),
      changes: ['category', 'technologyRefs', 'gallery', 'caseStudy', 'showCaseStudy'],
    },
    null,
    2,
  ),
);
if (!apply) process.exit(0);

const galleryImages = [];
for (const file of files) {
  const asset =
    file.asset ||
    (await client.assets.upload('image', file.data, {
      filename: `dae2uni-${file.file}`,
    }));
  if (!asset?._id) die(`Upload failed for ${file.file}.`);
  galleryImages.push({
    _key: file.key,
    _type: 'caseGalleryImage',
    image: {
      _type: 'image',
      alt: file.alt,
      asset: { _type: 'reference', _ref: asset._id },
    },
    caption: file.caption,
    featured: file.featured,
    visible: true,
  });
}
const blocks = content.blocks.map((block) => ({
  ...block,
  visible: true,
  ...(block._type === 'caseTechnology' ? { technologyRefs } : {}),
  ...(block._type === 'caseArchitecture'
    ? {
        technologyRefs,
        layers: block.layers.map((layer, index) => ({
          ...layer,
          _type: 'object',
          _key: `layer-${index + 1}`,
        })),
      }
    : {}),
}));
const update = {
  category: content.category,
  technologyRefs,
  gallery: {
    _type: 'caseGallery',
    enabled: true,
    heading: content.gallery.heading,
    introduction: content.gallery.introduction,
    images: galleryImages,
  },
  caseStudy: {
    _type: 'caseStudy',
    introduction: content.introduction,
    blocks,
  },
  showCaseStudy: true,
};
const stable = (value) =>
  JSON.stringify(value, (_, item) =>
    item && !Array.isArray(item) && typeof item === 'object'
      ? Object.fromEntries(Object.entries(item).sort(([a], [b]) => a.localeCompare(b)))
      : item,
  );
if (
  Object.entries(update).every(([key, value]) => stable(project[key]) === stable(value))
) {
  console.log('Already published with matching content; no change.');
  process.exit(0);
}
await client.patch(project._id).ifRevisionId(project._rev).set(update).commit();
const saved = await client.getDocument(project._id);
if (
  !saved?.showCaseStudy ||
  saved.gallery?.images?.length !== files.length ||
  saved.caseStudy?.blocks?.length !== blocks.length ||
  saved.technologyRefs?.length !== technologyRefs.length
)
  die('Published document did not pass post-write verification.');
console.log(
  `Published ${saved._id}: ${blocks.length} chapters, ${files.length} supporting images, ${technologyRefs.length} technology references.`,
);
