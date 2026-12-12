const DEFAULT_SITE_URL = 'https://piyush-bhavsar.github.io/';

function siteUrl(value = DEFAULT_SITE_URL) {
  const url = new URL(value);
  if (url.protocol !== 'https:') throw new Error('SITE_URL must be an HTTPS URL.');
  url.hash = '';
  url.search = '';
  if (!url.pathname.endsWith('/')) url.pathname += '/';
  return url.href;
}

function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, character => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[character]);
}

function safeHref(value, allowContact = false) {
  if (typeof value !== 'string' || !value.trim()) return '';
  if (/^assets\/[a-zA-Z0-9._/-]+$/.test(value)) return value;
  try {
    const url = new URL(value);
    if (url.protocol === 'https:' || (allowContact && ['mailto:', 'tel:'].includes(url.protocol))) return url.href;
  } catch { /* Ignore invalid editor links. */ }
  return '';
}

function absoluteUrl(value, base) {
  const href = safeHref(value);
  return href ? new URL(href, base).href : '';
}

function replaceTagText(html, id, value) {
  const pattern = new RegExp(`(<([a-z0-9]+) id="${id}"[^>]*>)[\\s\\S]*?(<\\/\\2>)`, 'i');
  return html.replace(pattern, (_, open, _tag, close) => `${open}${escapeHtml(value)}${close}`);
}

function replaceContainer(html, id, markup) {
  const pattern = new RegExp(`(<div id="${id}"[^>]*>)[\\s\\S]*?(<\\/div>)`, 'i');
  return html.replace(pattern, (_, open, close) => `${open}${markup}${close}`);
}

function replaceLink(html, id, value, text) {
  const href = safeHref(value, true);
  const pattern = new RegExp(`<a id="${id}"[^>]*>[\\s\\S]*?<\\/a>`, 'i');
  return html.replace(pattern, match => {
    const updated = match.replace(/href="[^"]*"/, `href="${escapeHtml(href || '#')}"`);
    return (href ? updated : updated.replace('<a ', '<a hidden ')).replace(/>[^<]*(?:<span[^>]*>[\s\S]*?<\/span>)?<\/a>$/, `>${escapeHtml(text)}<\/a>`);
  });
}

function projectMarkup(project, index) {
  const links = [project.github, project.demo].map(url => safeHref(url)).filter(Boolean);
  const art = safeHref(project.image) ? `<div class="project-art"><img src="${escapeHtml(safeHref(project.image))}" alt="${escapeHtml(project.title)} project visual" loading="lazy"></div>` : '<div class="project-art art-document" aria-hidden="true"><div class="fake-page"><div class="fake-mark"></div><div class="fake-line wide"></div><div class="fake-line"></div><div class="fake-line short"></div><div class="fake-table"></div></div></div>';
  return `<article class="project-row"><span class="project-index">${String(index + 1).padStart(2, '0')}</span><div class="project-info"><p class="project-category">${escapeHtml(project.category)}</p><h3>${escapeHtml(project.title)}</h3><p>${escapeHtml(project.summary)}</p></div>${art}<div class="project-meta"><div class="stack-list">${(project.stack || []).slice(0, 5).map(tool => `<span>${escapeHtml(tool)}</span>`).join('')}</div>${links.length ? `<a class="project-open" href="${escapeHtml(links[0])}" target="_blank" rel="noopener">View project ↗</a>` : ''}</div></article>`;
}

function publicationMarkup(publication, index) {
  const href = safeHref(publication.url);
  return `<article class="research-content"><p class="research-index">PUBLICATION / ${String(index + 1).padStart(2, '0')}</p><h3>${escapeHtml(publication.title)}</h3><p>${escapeHtml(publication.description)}</p><div class="research-bottom"><span>${escapeHtml(publication.venue)}</span>${href ? `<a class="text-link" href="${escapeHtml(href)}" target="_blank" rel="noopener">Read publication ↗</a>` : ''}</div></article>`;
}

function experienceMarkup(item) {
  return `<div class="experience-row"><span class="exp-period">${escapeHtml(item.period)}</span><div><span class="exp-title">${escapeHtml(item.role)}</span><span class="exp-org">${escapeHtml(item.organization)}</span></div><p class="exp-desc">${escapeHtml(item.description)}</p></div>`;
}

function renderIndex(template, content, canonical, googleVerification = '') {
  const site = content.site || {};
  const title = `${site.name || 'Piyush Bhavsar'} | ${site.role || 'AI/ML Engineer'} · Computer Vision & Applied AI`;
  const description = `${site.name || 'Piyush Bhavsar'} is an AI/ML engineer in ${site.location || 'India'} building computer vision, applied machine learning, and useful AI systems. Explore projects, research, and experience.`;
  const portrait = absoluteUrl(site.portrait, canonical);
  const sameAs = [site.github, site.linkedin, site.leetcode, site.orcid].map(safeHref).filter(Boolean);
  const schema = {
    '@context': 'https://schema.org',
    '@type': 'ProfilePage',
    '@id': `${canonical}#profile`,
    url: canonical,
    name: `${site.name || 'Piyush Bhavsar'} — Portfolio`,
    mainEntity: {
      '@type': 'Person',
      '@id': `${canonical}#person`,
      name: site.name || 'Piyush Bhavsar',
      jobTitle: site.role || 'AI/ML Engineer',
      description: site.about || site.intro || '',
      url: canonical,
      image: portrait || undefined,
      sameAs
    }
  };
  const metadata = `<link rel="canonical" href="${escapeHtml(canonical)}">
  <link rel="icon" type="image/svg+xml" href="favicon.svg">
  <meta name="robots" content="index,follow,max-image-preview:large">
  ${googleVerification ? `<meta name="google-site-verification" content="${escapeHtml(googleVerification)}">` : ''}
  <meta property="og:type" content="profile">
  <meta property="og:title" content="${escapeHtml(title)}">
  <meta property="og:description" content="${escapeHtml(description)}">
  <meta property="og:url" content="${escapeHtml(canonical)}">
  <meta property="og:site_name" content="${escapeHtml(site.name || 'Piyush Bhavsar')}">
  ${portrait ? `<meta property="og:image" content="${escapeHtml(portrait)}">` : ''}
  <meta name="twitter:card" content="summary">
  <meta name="twitter:title" content="${escapeHtml(title)}">
  <meta name="twitter:description" content="${escapeHtml(description)}">
  ${portrait ? `<meta name="twitter:image" content="${escapeHtml(portrait)}">` : ''}
  <script type="application/ld+json">${JSON.stringify(schema).replace(/</g, '\\u003c')}</script>`;
  let html = template.replace(/<title>[^<]*<\/title>/, `<title>${escapeHtml(title)}</title>`)
    .replace(/<meta name="description" content="[^"]*">/, `<meta name="description" content="${escapeHtml(description)}">\n  ${metadata}`);
  html = replaceTagText(html, 'hero-title', site.headline);
  html = replaceTagText(html, 'hero-intro', site.intro);
  html = replaceTagText(html, 'hero-role', `${site.role || 'AI/ML Engineer'} — ${site.location || ''}`);
  html = replaceTagText(html, 'availability', site.availability);
  html = replaceTagText(html, 'about-text', site.about);
  html = replaceTagText(html, 'footer-location', site.location);
  html = replaceTagText(html, 'year', new Date().getFullYear());
  html = replaceContainer(html, 'highlights', (content.highlights || []).slice(0, 4).map(item => `<div class="proof-item"><span class="proof-label">${escapeHtml(item.label)}</span><span class="proof-value">${escapeHtml(item.value)}</span></div>`).join(''));
  html = html.replace('<div id="highlights" class="proof-strip"', `<div id="highlights" class="proof-strip" style="--proof-count:${Math.max(1, Math.min(4, (content.highlights || []).length))}"`);
  html = replaceContainer(html, 'projects', (content.projects || []).filter(project => project.published !== false).map(projectMarkup).join(''));
  html = replaceContainer(html, 'publications', (content.publications || []).map(publicationMarkup).join(''));
  html = replaceContainer(html, 'experience-list', (content.experience || []).map(experienceMarkup).join(''));
  html = replaceLink(html, 'resume-link', site.resume, 'Download résumé ↓');
  html = replaceLink(html, 'github-link', site.github, 'GitHub ↗');
  html = replaceLink(html, 'linkedin-link', site.linkedin, 'LinkedIn ↗');
  html = replaceLink(html, 'email-link', `mailto:${site.email || ''}`, 'Email me ↗');
  const phone = String(site.phone || '').replace(/\D/g, '');
  html = replaceLink(html, 'phone-link', phone.length >= 10 ? `tel:+${phone.length === 10 ? '91' : ''}${phone}` : '', `Call ${site.phone || ''} ↗`);
  for (const [id, url, label] of [['contact-github', site.github, 'GitHub ↗'], ['contact-linkedin', site.linkedin, 'LinkedIn ↗'], ['contact-leetcode', site.leetcode, 'LeetCode ↗'], ['contact-orcid', site.orcid, 'ORCID ↗']]) html = replaceLink(html, id, url, label);
  if (portrait) html = html.replace(/(<img id="portrait" src=")[^"]*("[^>]*>)/, `$1${escapeHtml(safeHref(site.portrait))}$2`);
  if (!(content.publications || []).length) html = html.replace('<section id="research" ', '<section id="research" hidden ');
  return html;
}

function sitemap(canonical) {
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n  <url><loc>${escapeHtml(canonical)}</loc></url>\n</urlset>\n`;
}

function robots(canonical) {
  return `User-agent: OAI-SearchBot\nAllow: /\n\nUser-agent: *\nAllow: /\n\nSitemap: ${canonical}sitemap.xml\n`;
}

module.exports = { siteUrl, renderIndex, sitemap, robots };
