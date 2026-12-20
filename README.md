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
assets/vendor/lenis.min.js  smooth-scroll library (MIT)
favicon*, icon-*.png, og-image.png, site.webmanifest, sitemap.xml, robots.txt
```

## Still to replace

The footer's LinkedIn, Instagram, GitHub and X links go to those sites' home pages. Replace them with your own profiles (find and replace in folder, because the footer is repeated in every page).

The portfolio projects are marked **Concept**. Replace them with real work when you have it.

## Quotation form

When a visitor submits, their own email app opens with the request filled in, addressed to dev.keynex@gmail.com, and they press send. They are also offered a WhatsApp button. The settings are on `<form id="contact-form">` in `contact.html`.

## Hosting

The site is published with GitHub Pages at https://keynex.lk. `CNAME` holds the domain and `.nojekyll` serves the files as they are: keep both.

## Editing content

Text is directly in each HTML file. Prices are in `packages.html`. If you change a package name or price, also update the matching entry in the `kx-form-data` block at the bottom of `contact.html` (it fills in the package summary on the form).

To add a page, copy an existing page, change its content and `<title>`, add it to the `LABELS` list near the top of `assets/js/main.js` (the name shown on the page-transition curtain), and add it to `sitemap.xml`.

## Needs an internet connection for

- Fonts (Google Fonts). Without them the site falls back to system fonts.
- The 3D logo on the home page (three.js from the jsDelivr CDN). Without it the flat logo is shown instead.

`404.html` uses links that start with `/`, so it works when the site sits at the root of a domain.
