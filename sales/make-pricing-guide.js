#!/usr/bin/env node
// Builds the branded pricing guide PDF for prospects from the same data the website uses.
//   node sales/make-pricing-guide.js   ->  sales/FlixByNick-Pricing-Guide.pdf (+ pricing-guide.html)
// Needs Playwright with Chromium (not a site dependency: install it wherever you run this).
'use strict';
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const read = (p) => JSON.parse(fs.readFileSync(path.join(ROOT, p), 'utf8'));
const config = read('site.config.json');
const pkgs = read('src/data/packages.json');
const quotes = read('src/data/testimonials.json');
const byId = Object.fromEntries(pkgs.map((p) => [p.id, p]));
const asset = (p) => 'file://' + path.join(ROOT, 'public', p);
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const money = (n) => '$' + n.toLocaleString('en-US');
const num = (p) => Number(p.price.replace(/[^0-9]/g, ''));
const pair = (a, b) => money(Math.round((num(byId[a]) + num(byId[b])) * 0.9));

const site = config.siteUrl.replace(/^https?:\/\//, '');
const today = new Date();
const updated = today.toLocaleString('en-US', { month: 'long', year: 'numeric' });

const card = (p, extra = '') => {
  const cls = ['card', p.featured && 'card--dark', p.highlight && 'card--pink', p.elite && 'card--gold', extra].filter(Boolean).join(' ');
  return `<article class="${cls}">
    ${p.badge ? `<span class="badge">${esc(p.badge)}</span>` : ''}
    ${p.eyebrow ? `<p class="card__eyebrow">${esc(p.eyebrow)}</p>` : ''}
    <h3 class="card__name">${esc(p.name)}</h3>
    <p class="card__price">${p.from ? '<span class="card__unit">from</span>' : ''}<strong>${esc(p.price)}</strong><span class="card__unit">${esc(p.unit)}</span></p>
    ${p.setup ? `<p class="card__setup">${esc(p.setup)}</p>` : ''}
    <p class="card__tagline">${esc(p.tagline)}</p>
    <ul class="card__list">${p.includes.map((i) => `<li>${esc(i)}</li>`).join('')}</ul>
    ${p.note ? `<p class="card__note">${esc(p.note)}</p>` : ''}
  </article>`;
};

const footer = (n) => `<footer class="foot"><span>FlixByNick LLC · ${esc(config.serviceArea)}</span><span>${esc(site)} · ${esc(config.phone)}</span><span>${n} / 3</span></footer>`;

const logos = ['oakmont-kids', 'crossfit-the-way', 'bushnell', 'joyful-living', 'locals-donuts', 'renegade-barber', 'scandia-run', 'soft-wash-pros', 'life-bible-church']
  .map((l) => `<img src="${asset('images/clients/' + l + '.webp')}" alt="">`).join('');

const pickQuotes = quotes.slice(0, 3);

const html = `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><title>FlixByNick Packages and Pricing</title>
<style>
@font-face{font-family:"Lexend";src:url("${asset('fonts/lexend-latin.woff2')}") format("woff2");font-weight:400 700}
@font-face{font-family:"Inter";src:url("${asset('fonts/inter-latin.woff2')}") format("woff2");font-weight:400 600}
@page{size:8.5in 11in;margin:0}
:root{--charcoal:#383A3C;--charcoal-2:#2E3032;--cyan:#22BCD6;--pink:#ED6DA0;--ink:#1F2022;--slate:#5A5D61;--mist:#F3F4F5;--line:#E3E5E8;
  --cyan-deep:#127C8F;--pink-deep:#B83C72;--on-dark:#C9CCD0;--gold:#D9B45A;--gold-light:#F3DC9A;--gold-deep:#A87C2A;--gold-muted:#C9C1AE}
*{box-sizing:border-box;margin:0;padding:0}
html{-webkit-print-color-adjust:exact;print-color-adjust:exact}
body{font:400 9.6pt/1.45 Inter,sans-serif;color:var(--ink);background:#fff}
h1,h2,h3,.badge,.eyebrow{font-family:Lexend,sans-serif}
a{color:inherit;text-decoration:none}
.page{position:relative;width:8.5in;height:11in;overflow:hidden;page-break-after:always;display:flex;flex-direction:column;
  background:radial-gradient(5in 3in at 100% 100%,rgba(34,188,214,.07),transparent 70%),radial-gradient(4in 3in at 0% 70%,rgba(237,109,160,.06),transparent 70%),#fff}
.page:last-child{page-break-after:auto}
.pad{padding:0 .6in}
.eyebrow{font-size:8pt;font-weight:600;letter-spacing:.16em;text-transform:uppercase;color:var(--cyan-deep);margin-bottom:.06in}
h2{font-size:21pt;line-height:1.1;font-weight:700;letter-spacing:-.01em}
.lede{color:var(--slate);margin-top:.06in;font-size:10pt}
.foot{margin-top:auto;display:flex;justify-content:space-between;padding:.17in .6in .24in;font-size:7.6pt;color:var(--slate);border-top:1px solid var(--line)}

/* cover band */
.hero{position:relative;background:radial-gradient(4in 2.6in at 100% 0%,rgba(34,188,214,.28),transparent 65%),radial-gradient(3.5in 2.4in at 0% 100%,rgba(237,109,160,.22),transparent 65%),linear-gradient(160deg,#3d3f42,#2a2c2e);
  color:#fff;padding:.4in .6in .4in}
.hero__top{display:flex;justify-content:space-between;align-items:center}
.hero__logo{height:.62in}
.hero__meta{text-align:right;font-size:8pt;color:var(--on-dark);line-height:1.5}
.hero .eyebrow{color:var(--cyan);margin-top:.26in}
.hero h1{font-size:28pt;line-height:1.06;font-weight:700;letter-spacing:-.015em;max-width:7in}
.hero h1 span{color:var(--cyan);text-shadow:2px 2px 0 var(--pink)}
.hero p.sub{color:var(--on-dark);font-size:10.5pt;max-width:5.4in;margin-top:.12in}
.guide{display:grid;grid-template-columns:repeat(4,1fr);gap:.1in;margin-top:.22in}
.guide div{background:rgba(255,255,255,.07);border:1px solid rgba(255,255,255,.14);border-radius:10px;padding:.09in .12in}
.guide small{display:block;color:var(--on-dark);font-size:7.6pt}
.guide b{font:600 9pt/1.3 Lexend,sans-serif;color:#fff}
.guide div.g-pink{border-color:rgba(237,109,160,.6)}
.guide div.g-gold{border-color:rgba(217,180,90,.6)}
.guide div.g-gold b{color:var(--gold-light)}

/* cards */
.grid3{display:grid;grid-template-columns:repeat(3,1fr);gap:.16in;margin-top:.2in;align-items:stretch}
.grid2{display:grid;grid-template-columns:1fr 1fr;gap:.22in;margin-top:.2in;align-items:stretch}
.card{position:relative;display:flex;flex-direction:column;background:#fff;border:1px solid rgba(56,58,60,.13);border-radius:14px;padding:.2in .18in .18in;
  box-shadow:0 10px 24px -16px rgba(31,32,34,.35)}
.card__eyebrow{font:600 7pt/1.2 Lexend,sans-serif;letter-spacing:.14em;text-transform:uppercase;color:var(--cyan-deep);margin-bottom:.04in}
.card__name{font-size:13pt;font-weight:700}
.card__price{display:flex;align-items:baseline;gap:.05in;margin-top:.05in;flex-wrap:wrap}
.card__price strong{font:700 23pt/1 Lexend,sans-serif}
.card__unit{color:var(--slate);font-weight:500;font-size:9pt}
.card__setup{font-size:8.2pt;color:var(--slate);margin-top:.03in}
.card__tagline{color:var(--slate);margin-top:.08in;font-size:9.2pt}
.card__list{list-style:none;margin-top:.1in;padding-top:.1in;border-top:1px solid var(--line);display:grid;gap:.055in;font-size:8.8pt;line-height:1.35}
.card__list li{display:flex;gap:.07in}
.card__list li::before{content:"";flex:none;width:12px;height:12px;margin-top:1px;border-radius:50%;
  background:var(--chk,var(--cyan)) url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 16'%3E%3Cpath d='M4.5 8.2 7 10.5l4.5-5' fill='none' stroke='%231F2022' stroke-width='2.2' stroke-linecap='round' stroke-linejoin='round'/%3E%3C/svg%3E") center/10px no-repeat}
.card__note{margin-top:auto;padding-top:.12in;font-size:8pt;color:var(--slate);line-height:1.4}
.badge{position:absolute;top:-9px;left:50%;translate:-50% 0;padding:.04in .12in;border-radius:999px;font-size:7.4pt;font-weight:700;letter-spacing:.03em;white-space:nowrap;
  background:var(--cyan);color:var(--ink);box-shadow:2px 2px 0 var(--pink)}
.card--dark{background:radial-gradient(3in 1.6in at 100% 0%,rgba(34,188,214,.22),transparent 65%),linear-gradient(160deg,#3d3f42,#2f3133);color:#fff;border-color:transparent;
  box-shadow:6px 7px 0 var(--pink),0 14px 28px -16px rgba(0,0,0,.5)}
.card--dark .card__unit,.card--dark .card__tagline,.card--dark .card__note{color:var(--on-dark)}
.card--dark .card__list{border-color:rgba(255,255,255,.15)}
.card--pink{border:2px solid var(--pink);background:radial-gradient(3in 1.6in at 100% 0%,rgba(237,109,160,.16),transparent 65%),linear-gradient(180deg,#fff,#FFF4F9);
  box-shadow:6px 7px 0 var(--pink),0 14px 28px -16px rgba(184,60,114,.45);--chk:var(--pink)}
.card--pink .card__eyebrow,.card--pink .card__setup{color:var(--pink-deep);font-weight:600}
.card--pink .card__list{border-color:rgba(237,109,160,.3)}
.card--pink .badge{background:var(--pink);box-shadow:2px 2px 0 var(--ink)}
.card--gold{background:radial-gradient(4in 2in at 100% 0%,rgba(217,180,90,.22),transparent 65%),linear-gradient(160deg,#1d1c1a,#0f0f0f);color:#fff;border:1px solid rgba(217,180,90,.6);
  box-shadow:6px 7px 0 var(--gold-deep);--chk:var(--gold)}
.card--gold .card__eyebrow{color:var(--gold)}
.card--gold .card__price strong{color:var(--gold)}
.card--gold .card__unit,.card--gold .card__tagline,.card--gold .card__note{color:var(--gold-muted)}
.card--gold .card__list{border-color:rgba(217,180,90,.28)}
.card--gold .badge{background:linear-gradient(180deg,var(--gold-light),var(--gold));color:#111;box-shadow:2px 2px 0 #000}

.note-strip{margin-top:.24in;display:flex;gap:.14in;align-items:center;background:var(--mist);border-radius:12px;padding:.13in .18in;font-size:8.8pt;color:var(--slate)}
.note-strip b{color:var(--ink);font-family:Lexend,sans-serif}
.note-strip i{flex:none;width:.3in;height:.3in;border-radius:50%;background:var(--cyan);box-shadow:2px 2px 0 var(--pink);display:grid;place-items:center;font:700 11pt/1 Lexend;color:var(--ink);font-style:normal}

/* elite band */
.elite{margin-top:.34in;background:radial-gradient(5in 2.4in at 90% 0%,rgba(217,180,90,.16),transparent 60%),linear-gradient(180deg,#161616,#0c0c0c);color:#fff;padding:.34in .6in .4in;flex:1}
.elite .eyebrow{color:var(--gold)}
.elite h2{color:#fff}
.elite h2 span{color:var(--gold)}
.elite .grid2{grid-template-columns:1.1fr 1fr}
.paircard{border:1px dashed rgba(217,180,90,.5);border-radius:14px;padding:.2in;background:rgba(255,255,255,.04);display:flex;flex-direction:column}
.paircard h3{font-size:12.5pt;line-height:1.25;margin-top:.04in}
.paircard p{color:var(--gold-muted);font-size:9pt;margin-top:.06in}
.paircard ul{list-style:none;margin-top:.14in;display:grid;gap:.08in}
.paircard li{display:flex;justify-content:space-between;align-items:center;background:rgba(255,255,255,.05);border:1px solid rgba(255,255,255,.1);border-radius:9px;padding:.09in .12in;font-size:9pt}
.paircard li b{color:var(--gold-light);font-family:Lexend,sans-serif}
.paircard small{display:block;margin-top:auto;padding-top:.12in;color:var(--gold-muted);font-size:7.8pt}
.page--elite .foot{background:#0c0c0c;border-color:rgba(255,255,255,.08);color:var(--gold-muted)}

/* page 3 */
.steps{display:grid;grid-template-columns:repeat(3,1fr);gap:.16in;margin-top:.16in;counter-reset:s}
.steps li{list-style:none;background:var(--mist);border-radius:12px;padding:.13in .15in .12in;counter-increment:s}
.steps li::before{content:counter(s);display:grid;place-items:center;width:.28in;height:.28in;border-radius:50%;background:var(--cyan);color:var(--ink);font:700 10pt/1 Lexend,sans-serif;box-shadow:2px 2px 0 var(--pink);margin-bottom:.06in}
.steps h3{font-size:11pt}
.steps p{font-size:8.8pt;color:var(--slate);margin-top:.03in}
.terms{display:grid;grid-template-columns:1fr 1fr;gap:.08in .16in;margin-top:.14in}
.terms li{list-style:none;border-left:3px solid var(--cyan);padding:.02in 0 .02in .12in;font-size:8.8pt;color:var(--slate)}
.terms li:nth-child(even){border-left-color:var(--pink)}
.terms b{display:block;color:var(--ink);font-family:Lexend,sans-serif;font-size:9.2pt}
.quotes{display:grid;grid-template-columns:repeat(3,1fr);gap:.14in;margin-top:.14in}
.quote{border:1px solid var(--line);border-radius:12px;padding:.11in .13in;background:#fff;display:flex;flex-direction:column}
.quote h3{font-size:9.2pt;line-height:1.28}
.quote p{font-size:8.5pt;color:var(--slate);margin-top:.05in;font-style:italic}
.quote cite{margin-top:auto;padding-top:.08in;font-style:normal;font-size:8pt}
.quote cite b{display:block;font-family:Lexend,sans-serif;color:var(--ink)}
.quote cite span{color:var(--slate)}
.logos{display:grid;grid-template-columns:repeat(9,1fr);gap:.08in;margin-top:.08in}
.logos img{width:100%;aspect-ratio:440/264;object-fit:cover;border-radius:8px}
.cta{margin:.2in .6in 0;border-radius:16px;background:radial-gradient(3.5in 2in at 100% 0%,rgba(34,188,214,.3),transparent 65%),linear-gradient(160deg,#3d3f42,#2a2c2e);color:#fff;
  padding:.22in .28in;display:grid;grid-template-columns:1.4fr 1fr;gap:.25in;align-items:center;box-shadow:7px 8px 0 var(--pink)}
.cta h2{font-size:16.5pt}
.cta p{color:var(--on-dark);font-size:9.2pt;margin-top:.06in}
.btn{display:inline-block;margin-top:.14in;background:var(--cyan);color:var(--ink);font:600 10pt/1 Lexend,sans-serif;padding:.12in .22in;border-radius:999px;box-shadow:3px 3px 0 var(--pink)}
.contact{display:grid;gap:.07in;font-size:9.2pt}
.contact div{display:flex;gap:.1in;align-items:baseline}
.contact small{width:.8in;flex:none;color:var(--on-dark);font-size:7.4pt;letter-spacing:.12em;text-transform:uppercase}
.contact a{font-weight:600}
.sig{display:flex;align-items:center;gap:.12in;margin-top:.12in}
.sig img{width:.5in;height:.5in;border-radius:50%;object-fit:cover;border:2px solid var(--cyan)}
.sig b{font-family:Lexend,sans-serif;display:block}
.sig span{color:var(--on-dark);font-size:8.2pt}
</style></head><body>

<section class="page">
  <header class="hero">
    <div class="hero__top">
      <img class="hero__logo" src="${asset('images/logo-wordmark@2x.webp')}" alt="FlixByNick">
      <div class="hero__meta">Packages and pricing<br>Updated ${esc(updated)}</div>
    </div>
    <p class="eyebrow">Social media video and Meta Ads</p>
    <h1>Content that gets <span>local customers</span> through the door.</h1>
    <p class="sub">I film, edit and post short-form video for Eugene–Springfield businesses, and run Meta Ads that turn views into customers. Start with 3 months, then stay month to month.</p>
    <div class="guide">
      <div><small>Need videos?</small><b>Starter or Growth</b></div>
      <div class="g-pink"><small>Need customers from ads?</small><b>Ads Essentials or Premium</b></div>
      <div class="g-gold"><small>Want both?</small><b>Full service</b></div>
      <div><small>Want to try it first?</small><b>One-Time Shoot</b></div>
    </div>
  </header>
  <div class="pad" style="margin-top:.28in">
    <p class="eyebrow">Social media content</p>
    <h2>Fresh videos, every month.</h2>
    <div class="grid3">${card(byId['starter-shoot'])}${card(byId.starter)}${card(byId.growth)}</div>
  </div>
  ${footer(1)}
</section>

<section class="page page--elite">
  <div class="pad" style="padding-top:.5in">
    <p class="eyebrow">Meta Ads</p>
    <h2>Ads that bring in customers.</h2>
    <p class="lede">Ad spend is separate and paid directly to Meta, so every dollar goes to reaching customers.</p>
    <div class="grid2">${card(byId['ads-essentials'])}${card(byId['ads-premium'])}</div>
  </div>
  <div class="elite">
    <p class="eyebrow">Content and ads</p>
    <h2>Want <span>both?</span></h2>
    <div class="grid2">
      ${card(byId.full)}
      <aside class="paircard">
        <p class="eyebrow" style="margin:0">Pair and save</p>
        <h3>Any content plan + any ads plan: save 10%.</h3>
        <p>One shoot feeds both your posts and your ads, so you pay less for the pair.</p>
        <ul>
          <li><span>Starter + Ads Essentials</span><b>${pair('starter', 'ads-essentials')}/month</b></li>
          <li><span>Growth + Ads Premium</span><b>${pair('growth', 'ads-premium')}/month</b></li>
        </ul>
        <small>Ads Essentials setup fee and ad spend not included.</small>
      </aside>
    </div>
  </div>
  ${footer(2)}
</section>

<section class="page">
  <div class="pad" style="padding-top:.42in">
    <p class="eyebrow">How it works</p>
    <h2>Three steps, start to finish.</h2>
    <ol class="steps">
      <li><h3>Plan</h3><p>We talk through your goals, customers and offers, then map out the videos and campaign.</p></li>
      <li><h3>Shoot &amp; edit</h3><p>I film at your location and turn the footage into polished, on-brand posts and ads.</p></li>
      <li><h3>Launch &amp; grow</h3><p>Content goes live, ads reach nearby customers, and I tune what's working every month.</p></li>
    </ol>

    <p class="eyebrow" style="margin-top:.18in">Good to know</p>
    <ul class="terms">
      <li><b>3 months to start, then month to month.</b>Cancel anytime after that with 30 days' notice.</li>
      <li><b>Billed monthly, in advance.</b>The One-Time Shoot and the Ads Essentials setup fee are one-time payments.</li>
      <li><b>Ad spend is separate.</b>You pay Meta directly for ads. I recommend at least $500 a month.</li>
      <li><b>Revisions included.</b>Every reel and ad gets 1 round of revisions, on every plan.</li>
      <li><b>Pair and save.</b>Combine any content plan with an ads plan and save 10% on both.</li>
      <li><b>First-time clients.</b>Start a monthly plan within 30 days of a One-Time Shoot and get $200 off your first month.</li>
    </ul>

    <p class="eyebrow" style="margin-top:.18in">What clients say</p>
    <div class="quotes">${pickQuotes.map((q) => `<figure class="quote"><h3>“${esc(q.headline)}”</h3><p>${esc(q.quote)}</p><cite><b>${esc(q.name)}</b><span>${esc(q.business)}</span></cite></figure>`).join('')}</div>

    <p class="eyebrow" style="margin-top:.16in">Trusted by local businesses</p>
    <div class="logos">${logos}</div>
  </div>

  <div class="cta">
    <div>
      <h2>Let's find the right plan for you.</h2>
      <p>Book a free 30-minute call. We'll talk through your goals and I'll recommend the plan that fits, with no pressure.</p>
      <a class="btn" href="${esc(config.bookingUrl)}">Book a free 30-minute call</a>
    </div>
    <div>
      <div class="contact">
        <div><small>Phone</small><a href="tel:${esc(config.phoneHref)}">${esc(config.phone)}</a></div>
        <div><small>Email</small><a href="mailto:${esc(config.email)}">${esc(config.email)}</a></div>
        <div><small>Website</small><a href="${esc(config.siteUrl)}/packages">${esc(site)}</a></div>
        <div><small>Instagram</small><a href="${esc(config.instagramUrl)}">${esc(config.instagramHandle)}</a></div>
      </div>
      <div class="sig"><img src="${asset('images/nick.webp')}" alt=""><div><b>${esc(config.founderShortName || 'Nick')}</b><span>Founder, FlixByNick LLC</span></div></div>
    </div>
  </div>
  ${footer(3)}
</section>
</body></html>`;

const outHtml = path.join(__dirname, 'pricing-guide.html');
const outPdf = path.join(__dirname, 'FlixByNick-Pricing-Guide.pdf');
fs.writeFileSync(outHtml, html);

(async () => {
  const { chromium } = require('playwright');
  const browser = await chromium.launch();
  const page = await browser.newPage();
  await page.goto('file://' + outHtml, { waitUntil: 'load' });
  await page.evaluate(() => document.fonts.ready);
  const overflow = await page.$$eval('.page', (ps) => ps.map((p, i) => (p.scrollHeight > p.clientHeight + 1 ? `page ${i + 1} overflows by ${p.scrollHeight - p.clientHeight}px` : '')).filter(Boolean));
  if (overflow.length) console.warn('WARNING:', overflow.join('; '));
  await page.pdf({ path: outPdf, width: '8.5in', height: '11in', printBackground: true, preferCSSPageSize: true });
  await browser.close();
  console.log('Wrote', path.relative(ROOT, outPdf));
})();
