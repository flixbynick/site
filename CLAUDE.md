# FlixByNick website

Marketing site for FlixByNick: social media videography, marketing and Meta Ads for
Eugene–Springfield businesses. Static HTML/CSS/JS, **no framework and no npm dependencies**.
A tiny Node build script assembles shared partials into finished pages in `dist/`.

## Commands

```bash
npm run build   # src/ + public/ -> dist/   (node scripts/build.js)
npm run dev     # build, then preview at http://localhost:8080
```

Requires Node 18+. Hosted on **Cloudflare Pages**, connected to GitHub repo `flixbynick/site`
(build command `npm run build`, output directory `dist`). Pushing `main` deploys production at
https://flixbynick.com. Response headers live in `public/_headers` (Cloudflare format).
Cloudflare serves clean URLs, so all links are root-based and extensionless (`/about`, `/contact`). `dist/` is generated: never edit it by hand, it's wiped on every build.
The build prints warnings for anything still missing in `site.config.json`.

## Change workflow: preview first, then publish
1. Work on the **`draft`** branch, never directly on `main`.
2. Push `draft`. Cloudflare Pages builds every non-production branch as a **preview deployment**
   at `https://draft.<project-name>.pages.dev` (Cloudflare dashboard → the project → Deployments).
   Nick reviews it there. The Meta Pixel is skipped on preview hosts (pixel.html checks the domain).
3. Only when Nick approves: merge `draft` into `main` and push `main`, which goes live.

## Folder structure

```
flixbynick-site/
├── CLAUDE.md                 ← this file
├── site.config.json          ← business details, Meta Pixel ID, form endpoint (edit first!)
├── package.json              ← npm scripts only, no dependencies
├── scripts/
│   ├── build.js              ← the build: templating, CSS bundle, sitemap, robots.txt
│   ├── prepare-hero-video.sh ← compresses a reel into public/videos/hero.mp4 + poster
│   └── serve.js              ← local preview server for dist/
├── src/
│   ├── pages/                ← one file per page → dist/<name>.html
│   │   ├── index.html        ← Home
│   │   ├── portfolio.html    ← Portfolio (grid rendered from data/portfolio.json)
│   │   ├── about.html        ← About (story + headshot: images/nick.webp + nick@2x.webp, 4:5)
│   │   ├── contact.html      ← public contact page (linked in the menu)
│   │   ├── start.html        ← UNLISTED Meta Ads landing page (/start): no menu, video + reels + form;
│   │   │                        noindex, not in sitemap, not linked from any page
│   │   ├── thank-you.html    ← post-submit page; fires the Meta "Lead" event (noindex)
│   │   ├── videography.html, meta-ads.html, social-media-marketing.html ← service pages (linked from the
│   │   │                        home "What I do" headings + footer; Service JSON-LD inline)
│   │   ├── privacy.html      ← starter privacy policy (needed for Meta Pixel use)
│   │   └── 404.html
│   ├── partials/             ← shared pieces, included with {{> name}}
│   │   ├── layout.html       ← <html> shell wrapping every page
│   │   ├── head.html         ← meta/SEO/OG tags, font preloads, stylesheet
│   │   ├── pixel.html        ← Meta Pixel base code (only output if metaPixelId is set)
│   │   ├── header.html       ← logo + nav (+ mobile menu button); `landing: true` pages get logo + phone + one CTA
│   │   ├── client-strip.html ← "Trusted by local businesses" scrolling logo marquee (data/clients.json)
│   │   ├── hero-phone.html   ← 3D phone with the hero reel + floating chips (home + /start)
│   │   ├── footer.html
│   │   ├── cta-band.html     ← "Ready for content…" call-to-action strip
│   │   └── lead-form.html    ← the contact/qualifying form
│   ├── css/                  ← concatenated in filename order → dist/assets/site.css (minified)
│   │   ├── 00-fonts.css      ← self-hosted Lexend + Inter
│   │   ├── 01-tokens.css     ← brand colors, type scale, spacing (change design here)
│   │   ├── 02-base.css       ← reset + base typography
│   │   ├── 03-layout.css     ← container, sections, grids
│   │   ├── 04-components.css ← buttons, cards, steps, chips, media, forms
│   │   ├── 05-header-footer.css
│   │   ├── 06-pages.css      ← page-specific sections (hero, contact layout, …)
│   │   ├── 07-motion-depth.css ← redesign layer: spring easing, shadows, 3D tilt, extruded text,
│   │   │                        floating header, hero phone stage, CTA card, scroll reveal
│   │   ├── 08-atmosphere.css ← background depth: film grain, cyan/pink stage lights, perspective
│   │   │                        grid floor (heroes, CTA), dot texture + light tints on white sections.
│   │   │                        Tune strength with the --atmo-* tokens at the top
│   │   ├── 09-depth.css    ← 3D below the hero: floating shapes (injected by motion.js), angled dark band,
│   │   │                      layered card content, featured-reel stage, glass values/steps
│   │   └── 10-landing.css  ← /start ad page + conversion helpers: landing header, trust list, sticky mobile
│   │                          CTA (Text + form), text-me buttons, client strip, short-form styles
│   ├── js/                   ← copied to dist/assets/js/, loaded with defer
│   │   ├── site.js           ← every page: mobile nav + ad attribution (UTM/fbclid) capture
│   │   ├── motion.js         ← every page: scroll reveals, [data-tilt] 3D pointer tilt, header shadow
│   │   ├── contact-form.js   ← contact page: validation, submit, redirect to thank-you
│   │   ├── start.js          ← /start: hides the sticky mobile CTA while the hero buttons or form are visible
│   │   ├── hero.js           ← home + /start: hero reel in the phone (lazy load, sound toggle, pause off screen)
│   │   ├── lead.js           ← thank-you page: fires fbq('track','Lead') once
│   │   └── portfolio.js      ← portfolio: category filter + click-to-load embeds
│   └── data/
│       ├── clients.json      ← client names + logo tiles for the logo marquee
│       ├── packages.json     ← pricing packages (cards on /packages, tap-to-expand tiles on /start)
│       └── portfolio.json    ← portfolio items (see "Adding portfolio media")
└── public/                   ← copied as-is into dist/
    ├── _headers              ← Cloudflare Pages cache + security headers
    ├── fonts/                ← lexend-latin.woff2, inter-latin.woff2
    ├── images/               ← logos, favicon, og-image.jpg (add photos/posters here)
    └── videos/               ← (create) self-hosted MP4s
```

## Template syntax (scripts/build.js)

Pages start with front matter:

```
---
title: Page title | FlixByNick
description: Meta description (≈150 chars)
scripts: portfolio            ← optional, comma list of src/js files (site.js is always added)
noindex: true                 ← optional; also excludes the page from sitemap.xml
landing: true                 ← optional; ad landing page header (no menu, logo + phone + "#form" CTA)
---
```

In pages and partials:
- `{{> name}}`: include `src/partials/name.html`
- `{{key}}` HTML-escaped value / `{{{key}}}` raw HTML. Keys come from `site.config.json`,
  plus `page.*`, `year`, `nav.<slug>`, `featuredGrid`, `portfolioGrid`, `portfolioFilters`
- `{{#if key}} … {{/if}}`: output only if the key is truthy. **Can't be nested.**

Add a page: create `src/pages/<slug>.html` with front matter, then add a link to
`partials/header.html` (use `{{{nav.<slug>}}}` on the `<a>` for the active state; hyphens in the slug become
underscores, e.g. `{{{nav.meta_ads}}}`) and/or `footer.html`. The header has a **Services** dropdown (`.nav-group`, toggle
in site.js, hover-open on desktop) holding the three service pages; "Home" shows only in the mobile menu.
Links are relative (`about.html`), so the site works on any host or sub-folder.

## site.config.json

| Key | Purpose |
|---|---|
| `siteUrl` | `https://flixbynick.com`; canonical tags (clean URLs like `/about`), og:url, absolute OG image, `sitemap.xml` |
| `legalName` | "FlixByNick LLC": footer copyright + structured data. Match the Google Business Profile exactly |
| `serviceArea`, `areaServed` | Shown on the site / used in LocalBusiness structured data |
| `services` | Used in structured data (`knowsAbout`) |
| `email`, `phone`, `phoneHref` | Shown in footer/contact. `phoneHref` = `+19168244276` format |
| `bookingUrl` | Google Calendar booking page link. Empty = no booking buttons; set = "Book a free 30-minute call" on /contact and "Pick a time to talk" on /thank-you (`data-track="schedule"`) |
| `googleReviewsUrl` | Empty for now (only a handful of reviews). When set, a "See my reviews on Google" link shows under the home testimonials (not on /start). Profile link: `https://www.google.com/search?q=FlixByNick+LLC&stick=H4sIAAAAAAAA_-NgU1I1qDAzTjaxNDBLS0wzNDJLS7a0MqhITkkySLZIMktJNUhLNks1XMTK55aTWeFU6ZeZnK3g4-MMADPX8Fs6AAAA` |
| `founder`, `founderShortName` | "Nicholas Rodriguez" / "Nick Rodriguez": `founder` in the home page structured data |
| `instagramUrl`, `instagramHandle`, `facebookUrl` | Footer links + portfolio "Follow" banner |
| `metaPixelId` | Meta Pixel (dataset) ID from Events Manager. Empty = no pixel code at all |
| `formEndpoint` | URL the contact form POSTs to (Web3Forms `https://api.web3forms.com/submit`, a Formspree form URL, a Zapier/Make webhook…). Empty = form shows phone/email instead |
| `formAccessKey` | Web3Forms access key (public by design). Adds `access_key`, `subject`, `from_name`, `redirect` hidden fields. Leave empty for other services |

## Contact form + Meta Ads lead pipeline

Point Meta ad traffic at `https://flixbynick.com/start` (the unlisted ad landing page; `/contact`
also works) with UTM tags, e.g.
`/start?utm_source=facebook&utm_medium=paid&utm_campaign={{campaign.name}}&utm_content={{ad.name}}`
(the `{{…}}` parts are Meta's own URL macros: paste them as-is into the ad's URL parameters).

Flow:
1. `site.js` saves `utm_*`, `fbclid`, landing page and referrer to localStorage (30 days) on any page.
2. `contact-form.js` validates, copies attribution into the form's hidden inputs, then POSTs
   **multipart form data** (same form on /contact and /start; `landing_page` tells them apart) to `formEndpoint`. Any 2xx response counts as success. Without JavaScript
   the form posts natively to the same endpoint (Web3Forms then redirects to `/thank-you`). Fields:
   `name, phone, business, services, consent (hidden: agreed by submitting, disclosure under the button), event_id, submitted_at, utm_source, utm_medium, utm_campaign,
   utm_content, utm_term, fbclid, landing_page, referrer` (+ Web3Forms fields when a key is set).
3. On success → `/thank-you`, where `lead.js` fires `fbq('track','Lead', {}, {eventID})`.
   The Lead event fires only after a real submission (not on refresh or a direct visit). Use the
   thank-you page URL or the Lead event as the conversion for Meta campaign optimization.
4. `event_id` is sent with both the form data and the pixel event, so a server-side Conversions
   API event sent later by your CRM/Zapier with the same `event_id` will be de-duplicated.

The form is deliberately short (name, phone, business, services) to convert mobile ad traffic; timeline, budget,
city and goals are covered on the follow-up call. It lives in `partials/lead-form.html`.

Direct contact: `smsHref` (built from `phoneHref`) opens the visitor's messages app with a starter note.
Any link with `data-track="text|call|email"` fires a Meta `Contact` event (site.js), so ads also learn
from people who skip the form. `{{> client-strip}}` is a scrolling client-logo marquee (home + /start) built from `src/data/clients.json`
(name + logo). Logo tiles are 440×264 WebP in `public/images/clients/`, each on its own logo background color.
Changing a field's `name` changes the key your CRM receives. Spam protection: hidden honeypot
field `company_website`.

## Adding portfolio media

Edit `src/data/portfolio.json`. Each item:

```json
{
  "title": "Signature menu reel",
  "category": "ads",                   // ads | stories | reels | brand | events (labels in build.js CATEGORIES)
  "aspect": "vertical",                // vertical (9:16) | wide (16:9, spans 2 columns on desktop)
  "featured": true,                    // first 3 featured items show on the home page
  "client": "Business name",           // optional
  "description": "One line on the goal or result", // optional, only real results
  "type": "video",                     // video | embed | image | instagram
  "url": "https://www.instagram.com/reel/CODE/", // type instagram: link to the reel/post (Share → Copy link)
  "src": "videos/menu-reel.mp4",       // type video: file in public/videos/
  "poster": "images/menu-reel.webp",   // still frame shown before play (recommended)
  "embedUrl": "https://www.youtube-nocookie.com/embed/VIDEO_ID", // type embed (YouTube/Vimeo player URL)
  "image": "images/still.webp"         // type image
}
```

Remove `"placeholder": true` from an item once it has real media.

**Instagram** items render Instagram's official embed iframe (`/reel/CODE/embed/`), lazy-loaded
when scrolled near. No API key or token needed. The reel must be public. `portfolio.js` listens
for Instagram's height message and sizes each embed to fit (fallback size in `.ratio-instagram`).
A *live auto-updating feed* is not built in: it needs Instagram's API (Business/Creator account +
expiring token) or a widget service such as Behold or LightWidget; embed individual reels instead. Filter chips are
generated automatically from the categories in use.

Performance rules for media: MP4s are `preload="none"` (nothing downloads until play).
Keep each under ~8 MB (H.264, 1080×1920, ~4–6 Mbps), and always add a WebP poster (~100 KB).
Long videos belong on YouTube/Vimeo via `embed`, which loads the player only on click.

## Local SEO
- Home page outputs `ProfessionalService` JSON-LD (built by `localBusinessJsonLd()` in build.js from
  site.config.json). Keep name/phone/email identical to the Google Business Profile (NAP consistency).
- Page `title`/`description` front matter should name the service + "Eugene"/"Springfield".
- `sitemap.xml` + `robots.txt` are generated; submit `https://flixbynick.com/sitemap.xml` in Google Search Console.
- Future: one page per service × city (e.g. "Restaurant video marketing in Eugene") once services are defined.

## Placeholders still to fill
- `site.config.json`: facebookUrl (optional). Form: Web3Forms, emails leads to flixbynick@gmail.com
- `src/data/portfolio.json`: real projects
- `src/pages/privacy.html`: effective date added Dec 29, 2026; have it reviewed before relying on it
- Hero reel (phone on the home page): the reel goes in automatically when `public/videos/hero.mp4`
  exists. Make it from any vertical clip with `scripts/prepare-hero-video.sh <clip.mp4> [poster-second]`
  (needs ffmpeg). It writes a 720×1280 web-optimized MP4 (aim for ≤ 3 MB, ~15–30 s) plus
  `public/images/hero-poster.webp`. Delete the raw upload afterwards. Without the file, the phone shows the logo.

## Motion + 3D (07-motion-depth.css, motion.js)
- Easing tokens: `--ease-spring` (bouncy; CSS `linear()` spring with cubic-bezier fallback) and
  `--ease-out`. Shadows: `--shadow-1/2/3`. Use these instead of new values.
- `.text-3d` = cyan text with the logo's pink extrusion (one accent phrase per heading).
- `data-tilt="N"` on any element → follows the pointer up to N degrees (desktop only); the element's
  CSS must use `--rx`/`--ry` in its transform (see `.card`, `.cta-card`, `.hero__stage .phone`).
- Scroll reveal is automatic for the selectors listed in `REVEAL` in motion.js; only elements
  below the fold are animated, so nothing above the fold ever flashes or hides.
- Floating 3D shapes (color ring, play tile) are injected by motion.js into each `main > .section`
  (not the CTA band) and each `.page-hero`, cycling through `LAYOUTS`; they move with scroll parallax.
  Styles live in 09-depth.css. Remove a section's shapes by skipping it in the selector.
- Everything respects `prefers-reduced-motion`; without JS the page is fully static and visible.
- Home hero: `.hero__stage` (3D phone + floating chips, tilts with the pointer). With a hero reel,
  `hero.js` loads it only after the page `load` event and tries to play WITH sound; browsers usually
  block that, so it falls back to muted and unmutes on the visitor's first tap/click anywhere (unless they
  pressed Mute). Mute / "Tap for sound" toggle, drives the progress bar, and pauses it off screen / in hidden tabs / with reduced motion.

## Design conventions
- Colors only via the tokens in `01-tokens.css` (from the brand color chart). Cyan/pink are
  accents. Text on cyan/pink is `--ink`, never white. Cyan/pink text on white uses
  `--cyan-deep` / `--pink-deep` (plain cyan/pink fail contrast on white).
- Signature motif: a pink offset shadow (`--shadow-offset`) on primary buttons and hero media,
  echoing the logo's 3D lettering. Use it sparingly.
- Fonts: Lexend (headings, buttons) + Inter (body), self-hosted. Don't add Google Fonts links.
- Mobile-first concerns: touch targets ≥ 44px, nav collapses under 760px, contact layout stacks
  under 900px (form first).
- Keep pages light: no JS frameworks, no tracking beyond the Meta Pixel, images as WebP with
  width/height attributes and `loading="lazy"` below the fold.

## Packages / pricing
The one-time package is called **One-Time Shoot** (renamed from "Starter Shoot" so it isn't confused with the
Starter monthly plan; its id is still `starter-shoot`). The home page "What I do" section ends with a starting-price
line (`.price-line`) that must match packages.json. /packages opens with a "which plan fits?" guide (`.plan-guide`, links to `#pkg-<id>`). Shared terms (1 round of
revisions, ad spend paid to Meta) live once in package-terms.html, not on each card. Copy style: crisp and specific;
"scroll-stopping" is used once (home headline) — avoid generic agency claims. Contact, /start and thank-you promise a reply **within 1 business day**.
Prices and "what's included" live in `src/data/packages.json`, in three groups: **content** (One-Time Shoot $750
for first-time clients, Starter $1,100, Growth $2,000 "Most popular": posting, report + call, priority; no photos),
**ads** (Ads Essentials $750 + $450 setup, Ads Premium $1,750 setup included, 4 ad videos/month; pink outline), and
**full** (Full service from $5,000 = everything in Growth + Ads Premium).
Ads Premium is the push plan: `"highlight": true` gives it a pink "Recommended" badge (gentle pulse), pink extrusion and a
pink button (`.pkg--highlight`, `.plan--highlight`, `.btn--pink`). Full service is the elite plan: `"elite": true` gives it a
black-and-gold look (`.pkg--elite`, `.plan--elite`, `.btn--gold`, `--gold*` tokens, used ONLY for Full service), and its
/packages section is `.section--elite` (black, no floating shapes). The meta-ads price list uses `.pkg-terms__hi` / `__elite`. Pairing any content + ads plan saves 10%
(the "Pair and save" card on /packages and the fine print; example totals there must match the prices). build.js renders
`{{{packagesContent}}}`, `{{{packagesAds}}}`, `{{{packagesFull}}}` (on /packages) and `{{{packagesCompact}}}` (tap-to-expand
plan tiles on /start in two labeled rows of three; toggle logic in start.js, one open at a time; the open panel drops
below its row). The three service pages each have a short `.pkg-terms` price list that must match too. Terms copy is in
`src/partials/package-terms.html`. Plan buttons link to `/contact?package=<name>` (or `#form` with
`data-package` on /start); contact-form.js fills the hidden `package` field and shows "Interested in: …".

## Sales pricing guide (PDF for prospects)
`sales/make-pricing-guide.js` builds `sales/FlixByNick-Pricing-Guide.pdf` (3 pages, US Letter, branded) from
`packages.json`, `testimonials.json` and `site.config.json`, so rerun it whenever prices change:
`node sales/make-pricing-guide.js` (needs Playwright + Chromium; not a site dependency). `sales/` is not deployed.
Pair-and-save totals are computed (10% off the two prices). It warns if a page overflows.

## Reel stats (social proof)
Each portfolio.json item can carry `views` and `likes` (the owner's Instagram numbers). build.js sorts reels by
views, shows a "14.9K views · 181 likes" pill on cards with 1,000+ views (rounded down), and exposes `{{totalViews}}`
(e.g. "60K+", rounded down to the nearest 10K). The owner chose NOT to show a total on the pages, so it is unused.
The 3 items with `"featured": true` are the ones on home + /start: pick the highest-view reels.

## Testimonials
`src/data/testimonials.json` (headline + quote, name, business, optional logo tile). Rendered by build.js into
`{{> testimonials}}`, placed right after the featured reels on home and /start. Quotes are the clients' own words
from their messages: never reword them; "…" marks a trim. Cards swipe sideways on phones, 2×2 grid on tablets and desktop.
