import { getCliClient } from 'sanity/cli';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

const client = getCliClient({ apiVersion: '2026-11-16' });
const apply = process.argv.includes('--apply');
const existing = await client.fetch(
  '*[_type == "skill" && (_id == "skill-zod" || slug.current == "zod" || name in ["Zod", "zod", "ZOD"])]{_id,name,visible}',
);
if (existing.length) {
  console.log(
    `Zod already exists as ${existing.map((item) => item._id).join(', ')}; no change.`,
  );
  process.exit(0);
}
const category = await client.fetch(
  '*[_type == "skillCategory" && title == "Tools"][0]{_id}',
);
if (!category?._id) throw new Error('The existing Tools skill category is required.');
const count = await client.fetch('count(*[_type == "skill"])');
console.log(
  `Current Skills Library: ${count} records. Zod will be hidden from public Skills.`,
);
if (!apply) {
  console.log(
    'Dry run only. Use --apply with an authenticated Sanity CLI session to publish.',
  );
  process.exit(0);
}

// Official Zod artwork: https://github.com/colinhacks/zod/blob/main/logo/Logo.png
const logoPath = fileURLToPath(
  new URL('../../public/skills/png/zod.png', import.meta.url),
);
const logo = await client.assets.upload('image', await readFile(logoPath), {
  filename: 'zod-official-logo.png',
});
await client.createIfNotExists({
  _id: 'skill-zod',
  _type: 'skill',
  aliases: ['schema validation'],
  category: { _ref: category._id, _type: 'reference' },
  logo: {
    _type: 'image',
    alt: 'Zod logo',
    asset: { _ref: logo._id, _type: 'reference' },
  },
  name: 'Zod',
  order: count,
  slug: { _type: 'slug', current: 'zod' },
  status: 'Working With',
  visible: false,
});
const saved = await client.fetch(
  '*[_id == "skill-zod"][0]{_id,name,visible,"logoUrl":logo.asset->url}',
);
if (!saved?.logoUrl || saved.visible !== false)
  throw new Error('Zod was created, but its hidden state or logo could not be verified.');
console.log(
  `Published ${saved._id} with its official logo; public Skills visibility is off.`,
);
