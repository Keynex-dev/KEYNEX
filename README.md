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

## Before going live

Replace these placeholders. Use your editor's **find and replace in folder**, because the header and footer are repeated in every page:

| Placeholder | What it is |
| --- | --- |
| `+00 000 000 0000` and `tel:+000000000000` | phone number |
| `000000000000` (in `wa.me/` links and `data-whatsapp`) | WhatsApp number, digits only, international format |
| `City, Country` and `City%2C%20Country` | address |
| `https://keynex.example` | your real domain (canonical links, social previews, sitemap, robots.txt) |
| social links in the footer | LinkedIn, Instagram, GitHub, X |

The portfolio projects are marked **Concept**. Replace them with real work when you have it.

## Quotation form

The form is set up in `contact.html` (see the comment above `<form id="contact-form">`).

- **As set up now:** enquiries are sent automatically, in the background, to dev.keynex@gmail.com through [FormSubmit](https://formsubmit.co) (free, no account). The visitor just sees "Thank you".
- **One-time activation:** the very first enquiry makes FormSubmit send an "Activate form" email to dev.keynex@gmail.com. Click the link in it; enquiries arriving after that are delivered. Do this from the live website (FormSubmit doesn't accept submissions from a page opened as a file on your computer). Check the spam folder if the activation email doesn't show up.
- **Replying:** each enquiry email's reply-to is the customer's address, so pressing Reply in Gmail answers them directly.
- **To use another service** (for example Formspree), paste its URL into `data-endpoint`. If it needs an access key (for example Web3Forms), add it inside the form as `<input type="hidden" name="access_key" value="...">`; hidden inputs are sent along with the enquiry.
- **To go back to opening the visitor's email app**, set `data-endpoint=""`.

## Editing content

Text is directly in each HTML file. Prices are in `packages.html`. If you change a package name or price, also update the matching entry in the `kx-form-data` block at the bottom of `contact.html` (it fills in the package summary on the form).

To add a page, copy an existing page, change its content and `<title>`, add it to the `LABELS` list near the top of `assets/js/main.js` (the name shown on the page-transition curtain), and add it to `sitemap.xml`.

## Needs an internet connection for

- Fonts (Google Fonts). Without them the site falls back to system fonts.
- The 3D logo on the home page (three.js from the jsDelivr CDN). Without it the flat logo is shown instead.

`404.html` uses links that start with `/`, so it works when the site sits at the root of a domain.
