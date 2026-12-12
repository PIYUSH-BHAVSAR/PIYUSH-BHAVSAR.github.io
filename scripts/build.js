const fs = require('node:fs');
const path = require('node:path');
const { root, loadConfig, configSource } = require('./config');
const { siteUrl, renderIndex, sitemap, robots } = require('./seo');

async function publishedContent(config, bundled) {
  if (!config.supabaseUrl || !config.supabasePublishableKey) return bundled;
  try {
    const response = await fetch(`${config.supabaseUrl.replace(/\/$/, '')}/rest/v1/portfolio_content?select=content&id=eq.1`, {
      headers: { apikey: config.supabasePublishableKey, Accept: 'application/json' },
      signal: AbortSignal.timeout(8000)
    });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const rows = await response.json();
    const remote = rows[0]?.content;
    if (!remote || !Object.keys(remote).length) return bundled;
    const merged = { ...bundled, ...remote, site: { ...bundled.site, ...(remote.site || {}) } };
    if (merged.site.portrait === 'assets/piyush-real-photo-black-hoodie.png') merged.site.portrait = 'assets/piyush-real-photo-black-hoodie.webp';
    merged.publications = Array.isArray(remote.publications) ? remote.publications : remote.publication?.title ? [remote.publication] : bundled.publications;
    merged.highlights = (merged.highlights || []).map(item => item.label === 'GDG AI/ML chapter' ? { ...item, label: 'GDG on Campus SITRC Chapter' } : item);
    return merged;
  } catch (error) {
    console.warn(`Could not load published content for the search snapshot (${error.message}); using bundled content.`);
    return bundled;
  }
}

async function build() {
  const config = loadConfig({ requireConfigured: process.env.REQUIRE_SUPABASE_CONFIG === '1' });
  const canonical = siteUrl(process.env.SITE_URL || undefined);
  const bundled = JSON.parse(fs.readFileSync(path.join(root, 'content.json'), 'utf8'));
  const content = await publishedContent(config, bundled);
  const out = path.join(root, 'site');
  fs.mkdirSync(path.join(out, 'assets'), { recursive: true });
  const files = ['admin.html', 'styles.css', 'admin.css', 'app.js', 'admin.js', 'content.json', 'favicon.svg', 'googleb9a839bb1710f504.html'];
  for (const file of files) fs.copyFileSync(path.join(root, file), path.join(out, file));
  const template = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
  fs.writeFileSync(path.join(out, 'index.html'), renderIndex(template, content, canonical, process.env.GOOGLE_SITE_VERIFICATION || ''));
  fs.writeFileSync(path.join(out, 'sitemap.xml'), sitemap(canonical));
  fs.writeFileSync(path.join(out, 'robots.txt'), robots(canonical));
  for (const file of ['piyush-real-photo-black-hoodie.webp', 'Piyush_Bhavsar_Resume.pdf']) {
    fs.copyFileSync(path.join(root, 'assets', file), path.join(out, 'assets', file));
  }
  fs.writeFileSync(path.join(out, 'config.js'), configSource(config));
  fs.writeFileSync(path.join(out, '.nojekyll'), '');
  console.log(`Static site built in ${out}${config.supabaseUrl ? ' with Supabase config' : ' with bundled content only'}.`);
}

build().catch(error => {
  console.error(error.message);
  process.exitCode = 1;
});
