const $ = (selector) => document.querySelector(selector);
const config = window.PORTFOLIO_CONFIG || {};

function safeUrl(value, fallback = '#') {
  if (typeof value !== 'string' || !value.trim()) return fallback;
  if (typeof value === 'string' && /^(?:\.\/)?assets\/[a-zA-Z0-9._/-]+$/.test(value)) return value;
  try {
    const url = new URL(value, location.href);
    return ['https:', 'http:', 'mailto:', 'tel:'].includes(url.protocol) ? url.href : fallback;
  } catch { return fallback; }
}

function setText(selector, value) {
  const node = $(selector);
  if (node) node.textContent = value || '';
}

function link(selector, href) {
  const node = $(selector);
  if (!node) return;
  const url = safeUrl(href);
  node.href = url;
  node.hidden = url === '#';
}

function updateMetadata(site) {
  const title = `${site.name || 'Piyush Bhavsar'} | ${site.role || 'AI/ML Engineer'} · Computer Vision & Applied AI`;
  const description = `${site.name || 'Piyush Bhavsar'} is an AI/ML engineer in ${site.location || 'India'} building computer vision, applied machine learning, and useful AI systems. Explore projects, research, and experience.`;
  document.title = title;
  for (const [selector, value] of [
    ['meta[name="description"]', description], ['meta[property="og:title"]', title],
    ['meta[property="og:description"]', description], ['meta[name="twitter:title"]', title],
    ['meta[name="twitter:description"]', description]
  ]) { const meta = $(selector); if (meta) meta.content = value; }
  const portrait = safeUrl(site.portrait);
  if (portrait !== '#') {
    for (const selector of ['meta[property="og:image"]', 'meta[name="twitter:image"]']) {
      const meta = $(selector); if (meta) meta.content = new URL(portrait, location.href).href;
    }
  }
  const schema = $('script[type="application/ld+json"]');
  if (schema) {
    try {
      const data = JSON.parse(schema.textContent);
      data.mainEntity.name = site.name || 'Piyush Bhavsar';
      data.mainEntity.jobTitle = site.role || 'AI/ML Engineer';
      data.mainEntity.description = site.about || site.intro || '';
      data.mainEntity.sameAs = [site.github, site.linkedin, site.leetcode, site.orcid].map(value => safeUrl(value)).filter(value => value !== '#');
      if (portrait !== '#') data.mainEntity.image = new URL(portrait, location.href).href;
      schema.textContent = JSON.stringify(data);
    } catch (error) { console.warn('Could not update profile metadata:', error); }
  }
}

function element(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text != null) node.textContent = text;
  return node;
}

function projectArt(project) {
  const art = element('div', 'project-art');
  if (project.image) {
    const img = element('img');
    img.src = safeUrl(project.image);
    img.alt = `${project.title} project visual`;
    img.loading = 'lazy';
    art.append(img);
    return art;
  }
  const type = project.id?.includes('skin') ? 'skin' : project.id?.includes('rank') ? 'rank' : project.id?.includes('traffic') ? 'traffic' : 'document';
  art.classList.add(`art-${type}`);
  if (type === 'document') {
    art.innerHTML = '<div class="fake-page" aria-hidden="true"><div class="fake-mark"></div><div class="fake-line wide"></div><div class="fake-line"></div><div class="fake-line short"></div><div class="fake-table"><span></span><span></span><span></span><span></span><span></span><span></span><span></span><span></span><span></span></div></div>';
  } else if (type === 'skin') {
    art.append(element('span', '', 'Research / explainability'));
  } else if (type === 'rank') {
    ['Semantic match', 'Experience signals', 'Anomaly checks'].forEach((label) => art.append(element('div', 'rank-line', label)));
  } else {
    for (let i = 0; i < 4; i++) { const lane = element('div', 'traffic-lane'); if (i === 1) lane.append(element('span', 'traffic-light')); art.append(lane); }
  }
  return art;
}

function openProject(project) {
  const body = $('#dialog-body');
  body.replaceChildren();
  body.append(element('p', 'dialog-category', project.category));
  const title = element('h2', '', project.title);
  title.id = 'dialog-title';
  body.append(title);
  [['The problem', project.summary], ['My contribution', project.contribution], ['Outcome', project.outcome]].forEach(([heading, value]) => {
    if (!value) return;
    const section = element('div', 'dialog-section');
    section.append(element('h3', '', heading), element('p', '', value));
    body.append(section);
  });
  const links = element('div', 'dialog-links');
  for (const [label, url] of [['View code ↗', project.github], ['Open demo / paper ↗', project.demo]]) {
    if (!url) continue;
    const anchor = element('a', '', label);
    anchor.href = safeUrl(url);
    anchor.target = '_blank';
    anchor.rel = 'noopener';
    links.append(anchor);
  }
  body.append(links);
  $('#project-dialog').showModal();
}

function render(data) {
  const site = data.site || {};
  updateMetadata(site);
  setText('#hero-title', site.headline);
  setText('#hero-intro', site.intro);
  setText('#availability', site.availability);
  $('#availability').prepend(element('span', 'status-dot'));
  setText('#hero-role', `${site.role || 'AI/ML Engineer'}  —  ${site.location || ''}`);
  setText('#about-text', site.about);
  setText('#footer-location', site.location);
  setText('#year', new Date().getFullYear());
  if (site.portrait) $('#portrait').src = safeUrl(site.portrait);
  link('#resume-link', site.resume);
  link('#github-link', site.github);
  link('#linkedin-link', site.linkedin);
  link('#email-link', `mailto:${site.email || ''}`);
  link('#contact-github', site.github);
  link('#contact-linkedin', site.linkedin);
  link('#contact-leetcode', site.leetcode);
  link('#contact-orcid', site.orcid);
  const phone = String(site.phone || '').replace(/\D/g, '');
  const phoneLink = $('#phone-link');
  if (phone.length >= 10) {
    phoneLink.href = `tel:+${phone.length === 10 ? '91' : ''}${phone}`;
    phoneLink.textContent = `Call ${site.phone} ↗`;
    phoneLink.hidden = false;
  } else phoneLink.hidden = true;

  const highlights = $('#highlights');
  highlights.replaceChildren();
  (data.highlights || []).slice(0, 4).forEach((item) => {
    const wrap = element('div', 'proof-item');
    wrap.append(element('span', 'proof-label', item.label), element('span', 'proof-value', item.value));
    highlights.append(wrap);
  });
  highlights.style.setProperty('--proof-count', String(Math.max(1, Math.min(4, (data.highlights || []).length))));

  const projects = $('#projects');
  projects.replaceChildren();
  (data.projects || []).filter((p) => p.published !== false).forEach((project, index) => {
    const row = element('article', 'project-row');
    row.append(element('span', 'project-index', String(index + 1).padStart(2, '0')));
    const info = element('div', 'project-info');
    info.append(element('p', 'project-category', project.category), element('h3', '', project.title), element('p', '', project.summary));
    row.append(info, projectArt(project));
    const meta = element('div', 'project-meta');
    const stack = element('div', 'stack-list');
    (project.stack || []).slice(0, 5).forEach((tool) => stack.append(element('span', '', tool)));
    const button = element('button', 'project-open', 'View case study ↗');
    button.type = 'button';
    button.addEventListener('click', () => openProject(project));
    meta.append(stack, button);
    row.append(meta);
    projects.append(row);
  });

  const publications = $('#publications');
  publications.replaceChildren();
  (data.publications || []).forEach((publication, index) => {
    const article = element('article', 'research-content');
    article.append(element('p', 'research-index', `PUBLICATION / ${String(index + 1).padStart(2, '0')}`));
    article.append(element('h3', '', publication.title));
    if (publication.description) article.append(element('p', '', publication.description));
    const bottom = element('div', 'research-bottom');
    bottom.append(element('span', '', publication.venue));
    const url = safeUrl(publication.url);
    if (url !== '#') {
      const read = element('a', 'text-link', 'Read publication ↗');
      read.href = url; read.target = '_blank'; read.rel = 'noopener';
      bottom.append(read);
    }
    article.append(bottom);
    publications.append(article);
  });
  $('#research').hidden = publications.children.length === 0;

  const experience = $('#experience-list');
  experience.replaceChildren();
  (data.experience || []).forEach((item) => {
    const row = element('div', 'experience-row');
    const title = element('div');
    title.append(element('span', 'exp-title', item.role), element('span', 'exp-org', item.organization));
    row.append(element('span', 'exp-period', item.period), title, element('p', 'exp-desc', item.description));
    experience.append(row);
  });
}

async function loadContent() {
  let fallback;
  try { const response = await fetch('content.json'); fallback = await response.json(); } catch { fallback = {}; }
  if (config.supabaseUrl && config.supabasePublishableKey && window.supabase) {
    try {
      const client = window.supabase.createClient(config.supabaseUrl, config.supabasePublishableKey);
      const { data, error } = await client.from('portfolio_content').select('content').eq('id', 1).single();
      if (!error && data?.content && Object.keys(data.content).length) {
        const content = { ...fallback, ...data.content, site: { ...(fallback.site || {}), ...(data.content.site || {}) } };
        if (content.site.portrait === 'assets/piyush-real-photo-black-hoodie.png') content.site.portrait = 'assets/piyush-real-photo-black-hoodie.webp';
        content.publications = Array.isArray(data.content.publications) ? data.content.publications : data.content.publication?.title ? [data.content.publication] : fallback.publications || [];
        content.highlights = (content.highlights || []).map(item => item.label === 'GDG AI/ML chapter' ? { ...item, label: 'GDG on Campus SITRC Chapter' } : item);
        return content;
      }
    } catch (error) { console.warn('Using bundled portfolio content:', error); }
  }
  return fallback;
}

$('.menu-toggle').addEventListener('click', () => {
  const menu = $('#primary-nav');
  const open = menu.classList.toggle('open');
  $('.menu-toggle').setAttribute('aria-expanded', String(open));
  $('.menu-toggle').setAttribute('aria-label', open ? 'Close navigation' : 'Open navigation');
});
document.querySelectorAll('.primary-nav a').forEach((anchor) => anchor.addEventListener('click', () => { $('#primary-nav').classList.remove('open'); $('.menu-toggle').setAttribute('aria-expanded', 'false'); }));
$('#dialog-close').addEventListener('click', () => $('#project-dialog').close());
$('#project-dialog').addEventListener('click', (event) => { if (event.target === $('#project-dialog')) $('#project-dialog').close(); });
loadContent().then(render).catch(console.error);
