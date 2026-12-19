# BYB website

The official Boost Your Business website: one page, Arabic first with English, dark by default with a light mode.

Plain HTML, CSS and JavaScript. No build step. Hosted on GitHub Pages; the contact form saves into Supabase.

## Files

- `index.html`: the page
- `css/styles.css`: all styles (colors at the top)
- `js/config.js`: **the only file with settings** (WhatsApp, phone, Instagram, domain, Supabase keys, stats, videos)
- `js/i18n.js`: all text in Arabic and English
- `js/main.js`: language, theme, animations, FAQ, videos, contact form
- `assets/`: logo, images, videos (`assets/videos/*.webm`)
- `supabase/schema.sql`: run once in Supabase SQL Editor
- `404.html`, `robots.txt`, `sitemap.xml`: SEO and errors

## Before launch

1. Run `supabase/schema.sql` in Supabase, then put the project URL and the publishable (anon) key in `js/config.js`.
2. Change the example numbers in `STATS` in `js/config.js`.
3. Add the domain to `SITE_URL`, `robots.txt`, `sitemap.xml` and the `canonical` / `og:url` tags in `index.html`.
4. Add `assets/img/og-image.png` (1200×630) for link previews.
5. Swap the logo in `assets/byb-mark.svg` when the new logo is ready.

## Reading form messages

Supabase dashboard > Table Editor > `contact_submissions`. The website can only add messages, never read them.

## Never put in this repo

The Supabase service-role key or database password. The publishable (anon) key is safe: Row Level Security protects the data.
