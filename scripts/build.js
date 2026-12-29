#!/usr/bin/env node
/*
 * FlixByNick static site build. Zero dependencies — needs only Node 18+.
 *
 *   src/pages/*.html     one file per page (front matter + body)
 *   src/partials/*.html  shared pieces, included with {{> name}}
 *   src/css/*.css        concatenated in filename order -> dist/assets/site.css
 *   src/js/*.js          copied -> dist/assets/js/
 *   src/data/*.json      content data (portfolio)
 *   public/              copied as-is -> dist/
 *   site.config.json     business details, pixel id, form endpoint
 *
 * Template syntax (deliberately tiny):
 *   {{> partial}}          include src/partials/partial.html
 *   {{#if key}}…{{/if}}    keep block only if key is truthy (no nesting)
 *   {{key}}                HTML-escaped value     {{{key}}}  raw value
 */
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const ROOT = path.resolve(__dirname, '..');
const SRC = path.join(ROOT, 'src');
const DIST = path.join(ROOT, 'dist');
const read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8');

const config = JSON.parse(read('site.config.json'));
const portfolio = JSON.parse(read('src/data/portfolio.json'));

const esc = (s) => String(s)
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
  .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
const get = (ctx, key) => key.split('.').reduce((o, k) => (o == null ? undefined : o[k]), ctx);

function render(tpl, ctx, depth = 0) {
  if (depth > 10) throw new Error('Partial include depth exceeded (circular include?)');
  tpl = tpl.replace(/\{\{>\s*([\w-]+)\s*\}\}/g, (_, name) =>
    render(read(`src/partials/${name}.html`), ctx, depth + 1));
  tpl = tpl.replace(/\{\{#if\s+([\w.]+)\s*\}\}([\s\S]*?)\{\{\/if\}\}/g,
    (_, key, body) => (get(ctx, key) ? body : ''));
  tpl = tpl.replace(/\{\{\{\s*([\w.]+)\s*\}\}\}/g, (_, key) => String(get(ctx, key) ?? ''));
  tpl = tpl.replace(/\{\{\s*([\w.]+)\s*\}\}/g, (_, key) => esc(get(ctx, key) ?? ''));
  return tpl;
}

function parsePage(src) {
  const m = src.match(/^---\n([\s\S]*?)\n---\n?/);
  const meta = {};
  if (m) {
    for (const line of m[1].split('\n')) {
      const i = line.indexOf(':');
      if (i > 0) meta[line.slice(0, i).trim()] = line.slice(i + 1).trim();
    }
  }
  return { meta, body: m ? src.slice(m[0].length) : src };
}

/* ---------- portfolio rendering ---------- */
const PLAY_ICON = '<svg viewBox="0 0 24 24" aria-hidden="true" width="28" height="28"><path d="M8 5.5v13l11-6.5z" fill="currentColor"/></svg>';

function mediaHtml(item) {
  const ratio = item.aspect === 'vertical' ? 'ratio-vertical' : 'ratio-wide';
  const label = esc(item.title);
  if (item.placeholder || (!item.src && !item.embedUrl && !item.image && !item.url)) {
    return `<div class="media ${ratio} media--placeholder"><span class="media__play">${PLAY_ICON}</span><span class="media__note">Video coming soon</span></div>`;
  }
  if (item.type === 'instagram' && item.url) {
    const m = String(item.url).match(/^https:\/\/(?:www\.)?instagram\.com\/(?:[\w.]+\/)?(reels?|p|tv)\/([\w-]+)/);
    if (!m) throw new Error(`portfolio.json: "${item.title}" has an Instagram url that isn't a post/reel link: ${item.url}`);
    const kind = m[1] === 'reels' ? 'reel' : m[1];
    return `<div class="media ratio-instagram"><iframe src="https://www.instagram.com/${kind}/${m[2]}/embed/" title="${label} on Instagram" loading="lazy" scrolling="no" allowtransparency="true"></iframe></div>`;
  }
  if (item.type === 'embed' && item.embedUrl) {
    const poster = item.poster ? `<img src="${esc(item.poster)}" alt="" loading="lazy" decoding="async">` : '';
    return `<button type="button" class="media ${ratio} media--embed" data-embed="${esc(item.embedUrl)}" aria-label="Play video: ${label}">${poster}<span class="media__play">${PLAY_ICON}</span></button>`;
  }
  if (item.type === 'image' && item.image) {
    return `<div class="media ${ratio}"><img src="${esc(item.image)}" alt="${esc(item.alt || item.title)}" loading="lazy" decoding="async"></div>`;
  }
  const poster = item.poster ? ` poster="${esc(item.poster)}"` : '';
  return `<div class="media ${ratio}"><video controls playsinline preload="none"${poster} aria-label="${label}"><source src="${esc(item.src)}" type="video/mp4"></video></div>`;
}

// 18240 -> "18.2K" (rounded down, never up), 693 -> "693"
function fmtCount(n) {
  if (n < 1000) return String(n);
  const k = Math.floor(n / 100) / 10;
  return `${String(k).replace(/\.0$/, '')}K`;
}
const EYE_ICON = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13l10.5-6.5z" fill="currentColor"/></svg>';
const HEART_ICON = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20.5s-7.5-4.6-7.5-10.2A4.3 4.3 0 0 1 12 7.6a4.3 4.3 0 0 1 7.5 2.7c0 5.6-7.5 10.2-7.5 10.2z" fill="currentColor"/></svg>';
// Social-proof numbers on a card; only shown once a reel passes 1,000 views.
function statsHtml(item) {
  if (!item.views || item.views < 1000) return '';
  const likes = item.likes ? `<span>${HEART_ICON}${fmtCount(item.likes)} likes</span>` : '';
  return `<p class="work-card__stats"><span>${EYE_ICON}${fmtCount(item.views)} views</span>${likes}</p>`;
}

function cardHtml(item) {
  const client = item.client ? `<p class="work-card__client">${esc(item.client)}</p>` : '';
  const desc = item.description ? `<p class="work-card__desc">${esc(item.description)}</p>` : '';
  return `<article class="work-card" data-category="${esc(item.category)}">
  ${mediaHtml(item)}
  <div class="work-card__body">${statsHtml(item)}<p class="eyebrow">${esc(categoryLabel(item.category))}</p><h3 class="work-card__title">${esc(item.title)}</h3>${client}${desc}</div>
</article>`;
}

const CATEGORIES = { ads: 'Ads & promos', stories: 'Interviews & stories', reels: 'Short-form reels', brand: 'Brand video', events: 'Events' };
const categoryLabel = (c) => CATEGORIES[c] || c;

function filtersHtml(items) {
  const used = [...new Set(items.map((i) => i.category))];
  const btn = (val, text, pressed) =>
    `<button type="button" class="chip" data-filter="${esc(val)}" aria-pressed="${pressed}">${esc(text)}</button>`;
  return [btn('all', 'All work', true), ...used.map((c) => btn(c, categoryLabel(c), false))].join('\n');
}

/* ---------- local SEO: LocalBusiness structured data (home page) ---------- */
function localBusinessJsonLd() {
  const base = (config.siteUrl || '').replace(/\/$/, '');
  const data = {
    '@context': 'https://schema.org',
    '@type': 'ProfessionalService',
    name: config.businessName,
    legalName: config.legalName || undefined,
    description: config.tagline,
    url: base || undefined,
    logo: base ? `${base}/images/logo-square.webp` : undefined,
    image: base ? `${base}/images/og-image.jpg` : undefined,
    email: config.email || undefined,
    telephone: config.phoneHref || undefined,
    address: { '@type': 'PostalAddress', addressLocality: 'Eugene', addressRegion: 'OR', addressCountry: 'US' },
    areaServed: (config.areaServed || []).map((name) => ({ '@type': 'Place', name })),
    knowsAbout: config.services || undefined,
    founder: config.founder ? { '@type': 'Person', name: config.founder, alternateName: config.founderShortName || undefined } : undefined,
    sameAs: [config.instagramUrl, config.facebookUrl].filter(Boolean),
  };
  // '<' escaped so the JSON can never close the <script> tag
  return `<script type="application/ld+json">${JSON.stringify(data).replace(/</g, '\\u003c')}</script>`;
}

/* ---------- build ---------- */
function copyDir(from, to) {
  if (!fs.existsSync(from)) return;
  fs.mkdirSync(to, { recursive: true });
  for (const entry of fs.readdirSync(from, { withFileTypes: true })) {
    const a = path.join(from, entry.name), b = path.join(to, entry.name);
    entry.isDirectory() ? copyDir(a, b) : fs.copyFileSync(a, b);
  }
}

function minifyCss(css) {
  return css.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\s+/g, ' ')
    .replace(/\s*([{};,>])\s*/g, '$1').replace(/;}/g, '}').trim();
}

fs.rmSync(DIST, { recursive: true, force: true });
fs.mkdirSync(path.join(DIST, 'assets/js'), { recursive: true });
copyDir(path.join(ROOT, 'public'), DIST);

const cssFiles = fs.readdirSync(path.join(SRC, 'css')).filter((f) => f.endsWith('.css')).sort();
const css = minifyCss(cssFiles.map((f) => read(`src/css/${f}`)).join('\n'));
fs.writeFileSync(path.join(DIST, 'assets/site.css'), css);
const cssVersion = crypto.createHash('md5').update(css).digest('hex').slice(0, 8);

const jsVersions = {};
for (const f of fs.readdirSync(path.join(SRC, 'js')).filter((f) => f.endsWith('.js'))) {
  const js = read(`src/js/${f}`);
  fs.writeFileSync(path.join(DIST, 'assets/js', f), js);
  jsVersions[f.replace(/\.js$/, '')] = crypto.createHash('md5').update(js).digest('hex').slice(0, 8);
}

const warnings = [];
const heroVideoPath = path.join(ROOT, 'public/videos/hero.mp4');
const heroVideoVersion = fs.existsSync(heroVideoPath)
  ? crypto.createHash('md5').update(fs.readFileSync(heroVideoPath)).digest('hex').slice(0, 8) : '';
if (heroVideoVersion && !fs.existsSync(path.join(ROOT, 'public/images/hero-poster.webp'))) {
  warnings.push('public/videos/hero.mp4 has no public/images/hero-poster.webp (blank phone until the video loads)');
}
// Reels are ordered by Instagram views (most first); the 3 "featured" ones show on home + /start.
// views/likes come from the owner's Instagram numbers; update them in portfolio.json as they grow.
const byViews = (a, b) => (b.views || 0) - (a.views || 0);
portfolio.sort(byViews);
const featured = portfolio.filter((i) => i.featured).slice(0, 3);
const totalViews = portfolio.reduce((s, i) => s + (i.views || 0), 0);
const totalViewsLabel = totalViews >= 10000 ? `${Math.floor(totalViews / 10000) * 10}K+` : fmtCount(totalViews);
// Packages / pricing: src/data/packages.json → full cards (/packages) and a compact list (/start).
const packages = fs.existsSync(path.join(SRC, 'data/packages.json')) ? JSON.parse(read('src/data/packages.json')) : [];
function packageCard(p) {
  const cls = ['pkg', p.featured ? 'pkg--featured' : '', p.highlight ? 'pkg--highlight' : '', p.elite ? 'pkg--elite' : '', p.group === 'ads' ? 'pkg--side' : ''].filter(Boolean).join(' ');
  const btn = p.elite ? 'btn--gold' : p.highlight ? 'btn--pink' : p.featured ? 'btn--primary' : 'btn--ghost';
  return `<article class="${cls}" id="pkg-${esc(p.id)}"${p.group !== 'ads' ? ' data-tilt="4"' : ''}>
  ${p.badge ? `<span class="pkg__badge">${esc(p.badge)}</span>` : ''}${p.eyebrow ? `<p class="eyebrow">${esc(p.eyebrow)}</p>` : ''}
  <h3 class="pkg__name">${esc(p.name)}</h3>
  <p class="pkg__price">${p.from ? '<span class="pkg__from">from</span> ' : ''}<strong>${esc(p.price)}</strong><span class="pkg__unit">${esc(p.unit)}</span></p>
  ${p.setup ? `<p class="pkg__setup">${esc(p.setup)}</p>` : ''}
  <p class="pkg__tagline">${esc(p.tagline)}</p>
  <ul class="pkg__list">${p.includes.map((i) => `<li>${esc(i)}</li>`).join('')}</ul>
  ${p.note ? `<p class="pkg__note">${esc(p.note)}</p>` : ''}
  <a class="btn ${btn} pkg__cta" href="/contact?package=${encodeURIComponent(p.name)}" data-package="${esc(p.name)}">${p.id === 'starter-shoot' ? 'Book a One-Time Shoot' : `Talk about ${esc(p.name)}`}</a>
</article>`;
}
// /packages: three groups — content plans, ads plans, and Full service (both).
const pkgGroup = (g) => packages.filter((p) => p.group === g).map(packageCard).join('\n');
const packagesContent = pkgGroup('content');
const packagesAds = pkgGroup('ads');
const packagesFull = pkgGroup('full');
// /start: tap-to-expand plan tiles in two labeled rows of three: content plans, then ads plans + Full service.
// Each row is a label, the tile heads, then the open panel (see .plans in 10-landing.css).
const planTile = (p) => `<li class="plan${p.featured ? ' plan--featured' : ''}${p.highlight ? ' plan--highlight' : ''}${p.elite ? ' plan--elite' : ''}${p.group === 'ads' ? ' plan--side' : ''}${p.group !== 'content' ? ' plan--row2' : ''}">
  <button class="plan__head" type="button" aria-expanded="false" aria-controls="plan-${esc(p.id)}">
    ${p.badge ? `<span class="plan__badge">${esc(p.badge)}</span>` : ''}
    <span class="plan__name">${esc(p.name)}</span>
    <span class="plan__price">${p.from ? '<small class="plan__from">from</small> ' : ''}${esc(p.price)}<small>${esc(p.unit)}</small></span>
    ${p.setup ? `<span class="plan__setup">${esc(p.setup)}</span>` : ''}
    <span class="plan__toggle" aria-hidden="true"></span>
  </button>
  <div class="plan__panel" id="plan-${esc(p.id)}" role="region" aria-label="${esc(p.name)} details">
    <div class="plan__inner">
      <p class="plan__tagline">${esc(p.tagline)}</p>
      <ul class="plan__list">${p.includes.map((i) => `<li>${esc(i)}</li>`).join('')}</ul>
      ${p.note ? `<p class="plan__note">${esc(p.note)}</p>` : ''}
      <a class="btn ${p.elite ? 'btn--gold' : p.highlight ? 'btn--pink' : 'btn--primary'} btn--sm plan__cta" href="#form" data-package="${esc(p.name)}" tabindex="-1">Choose ${esc(p.name)}</a>
    </div>
  </div>
</li>`;
const packagesCompact = [
  '<li class="plans__label">Social media content</li>',
  ...packages.filter((p) => p.group === 'content').map(planTile),
  '<li class="plans__label plans__label--row2">Meta Ads, or both</li>',
  ...packages.filter((p) => p.group !== 'content').map(planTile),
].join('\n');

// Testimonials: src/data/testimonials.json (real client messages, quoted word for word; "…" marks a trim).
const testimonials = fs.existsSync(path.join(SRC, 'data/testimonials.json')) ? JSON.parse(read('src/data/testimonials.json')) : [];
const initials = (n) => n.split(/\s+/).map((w) => w[0]).join('').slice(0, 2).toUpperCase();
const testimonialsHtml = testimonials.map((q) => `<figure class="quote-card">
  <span class="quote-card__mark" aria-hidden="true">&ldquo;</span>
  <blockquote><p class="quote-card__headline">${esc(q.headline)}</p><p class="quote-card__body">${esc(q.quote)}</p></blockquote>
  <figcaption>${q.logo ? `<img src="/${esc(q.logo)}" width="64" height="38" alt="" loading="lazy" decoding="async">` : `<span class="quote-card__avatar" aria-hidden="true">${esc(initials(q.name))}</span>`}
    <span><strong>${esc(q.name)}</strong>${q.business ? `<span>${esc(q.business)}</span>` : ''}</span></figcaption>
</figure>`).join('\n');

// Client logo marquee ("trusted by" strip): src/data/clients.json, logos are 440x264 WebP tiles.
// The list is rendered three times so the CSS scroll can loop seamlessly; the copy is hidden from screen readers.
const clients = fs.existsSync(path.join(SRC, 'data/clients.json')) ? JSON.parse(read('src/data/clients.json')) : [];
const clientItems = (hidden) => clients.map((c) => `<li${hidden ? ' aria-hidden="true"' : ''}><img src="/${esc(c.logo)}" width="220" height="132" alt="${hidden ? '' : esc(c.name)}"${hidden ? ' loading="lazy"' : ''} decoding="async"></li>`).join('');
const clientStripHtml = clients.length ? clientItems(false) + clientItems(true) + clientItems(true) : '';
// "Text me" link: opens the visitor's messages app with a starter note (sms: works on iOS + Android)
const smsHref = config.phoneHref
  ? `sms:${config.phoneHref}?&body=${encodeURIComponent("Hi Nick! I'm interested in video for my business.")}` : '';
const pages = fs.readdirSync(path.join(SRC, 'pages')).filter((f) => f.endsWith('.html'));
const sitemap = [];

for (const file of pages) {
  const { meta, body } = parsePage(read(`src/pages/${file}`));
  const slug = file.replace(/\.html$/, '');
  const scripts = ['site', 'motion', ...(meta.scripts ? meta.scripts.split(',').map((s) => s.trim()).filter(Boolean) : [])];
  for (const s of scripts) if (!jsVersions[s]) throw new Error(`${file}: script "${s}" not found in src/js/`);
  const ctx = {
    ...config,
    year: new Date().getFullYear(),
    page: { ...meta, slug, file, canonical: config.siteUrl ? `${config.siteUrl.replace(/\/$/, '')}/${slug === 'index' ? '' : slug}` : '' },
    nav: { [slug.replace(/-/g, '_')]: ' aria-current="page"' },
    // landing: true in front matter = ad landing page (logo + one CTA, no menu)
    landing: meta.landing === 'true',
    fullNav: meta.landing !== 'true',
    showGoogleReviews: meta.landing !== 'true' && !!config.googleReviewsUrl,
    cssHref: `/assets/site.css?v=${cssVersion}`,
    scriptTags: scripts.map((s) => `<script src="/assets/js/${s}.js?v=${jsVersions[s]}" defer></script>`).join('\n'),
    portfolioGrid: portfolio.map(cardHtml).join('\n'),
    portfolioFilters: filtersHtml(portfolio),
    featuredGrid: featured.map(cardHtml).join('\n'),
    totalViews: totalViewsLabel,
    clientStrip: clientStripHtml,
    testimonials: testimonialsHtml,
    packagesContent,
    packagesAds,
    packagesFull,
    packagesCompact,
    smsHref,
    // Hero reel: present when public/videos/hero.mp4 exists; value = content hash for cache-busting
    heroVideo: heroVideoVersion,
    noHeroVideo: !heroVideoVersion,
    formAction: config.formEndpoint || '/contact',
    jsonLd: slug === 'index' ? localBusinessJsonLd() : '',
    ogImage: config.siteUrl ? `${config.siteUrl.replace(/\/$/, '')}/images/og-image.jpg` : '/images/og-image.jpg',
  };
  const html = render(read('src/partials/layout.html'), { ...ctx, content: render(body, ctx) });
  fs.writeFileSync(path.join(DIST, file), html);
  if (meta.noindex !== 'true' && config.siteUrl) sitemap.push(ctx.page.canonical);
  const leftover = html.match(/\{\{[^}]*\}\}/);
  if (leftover) warnings.push(`${file}: unrendered template tag ${leftover[0]}`);
}

if (config.siteUrl) {
  fs.writeFileSync(path.join(DIST, 'sitemap.xml'),
    `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${sitemap.map((u) => `  <url><loc>${esc(u)}</loc></url>`).join('\n')}\n</urlset>\n`);
}
fs.writeFileSync(path.join(DIST, 'robots.txt'),
  `User-agent: *\nAllow: /\n${config.siteUrl ? `Sitemap: ${config.siteUrl.replace(/\/$/, '')}/sitemap.xml\n` : ''}`);

for (const [key, why] of [['siteUrl', 'canonical URLs + sitemap'], ['email', 'contact details'], ['formEndpoint', 'contact form shows phone/email instead of submitting'], ['metaPixelId', 'no Meta Pixel / Lead tracking']]) {
  if (!config[key]) warnings.push(`site.config.json "${key}" is empty — ${why}`);
}
console.log(`Built ${pages.length} pages -> dist/ (css ${(css.length / 1024).toFixed(1)} KB)`);
warnings.forEach((w) => console.warn('  ! ' + w));
