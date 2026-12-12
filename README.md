# shyakdas.github.io

Site root for `https://shyakdas.github.io`. It serves the app link association files for
Picmorrow, which GitHub Pages can't publish from the project site under `/Picmorrow-Photo-Tasks/`:

- `.well-known/assetlinks.json` (Android App Links)
- `.well-known/apple-app-site-association` (iOS Universal Links)

`.nojekyll` keeps Jekyll from dropping the `.well-known` folder. The templates and steps live in
[Picmorrow-Photo-Tasks/docs/web-links](https://github.com/shyakdas/Picmorrow-Photo-Tasks/tree/main/docs/web-links).

## App website

The site at `https://shyakdas.github.io` presents Picmorrow (`/picmorrow/`) and MoneyTrack (`/moneytrack/`).
It is plain HTML and CSS with no build step: `index.html`, `picmorrow/index.html`, `moneytrack/index.html`
and `assets/` (shared `site.css`, store screenshots, icons and promo videos). MoneyTrack's privacy policy
stays at `/moneytrack-expense-tracker/privacy-policy.html`, served from that repo's own Pages.
