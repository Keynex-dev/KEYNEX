# KEYNEX website (static version, no Node.js)

Plain HTML, CSS and JavaScript. There is no build step, no `npm install`, and no server code.

## Open it

- **On your computer:** double-click `index.html`.
- **On the web:** upload everything in this folder to any static host (cPanel `public_html`, Netlify, Cloudflare Pages, GitHub Pages, S3 and so on). Keep the folder structure as it is.

## What's in the folder

```
index.html, services.html, portfolio.html, packages.html, about.html, contact.html, privacy.html
services/*.html           one page per service
portfolio/*.html          one page per project
404.html                  "page not found" (most hosts show it automatically)
assets/css/style.css      all styles
assets/js/main.js         page transitions, smooth scroll, reveals, menu, cursor, filters, package tabs, quote form
assets/js/logo-3d.js      3D logo on the home page
assets/vendor/lenis.min.js      smooth mouse-wheel scrolling (MIT licence)
assets/vendor/three-logo.min.js three.js r170, only the parts the 3D logo uses (MIT licence)
favicon*, icon-*.png, og-image.png, site.webmanifest, sitemap.xml, robots.txt
```

## Still to replace

The footer has WhatsApp, email and phone buttons. Social buttons were removed because they only led to the home pages of LinkedIn, Instagram, GitHub and X. When you have real profiles, copy one `<li>` in the footer's `round-links` list and change its link, label and icon. The footer is repeated in every page, so use "find and replace in folder".

The portfolio projects are marked **Concept**. Replace them with real work when you have it.

## Quotation form

When a visitor submits, their own email app opens with the request filled in, addressed to dev.keynex@gmail.com, and they press send. If no email app opens, the same request can go by WhatsApp, by Gmail in the browser (computers) or be copied. Very long messages are copied for the visitor to paste, because email links have a length limit. No form service is involved. The settings are on `<form id="contact-form">` in `contact.html`.

## Hosting

The site is published with GitHub Pages at https://keynex.lk, from the `main` branch of https://github.com/Keynex-dev/KEYNEX. Every push to `main` goes live in about a minute. `CNAME` holds the domain and `.nojekyll` serves the files as they are: keep both.

## Editing content

Text is directly in each HTML file. Prices are in `packages.html`. If you change a package name or price, also update the matching entry in the `kx-form-data` block at the bottom of `contact.html` (it fills in the package summary on the form).

If you change `style.css`, `main.js` or `logo-3d.js`, also change the date in `?v=20261223` in every page (find and replace in folder). It makes returning visitors' browsers fetch the new file.

To add a page, copy an existing page, change its content and `<title>`, add it to the `LABELS` list near the top of `assets/js/main.js` (the name shown on the page-transition curtain), and add it to `sitemap.xml`.

## Loaded from other sites

Only the fonts (Google Fonts). Without them the site uses the device's own fonts. Everything else is in this folder. Where 3D graphics aren't available, the home page shows the flat logo.

`404.html` uses links that start with `/`, so it works when the site sits at the root of a domain.
