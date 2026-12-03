import assert from 'node:assert/strict';
import test from 'node:test';
import { projectExternalActions, projectWindowMode } from '../../src/projects/actions.js';

test('project window mode selects valid content and gives case studies priority', () => {
  const base = { showDetails: false, showCaseStudy: false };
  assert.equal(projectWindowMode(base), null);
  assert.equal(projectWindowMode({ ...base, showDetails: true }), null);
  assert.equal(
    projectWindowMode({ ...base, showDetails: true, extendedDescription: 'Context' }),
    'details',
  );
  assert.equal(
    projectWindowMode({
      ...base,
      showCaseStudy: true,
      caseStudy: { blocks: [{ visible: true }] },
    }),
    'caseStudy',
  );
  assert.equal(
    projectWindowMode({
      ...base,
      showDetails: true,
      extendedDescription: 'Context',
      showCaseStudy: true,
      caseStudy: { blocks: [{ visible: true }] },
    }),
    'caseStudy',
  );
  assert.equal(
    projectWindowMode({
      ...base,
      showCaseStudy: true,
      caseStudy: { blocks: [{ visible: false }] },
    }),
    null,
  );
});

test('external actions are independently optional and preserve the creative legacy URL', () => {
  const project = {
    showLive: true,
    liveUrl: 'https://example.com',
    showGithub: false,
    githubUrl: 'https://github.com/example',
  };
  assert.deepEqual(projectExternalActions(project), {
    live: 'https://example.com',
    github: null,
  });
  assert.deepEqual(
    projectExternalActions({ ...project, showLive: false, showGithub: true }),
    { live: null, github: 'https://github.com/example' },
  );
  assert.deepEqual(
    projectExternalActions(
      { showLive: true, externalUrl: 'https://example.com' },
      'creative',
    ),
    { live: 'https://example.com', github: null },
  );
});
