import { visionTool } from '@sanity/vision';
import { defineConfig } from 'sanity';
import { defineLocations, presentationTool } from 'sanity/presentation';
import { structureTool } from 'sanity/structure';
import { schemaTypes } from './schemaTypes/index.js';
import { singletonTypes, structure } from './structure.js';
import InsightsTool from './insights/InsightsTool.jsx';

const projectId = process.env.SANITY_STUDIO_PROJECT_ID;
const dataset = process.env.SANITY_STUDIO_DATASET || 'production';
const previewUrl = process.env.SANITY_STUDIO_PREVIEW_URL || 'http://localhost:4174';
const sectionLocation = (section, title) =>
  defineLocations({
    select: { title: 'title' },
    resolve: () => ({ locations: [{ title, href: `/#${section}` }] }),
  });
const recordLocation = (section, type, title) =>
  defineLocations({
    select: { id: '_id', title: 'title' },
    resolve: (document) => ({
      locations: [
        {
          title: document?.title || title,
          href: `/?cmsType=${type}&cmsId=${encodeURIComponent(document?.id?.replace(/^drafts\./, '') || '')}#${section}`,
        },
      ],
    }),
  });
const locations = {
  profile: sectionLocation('home', 'Home'),
  about: sectionLocation('about', 'About'),
  education: recordLocation('education', 'education', 'Education record'),
  skill: recordLocation('skills', 'skill', 'Skill'),
  skillCategory: sectionLocation('skills', 'Skills'),
  skillsPresentation: sectionLocation('skills', 'Skills'),
  project: recordLocation('projects', 'project', 'Development project'),
  creativeWork: recordLocation('projects', 'creativeWork', 'Creative artwork'),
  projectsSettings: sectionLocation('projects', 'Projects'),
  contact: sectionLocation('contact', 'Contact'),
  siteSettings: sectionLocation('home', 'Site settings'),
};

if (!projectId) {
  throw new Error(
    'SANITY_STUDIO_PROJECT_ID is required. Copy studio/.env.example to studio/.env.local.',
  );
}

export default defineConfig({
  name: 'portfolio',
  title: 'Abdul Saboor Portfolio',
  projectId,
  dataset,
  plugins: [
    structureTool({ structure }),
    presentationTool({
      previewUrl: {
        initial: previewUrl,
        previewMode: {
          enable: '/api/draft-mode/enable',
          disable: '/api/draft-mode/disable',
        },
      },
      resolve: { locations },
      allowOrigins: [new URL(previewUrl).origin],
    }),
    visionTool({ defaultApiVersion: '2026-11-16' }),
  ],
  tools: [
    {
      name: 'insights',
      title: 'Insights',
      component: InsightsTool,
    },
  ],
  schema: {
    types: schemaTypes,
  },
  document: {
    drafts: { enabled: true },
    newDocumentOptions: (previous) =>
      previous.filter(({ templateId }) => !singletonTypes.has(templateId)),
    actions: (previous, { schemaType }) =>
      singletonTypes.has(schemaType)
        ? previous.filter(({ action }) => action !== 'duplicate' && action !== 'delete')
        : previous,
  },
});
