# Motorform

An automotive-inspired 3D model explorer: search a vehicle, select a creator-made replica, and scroll to reveal and orbit it. Built with HTML, CSS, JavaScript, and the Sketchfab public Data and Viewer APIs. No build step or API key is required.

## Run locally

Serve this directory with any static HTTP server, for example `python3 -m http.server 4173`, then visit http://localhost:4173.

## Published website

Live: https://mrrishit909.github.io/motorform/

Source: https://github.com/mrrishit909/mrrishit909.github.io/tree/main/motorform

Published as an isolated folder in the existing GitHub Pages repository. Updates to that folder use the repository’s existing Pages deployment.

## Publish as a standalone repository

Push this folder to a GitHub repository's `main` branch. In **Settings → Pages → Build and deployment**, choose **GitHub Actions**. The included workflow publishes only index.html, style.css, and app.js.

## What it does

- Searches arbitrary vehicle names in Sketchfab's public model library.
- Shows matching thumbnails and creator attribution, with explicit selection.
- Lazily opens the selected interactive model and reveals it as the page scrolls.
- Uses the Viewer API to orbit the camera with scroll progress.
- Offers manual drag/zoom, camera reset, retry/error states, responsive layouts, and reduced-motion support.

## Accuracy and availability

This is a library-backed model explorer, not text-to-3D generation. It cannot guarantee a replica exists for every input, or verify creator geometry against manufacturer measurements. Users choose the appropriate make, model, and variant from results. The app embeds models through Sketchfab's official viewer, retains attribution, and does not download, redistribute, or relicense model files. Models, thumbnails, search, fonts, and the viewer require internet access; external services may be unavailable or rate-limited. No API credentials are stored.

API documentation: https://sketchfab.com/developers/data-api/v3 and https://sketchfab.com/developers/viewer

## Verification

Browser smoke checks cover live search, viewer readiness, full scroll reveal, manual controls, empty results, rate limits, mobile overflow, and reduced motion. Run `PLAYWRIGHT_MODULE=/path/to/playwright node smoke-test.cjs` while serving locally. Optional WebMCP registration is feature-detected; a native WebMCP browser was unavailable for validation.
