# shyakdas.github.io

Site root for `https://shyakdas.github.io`. It serves the app link association files for
Picmorrow, which GitHub Pages can't publish from the project site under `/Picmorrow-Photo-Tasks/`:

- `.well-known/assetlinks.json` (Android App Links)
- `.well-known/apple-app-site-association` (iOS Universal Links)

`.nojekyll` keeps Jekyll from dropping the `.well-known` folder. The templates and steps live in
[Picmorrow-Photo-Tasks/docs/web-links](https://github.com/shyakdas/Picmorrow-Photo-Tasks/tree/main/docs/web-links).

## App website

The site at `https://shyakdas.github.io` presents Picmorrow (`/picmorrow/`), MoneyTrack (`/moneytrack/`) and
Bageecha (`/bageecha/`), and the games Gully Fielding (`/gully-fielding/`) and Power Cut (`/power-cut/`). It is plain HTML, CSS and JavaScript with no build step:

- `index.html` and one `index.html` per project folder
- `assets/main.css` and `assets/main.js`: the look, the five doors and the two small games on the home page
- `assets/journey.js`: the cartoon in the Experience section. Each joke is the `data-joke` of a job in `index.html`
- `assets/screens/`: real app screens. The other pictures and videos are in one folder per project

Every page loads the CSS and JavaScript with `?v=...`. **Change that value on every page when you change one of those
files**, or returning visitors get the old styles with the new page. Each project has its own colour in `main.css`
(`--pm`, `--mt`, `--bq`, `--gf`, `--pc`). The typeface is Anek Latin (SIL Open Font License, in `assets/fonts/`).

`assets/site.css` and `assets/motion.js` are older styles, still used by `/releases/` and the MoneyTrack `open/` pages,
so leave them in place. MoneyTrack's privacy policy
stays at `/moneytrack-expense-tracker/privacy-policy.html` and Bageecha's at `/Bageecha/privacy-policy.html`,
served from those repos' own Pages.

## Release hub

This repo also holds the release setup shared by every Android app of shyakdas:

- `.github/workflows/android-release.yml`: the reusable release workflow. Each app repo has a small
  `deploy.yml` ("Deploy to Google Play") that calls it with the app's package name and Gradle task.
  Release cut makes `release/X.Y` from `main` with the version, notes and release PR, and runs the
  app's Regression workflow, without building or uploading anything.
  Closed testing cuts `release/X.Y` from `main`, runs the app's Regression workflow, builds the
  signed bundle, uploads it to the closed testing track, tags `vX.Y.Z` and writes a GitHub Release.
  Production waits for approval in the app repo's `production` environment, then promotes the build
  that is in closed testing to production.
- `.github/scripts/play_publisher.py`: the small Google Play API helper it uses (next free
  versionCode, promote to production).
- `.github/deployers.txt`: GitHub usernames allowed to deploy. Add or remove a line to change it.
- `releases/`: the unlisted dashboard at `/releases/` (noindex, kept out of `robots.txt`, not linked
  from other pages). It reads only GitHub's public API, so it holds no keys. `releases/seed.json` has
  the releases made before the pipeline.
  Each app card shows the current release (the newest `release/X.Y` branch) as five steps: branch
  cut, Regression, closed testing, release PR merged and production, with a link for each.
  With no token its buttons open each app's Run workflow page. With a fine-grained GitHub token
  pasted into its "Run from this page" panel (Actions: Read and write on the app repos), the buttons
  start the runs themselves and the page follows them live. The token stays in that browser's
  localStorage and goes only to api.github.com; the page's Content-Security-Policy allows no other
  host and no inline script, and its code is in `releases/app.js` and `releases/releases.css`.

### Add a new app

1. Copy `deploy.yml` from MoneyTrack into the new repo's `.github/workflows/` and change the
   `with:` values (name, package, Gradle task, bundle path). The app must read `-PversionCode` and
   `-PversionName` in its `build.gradle.kts`, and its first upload must be done by hand in Play Console.
2. Add the repo secrets: `PLAY_SERVICE_ACCOUNT_JSON` (the same key for every app) and the app's own
   `RELEASE_KEYSTORE_BASE64`, `RELEASE_KEYSTORE_PASSWORD`, `RELEASE_KEY_ALIAS`, `RELEASE_KEY_PASSWORD`.
3. Create the `production` environment with yourself as required reviewer.
4. Add the `play-app` topic to the repo. It then shows up on `/releases/`.
