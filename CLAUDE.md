# FlixByNick website

Marketing site for FlixByNick: social media videography, marketing and Meta Ads for
Eugene–Springfield businesses. Static HTML/CSS/JS, **no framework and no npm dependencies**.
A tiny Node build script assembles shared partials into finished pages in `dist/`.

## Commands

```bash
npm run build   # src/ + public/ -> dist/   (node scripts/build.js)
npm run dev     # build, then preview at http://localhost:8080
```

Requires Node 18+. Deploy the **`dist/`** folder to any static host (Netlify, Cloudflare Pages,
Vercel, GitHub Pages). `dist/` is generated: never edit it by hand, it's wiped on every build.
The build prints warnings for anything still missing in `site.config.json`.

## Folder structure

```
flixbynick-site/
├── CLAUDE.md                 ← this file
├── site.config.json          ← business details, Meta Pixel ID, form endpoint (edit first!)
├── package.json              ← npm scripts only, no dependencies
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
│   │   └── 06-pages.css      ← page-specific sections (hero, contact layout, …)
│   ├── js/                   ← copied to dist/assets/js/, loaded with defer
│   │   ├── site.js           ← every page: mobile nav + ad attribution (UTM/fbclid) capture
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
| `siteUrl` | e.g. `https://www.yourdomain.com`; enables canonical tags, absolute OG image and `sitemap.xml` |
| `email`, `phone`, `phoneHref` | Shown in footer/contact when filled. `phoneHref` = `+15415551234` format |
| `instagramUrl`, `facebookUrl` | Footer social links when filled |
| `metaPixelId` | Meta Pixel ID (Events Manager). Empty = no pixel code at all |
| `formEndpoint` | URL the contact form POSTs to (see below). Empty = form shows "not connected" |

## Contact form + Meta Ads lead pipeline

Point Meta ad traffic at `contact.html` with UTM tags, e.g.
`contact.html?utm_source=facebook&utm_medium=paid&utm_campaign={{campaign.name}}&utm_content={{ad.name}}`
(the `{{…}}` parts are Meta's own URL macros: paste them as-is into the ad's URL parameters).

Flow:
1. `site.js` saves `utm_*`, `fbclid`, landing page and referrer to localStorage (30 days) on any page.
2. `contact-form.js` validates, then POSTs **multipart form data** to `formEndpoint` with fields:
   `name, business, email, phone, industry, city, services, budget, timeline, goal,
   preferred_contact, consent, event_id, submitted_at, utm_source, utm_medium, utm_campaign,
   utm_content, utm_term, fbclid, landing_page, referrer`.
   Works with Formspree, Basin, Zapier/Make webhooks, GoHighLevel/HubSpot form webhooks, etc.
   Any 2xx response counts as success.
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
  "category": "reels",                 // reels | brand | ads | events (labels in build.js CATEGORIES)
  "aspect": "vertical",                // vertical (9:16) | wide (16:9, spans 2 columns on desktop)
  "featured": true,                    // first 3 featured items show on the home page
  "client": "Business name",           // optional
  "description": "One line on the goal or result", // optional, only real results
  "type": "video",                     // video | embed | image
  "src": "videos/menu-reel.mp4",       // type video: file in public/videos/
  "poster": "images/menu-reel.webp",   // still frame shown before play (recommended)
  "embedUrl": "https://www.youtube-nocookie.com/embed/VIDEO_ID", // type embed (YouTube/Vimeo player URL)
  "image": "images/still.webp"         // type image
}
```

Remove `"placeholder": true` from an item once it has real media. Filter chips are
generated automatically from the categories in use.

Performance rules for media: MP4s are `preload="none"` (nothing downloads until play).
Keep each under ~8 MB (H.264, 1080×1920, ~4–6 Mbps), and always add a WebP poster (~100 KB).
Long videos belong on YouTube/Vimeo via `embed`, which loads the player only on click.

## Placeholders still to fill
- `site.config.json`: siteUrl, email, phone, social links, metaPixelId, formEndpoint
- `src/pages/about.html`: story paragraphs (wrapped in `.todo`, which draws a pink dashed outline;
  remove the class when done) and photo (`images/nick.webp`, 4:5; replace the `.photo-slot` div
  with the commented `<img>` markup)
- `src/data/portfolio.json`: real projects
- `src/pages/privacy.html`: review the starter policy, then remove its `.todo` line
- Hero reel: in `index.html` `.hero__visual`, replace the logo `<img>` with
  `<video autoplay muted loop playsinline preload="metadata" poster="images/hero.webp"><source src="videos/hero.mp4" type="video/mp4"></video>`
  (keep it under ~3 MB, 6–10 s)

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
