// Writes Home and About as complete HTML so crawlers and link previews need no JavaScript.
import { readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { build } from 'vite';

const site = 'https://tally.affan.co.in/';
const base = process.env.VITE_BASE ?? '/';
// Release is a separate owner decision after the competition freeze.
const requestedIndexability = process.env.TALLY_INDEXABLE === '1';
const production = process.env.VERCEL_ENV === 'production';
if (requestedIndexability && production && process.env.SITE_URL !== site) {
  throw new Error('Indexable Tally production requires explicit SITE_URL=https://tally.affan.co.in/');
}
const indexable = requestedIndexability && production;
const dist = resolve('dist');
const outDir = resolve('node_modules/.prerender');

// Titles must match the ones Home.tsx sets; tests/e2e/seo.spec.ts compares them.
const pages = [
  {
    route: 'home', file: 'index.html', url: site,
    title: 'Tally · Study time tracker for students',
    description: 'Free study tracker for students. Log a session, rate your confidence, compare time across subjects and see what is due for revision. No account needed.',
    schema: {
      '@context': 'https://schema.org',
      '@graph': [
        { '@type': 'WebSite', name: 'Tally', url: site },
        {
          '@type': 'WebApplication', name: 'Tally', url: site,
          description: 'A free study tracker that shows where study time goes and which subjects are due for revision.',
          applicationCategory: 'EducationalApplication', operatingSystem: 'Any', browserRequirements: 'Requires JavaScript',
          offers: { '@type': 'Offer', price: 0, priceCurrency: 'INR' },
          author: { '@type': 'Person', name: 'Affan', url: 'https://affan.co.in/' },
        },
      ],
    },
  },
  {
    route: 'about', file: 'about.html', url: site + 'about',
    title: 'How Tally works · Study goals and revision reminders',
    description: 'How Tally decides what to revise next: log study time, rate your confidence and get a reminder when a subject has gone too long without a visit.',
  },
];

const escape = text => text.replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;');
function head({ url, title, description, schema }) {
  const property = { type: 'website', site_name: 'Tally', ...(indexable ? { url } : {}), title, description, image: site + 'og.png',
    'image:width': '1200', 'image:height': '630', 'image:alt': 'Tally. See where your time goes.' };
  return [
    `<title>${escape(title)}</title>`,
    `<meta name="description" content="${escape(description)}" />`,
    indexable ? `<link rel="canonical" href="${url}" />` : '<meta name="robots" content="noindex, follow" />',
    ...Object.entries(property).map(([key, value]) => `<meta property="og:${key}" content="${escape(value)}" />`),
    '<meta name="twitter:card" content="summary_large_image" />',
    ...(schema ? [`<script type="application/ld+json">${JSON.stringify(schema).replaceAll('<', '\\u003c')}</script>`] : []),
  ].join('\n    ');
}

function swap(html, from, to) {
  if (html.split(from).length !== 2) throw new Error(`Expected exactly one ${from} in dist/index.html`);
  return html.replace(from, () => to);
}

await build({ logLevel: 'warn', build: { ssr: 'src/prerender.tsx', outDir, emptyOutDir: true, copyPublicDir: false } });
try {
  const { render } = await import(pathToFileURL(resolve(outDir, 'prerender.js')));
  const template = await readFile(resolve(dist, 'index.html'), 'utf8');
  const aboutFiles = (await readdir(resolve(dist, 'assets'))).filter(name => /^About-.*\.(css|js)$/.test(name));
  if (aboutFiles.length !== 2) throw new Error(`Expected one About script and stylesheet, found: ${aboutFiles}`);
  const aboutLinks = aboutFiles.map(name => name.endsWith('.css')
    ? `<link rel="stylesheet" crossorigin href="${base}assets/${name}">`
    : `<link rel="modulepreload" crossorigin href="${base}assets/${name}">`).join('\n    ');

  for (const page of pages) {
    const markup = await render(page.route);
    if (!markup.includes('<h1') || /role="(status|alert)"/.test(markup)) throw new Error(`${page.route} did not render its content`);
    let html = swap(template, '<title>Tally</title>', head(page));
    if (page.route === 'about') html = swap(html, '</head>', `  ${aboutLinks}\n  </head>`);
    html = swap(html, '<div id="root"></div>', `<div id="root"><div class="prerender">${markup}</div></div>`);
    await writeFile(resolve(dist, page.file), html);
  }
} finally {
  await rm(outDir, { recursive: true, force: true });
}
if (!indexable) {
  await rm(resolve(dist, 'sitemap.xml'), { force: true });
  await writeFile(resolve(dist, 'robots.txt'), 'User-agent: *\nAllow: /\nDisallow: /api/\n');
}
console.log(`Prerendered / and /about (${indexable ? 'indexable' : 'noindex'})`);
