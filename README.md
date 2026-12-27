# Murdoku Paper

A small, installable web app for keeping track of Murdoku puzzles. It uses plain HTML, CSS, and JavaScript, so it does not need a build step or a package install.

**Current version:** `0.0.12`  
**Live page:** [https://bodrul2112.github.io/Murdoku-Paper/](https://bodrul2112.github.io/Murdoku-Paper/)

For each update, increase the last version number by `0.0.1` and update the version badge in `index.html`, this README, and `CACHE_NAME` in `sw.js`. The cache name change prompts installed copies to refresh their cached files.

## Publish with GitHub Pages

1. Create a GitHub repository and upload the files in this folder, including `index.html`, `styles.css`, `app.js`, `manifest.webmanifest`, `sw.js`, `.nojekyll`, and the `icons` folder.
2. In the repository, open **Settings → Pages**.
3. Under **Build and deployment**, choose **Deploy from a branch**.
4. Select the `main` branch and the `/ (root)` folder, then save.
5. When GitHub Pages finishes publishing, open the site URL shown on that settings page. This project is published at [https://bodrul2112.github.io/Murdoku-Paper/](https://bodrul2112.github.io/Murdoku-Paper/).

This is a static site: GitHub Pages serves `index.html` directly, and no build workflow is required. Keep the files in their current relative paths so the app also works when hosted below a repository name. GitHub Pages sites are publicly reachable; puzzle state is stored in the browser on each device and is not sent to GitHub.

## Install on Android

Open the HTTPS Pages URL in Chrome on your phone, then use Chrome's menu and choose **Install app** or **Add to Home screen**. The app can be used offline after it has loaded once and its service worker has cached the app files.

## Preview locally

With Node.js installed, run:

```sh
node serve-local.js
```

Then open `http://localhost:8080` in a browser. The local server is only for previewing the files; GitHub Pages does not use it.

## Puzzle storage

The current grid is saved in the browser's local storage for the site's origin. On GitHub Pages, that means each browser/device has its own saved puzzle. Clearing the browser's site data or using a different browser may remove or not show that saved state.
