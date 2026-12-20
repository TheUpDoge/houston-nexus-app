# HOUSTON NEXUS: Echoes of the Singularity

A cyberpunk choose-your-own-adventure. Houston, 2089. This is the play test build.

**Play it:** https://theupdoge.github.io/houston-nexus-app/

Best on a phone, with the sound on. On an iPhone, turn silent mode off. Your place is saved in your browser.

By UpDoge. All rights reserved. 

Source repo: [TheUpDoge/houston-nexus](https://github.com/TheUpDoge/houston-nexus) (private).

## Dead Air playtest

Open index.html or serve the folder with `python -m http.server 8000`. Browser saves are local to the site and browser profile. A local playtest uses different storage from GitHub Pages.

- In the Wards, answer the phone under the bridge. Find 88.9 FM, hire dispatch or run to the ferry. Listen for Inez again at landfall.
- Take the bench route to Chapter 2 or wait until dawn at the safehouse. Midnight leads to shorter endings.
- Tap Show all for instant text. Tap Run log to review recent decisions and rewind one choice. Menu → Save sets a separate bookmark.
- Select a target in combat for single-target damage ranges including clean hits, armor and active buffs. “Drops target” means the lowest roll is enough.

## Checks

Run `node tests/damage.cjs` to check strike forecasts. Run `python tests/flow.py` with Python Playwright and Chromium installed. Set CHROMIUM to a browser executable to override Playwright’s default.

Run `python offline.py Houston-Nexus-Dead-Air.html` from this directory to package the whole game into a single browser file. Open that file directly in a full browser with JavaScript enabled. Keep using the same file path and browser profile to continue a local run.
