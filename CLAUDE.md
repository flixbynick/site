# FlixByNick website

Marketing site for FlixByNick: social media videography, marketing and Meta Ads for
Eugene–Springfield businesses. Static HTML/CSS/JS, **no framework and no npm dependencies**.
A tiny Node build script assembles shared partials into finished pages in `dist/`.

## Commands

```bash
npm run build   # src/ + public/ -> dist/   (node scripts/build.js)
npm run dev     # build, then preview at http://localhost:8080
```

Requires Node 18+. Hosted on **Netlify** (repo `flixbynick/site`, branch `main` auto-deploys;
build settings and cache headers in `netlify.toml`). Live domain: https://flixbynick.com `dist/` is generated: never edit it by hand, it's wiped on every build.
The build prints warnings for anything still missing in `site.config.json`.

## Change workflow: preview first, then publish
1. Work on the **`draft`** branch, never directly on `main`. Pushing `draft` is safe: Netlify
   only publishes `main`.
2. After each change: `npm run build`, then update the private **preview artifact**
   "FlixByNick website preview" (claude.ai, slug `1bd337b6-032c-41e0-aeac-871d6a71d71c`) with every
   file in `dist/` (replace mode; skip robots.txt and sitemap.xml). Nick reviews it there.
   In the preview, the contact form can't submit (Netlify Forms only works on Netlify) and the
   Meta Pixel doesn't load.
3. Only when Nick approves: merge `draft` into `main` and push `main`, which goes live on Netlify.

## Folder structure

```
flixbynick-site/
├── CLAUDE.md                 ← this file
├── site.config.json          ← business details, Meta Pixel ID, form endpoint (edit first!)
├── package.json              ← npm scripts only, no dependencies
├── netlify.toml              ← Netlify build command, publish dir, cache headers
├── scripts/
│   ├── build.js              ← the build: templating, CSS bundle, sitemap, robots.txt
│   └── serve.js              ← local preview server for dist/
├── src/
│   ├── pages/                ← one file per page → dist/<name>.html
│   │   ├── index.html        ← Home
│   │   ├── portfolio.html    ← Portfolio (grid rendered from data/portfolio.json)
│   │   ├── about.html        ← About (has [PLACEHOLDER] story + photo slot)
│   │   ├── contact.html      ← Lead page for Meta Ads traffic
│   │   ├── thank-you.html    ← post-submit page; fires the Meta "Lead" event (noindex)
│   │   ├── privacy.html      ← starter privacy policy (needed for Meta Pixel use)
│   │   └── 404.html
│   ├── partials/             ← shared pieces, included with {{> name}}
│   │   ├── layout.html       ← <html> shell wrapping every page
│   │   ├── head.html         ← meta/SEO/OG tags, font preloads, stylesheet
│   │   ├── pixel.html        ← Meta Pixel base code (only output if metaPixelId is set)
│   │   ├── header.html       ← logo + nav (+ mobile menu button)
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
│   │   └── 07-motion-depth.css ← redesign layer: spring easing, shadows, 3D tilt, extruded text,
│   │                            floating header, hero phone stage, ticker, CTA card, scroll reveal
│   ├── js/                   ← copied to dist/assets/js/, loaded with defer
│   │   ├── site.js           ← every page: mobile nav + ad attribution (UTM/fbclid) capture
│   │   ├── motion.js         ← every page: scroll reveals, [data-tilt] 3D pointer tilt, header shadow
│   │   ├── contact-form.js   ← contact page: validation, submit, redirect to thank-you
│   │   ├── lead.js           ← thank-you page: fires fbq('track','Lead') once
│   │   └── portfolio.js      ← portfolio: category filter + click-to-load embeds
│   └── data/
│       └── portfolio.json    ← portfolio items (see "Adding portfolio media")
└── public/                   ← copied as-is into dist/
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
---
```

In pages and partials:
- `{{> name}}`: include `src/partials/name.html`
- `{{key}}` HTML-escaped value / `{{{key}}}` raw HTML. Keys come from `site.config.json`,
  plus `page.*`, `year`, `nav.<slug>`, `featuredGrid`, `portfolioGrid`, `portfolioFilters`
- `{{#if key}} … {{/if}}`: output only if the key is truthy. **Can't be nested.**

Add a page: create `src/pages/<slug>.html` with front matter, then add a link to
`partials/header.html` (use `{{{nav.<slug>}}}` on the `<a>` for the active state) and/or `footer.html`.
Links are relative (`about.html`), so the site works on any host or sub-folder.

## site.config.json

| Key | Purpose |
|---|---|
| `siteUrl` | `https://flixbynick.com`; canonical tags (clean URLs like `/about`), og:url, absolute OG image, `sitemap.xml` |
| `legalName` | "FlixByNick LLC": footer copyright + structured data. Match the Google Business Profile exactly |
| `serviceArea`, `areaServed` | Shown on the site / used in LocalBusiness structured data |
| `services` | Used in structured data (`knowsAbout`) |
| `email`, `phone`, `phoneHref` | Shown in footer/contact. `phoneHref` = `+19168244276` format |
| `instagramUrl`, `instagramHandle`, `facebookUrl` | Footer links + portfolio "Follow" banner |
| `metaPixelId` | Meta Pixel (dataset) ID from Events Manager. Empty = no pixel code at all |
| `formEndpoint` | `"netlify"` = Netlify Forms (current). Or any URL to POST to instead (Formspree, Zapier, CRM webhook) |

## Contact form + Meta Ads lead pipeline

Point Meta ad traffic at `contact.html` with UTM tags, e.g.
`contact.html?utm_source=facebook&utm_medium=paid&utm_campaign={{campaign.name}}&utm_content={{ad.name}}`
(the `{{…}}` parts are Meta's own URL macros: paste them as-is into the ad's URL parameters).

Flow:
1. `site.js` saves `utm_*`, `fbclid`, landing page and referrer to localStorage (30 days) on any page.
2. `contact-form.js` validates, copies attribution into the form's hidden inputs, then submits.
   With `formEndpoint: "netlify"` it sends a URL-encoded POST to `/` (Netlify Forms, form name **`lead`**);
   otherwise multipart form data to the URL. Fields:
   `name, business, email, phone, industry, city, services, budget, timeline, goal,
   preferred_contact, consent, event_id, submitted_at, utm_source, utm_medium, utm_campaign,
   utm_content, utm_term, fbclid, landing_page, referrer`.
   Any 2xx response counts as success. Without JavaScript the form still posts natively to Netlify
   and lands on `thank-you.html` (the form's `action`).
   **Netlify Forms rules:** Netlify only stores fields that exist in the built HTML form, so every
   field (including the hidden attribution inputs at the top of `lead-form.html`) must stay in that
   partial. Keep `name="lead"`, `data-netlify="true"`, the `form-name` hidden input and
   `netlify-honeypot="company_website"`. Submissions: Netlify → project → Forms. Email alerts:
   Project configuration → Notifications → Emails and webhooks → Form submission notifications.
3. On success → `thank-you.html`, where `lead.js` fires `fbq('track','Lead', {}, {eventID})`.
   The Lead event fires only after a real submission (not on refresh or a direct visit). Use the
   thank-you page URL or the Lead event as the conversion for Meta campaign optimization.
4. `event_id` is sent with both the form data and the pixel event, so a server-side Conversions
   API event sent later by your CRM/Zapier with the same `event_id` will be de-duplicated.

Qualifying questions (budget, timeline, industry, city) live in `partials/lead-form.html`.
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
- `site.config.json`: facebookUrl (optional)
- `src/pages/about.html`: photo (`images/nick.webp`, 4:5; replace the `.photo-slot` div
  with the commented `<img>` markup)
- `src/data/portfolio.json`: real projects
- `src/pages/privacy.html`: review the starter policy, then remove its `.todo` line
- Hero reel: in `index.html` `.phone__screen`, replace the logo `<img>` with
  `<video autoplay muted loop playsinline preload="metadata" poster="images/hero.webp"><source src="videos/hero.mp4" type="video/mp4"></video>`
  (keep it under ~3 MB, 6–10 s)

## Motion + 3D (07-motion-depth.css, motion.js)
- Easing tokens: `--ease-spring` (bouncy; CSS `linear()` spring with cubic-bezier fallback) and
  `--ease-out`. Shadows: `--shadow-1/2/3`. Use these instead of new values.
- `.text-3d` = cyan text with the logo's pink extrusion (one accent phrase per heading).
- `data-tilt="N"` on any element → follows the pointer up to N degrees (desktop only); the element's
  CSS must use `--rx`/`--ry` in its transform (see `.card`, `.cta-card`, `.hero__stage .phone`).
- Scroll reveal is automatic for the selectors listed in `REVEAL` in motion.js; only elements
  below the fold are animated, so nothing above the fold ever flashes or hides.
- Everything respects `prefers-reduced-motion`; without JS the page is fully static and visible.
- Home hero: `.hero__stage` (3D phone + floating chips). The phone screen shows the logo; swap in a
  muted looping reel later (see "Hero reel"). Ticker band text lives in index.html.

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
