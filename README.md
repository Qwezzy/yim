# YIM website (2026)

Static site for Yakha Ikusasa Manje Health Development Centre. No Bootstrap. No jQuery. Header/footer injected by `js/main.js`.

## Brand
- **Official logo:** five-people circle lockup.
- Light version: `assets/logo-light.svg`
- Dark version: `assets/logo-dark.svg`
- Favicon: `assets/logo.svg`
- Light and dark marks are also embedded as SVG data URIs in `js/logos.js` so they render even without external image requests.
- Palette: green `#2f9e3a`, gold `#f0c400`, blue `#1d4ed8`, red `#e11d2a`, ink `#161616`.

## Pages
`index.html` `about.html` `programmes.html` `impact.html` `gallery.html` `team.html` `events.html` `donate.html` `contact.html` `404.html`

## Donations & Contact
- `donate.html` posts once-off and monthly recurring (`subscription_type=1`, `frequency=3`) gifts to PayFast, plus one-click EFT copy buttons. Edit `js/config.js` to switch out of sandbox mode, add your live bank account, and optionally configure `notifyUrl` pointing to `php/payfast-itn.php`.
- `contact.html` posts JSON to `php/form-process.php` with honeypot spam filtering and header-injection protection, and falls back to a pre-filled email link on static-only hosts.

## Scripts
- `npm run dev` — serve the site locally on `http://127.0.0.1:4173`
- `npm run build` — build a clean production bundle into `dist/`
- `npm test` — validate HTML links/assets, PayFast payload logic, hosting configs, and PHP syntax
