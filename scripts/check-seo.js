const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { root } = require('./config');
const { renderIndex, siteUrl } = require('./seo');

const out = path.join(root, 'site');
const html = fs.readFileSync(path.join(out, 'index.html'), 'utf8');
const admin = fs.readFileSync(path.join(out, 'admin.html'), 'utf8');
const sitemap = fs.readFileSync(path.join(out, 'sitemap.xml'), 'utf8');
const robots = fs.readFileSync(path.join(out, 'robots.txt'), 'utf8');
const verification = fs.readFileSync(path.join(out, 'googleb9a839bb1710f504.html'), 'utf8').trim();
const canonical = html.match(/<link rel="canonical" href="([^"]+)">/)?.[1];
assert(canonical?.startsWith('https://'), 'Missing HTTPS canonical URL');
assert(html.includes('<meta name="description"'), 'Missing search description');
assert(html.includes('<meta property="og:image"'), 'Missing social preview image');
assert(/<h1 id="hero-title">[^<]+<\/h1>/.test(html), 'Hero heading missing from initial HTML');
for (const id of ['projects', 'publications', 'experience-list', 'about-text']) assert(html.includes(`id="${id}"`), `${id} section missing from initial HTML`);
const jsonLd = html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)?.[1];
assert(jsonLd, 'Missing profile structured data');
const profile = JSON.parse(jsonLd);
assert.equal(profile['@type'], 'ProfilePage');
assert.equal(profile.mainEntity['@type'], 'Person');
assert(profile.mainEntity.name, 'Person name missing from structured data');
assert.equal(profile.url, canonical);
assert(sitemap.includes(`<loc>${canonical}</loc>`), 'Sitemap canonical mismatch');
assert(robots.includes(`Sitemap: ${canonical}sitemap.xml`), 'Robots sitemap mismatch');
assert(admin.includes('name="robots" content="noindex,nofollow"'), 'Editor must remain noindex');
assert(!fs.existsSync(path.join(out, '.env')), '.env must not be deployed');
assert.equal(verification, 'google-site-verification: googleb9a839bb1710f504.html');
const hostile = renderIndex(fs.readFileSync(path.join(root, 'index.html'), 'utf8'), {
  site: { name: '<img src=x onerror=alert(1)>', role: 'Engineer', headline: '<script>alert(1)</script>', github: 'javascript:alert(1)' },
  projects: [{ title: '<svg/onload=alert(1)>', published: true }]
}, siteUrl());
assert(!hostile.includes('<script>alert(1)</script>'), 'Editor text was not escaped');
assert(!hostile.includes('<svg/onload=alert(1)>'), 'Project title was not escaped');
assert(!hostile.includes('href="javascript:'), 'Unsafe editor URL was emitted');
console.log('SEO build checks passed.');
