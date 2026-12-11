# shyakdas.github.io

Site root for `https://shyakdas.github.io`. It serves the app link association files for
Picmorrow, which GitHub Pages can't publish from the project site under `/Picmorrow-Photo-Tasks/`:

- `.well-known/assetlinks.json` (Android App Links)
- `.well-known/apple-app-site-association` (iOS Universal Links)

`.nojekyll` keeps Jekyll from dropping the `.well-known` folder. The templates and steps live in
[Picmorrow-Photo-Tasks/docs/web-links](https://github.com/shyakdas/Picmorrow-Photo-Tasks/tree/main/docs/web-links).
