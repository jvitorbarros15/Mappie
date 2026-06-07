# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Running the app

No build step. Serve `index.html` with any static file server:

```
npx serve .
# or
python -m http.server 8080
```

Opening `index.html` directly as `file://` will fail due to ES module CORS restrictions.

## Architecture

Vanilla JS single-page app. All scripts load as ES modules via `<script type="module" defer>`.

**File roles:**
- `firebase.js` — initializes Firebase app, exports `auth`, `db`, `provider`
- `login.js` — auth UI: email/password login, registration, Google OAuth, logout, `updateUI(user)`
- `script.js` — game logic: map init (Leaflet), country data fetch, scoring, countdown
- `styles.css` — all styling, including map blur/unblur state

**External dependencies (CDN only, no bundler):**
- Firebase JS SDK `10.7.0` via `gstatic.com`
- Leaflet via `unpkg.com`
- SweetAlert2 via `jsdelivr.net`
- Country data from `restcountries.com/v3.1/all`

The `node_modules/firebase` package is **not used at runtime** — Firebase is loaded from CDN in `firebase.js`. The `package.json` dependency is vestigial.

**Auth flow:** Both `login.js` and `script.js` call `auth.onAuthStateChanged` independently. `login.js` owns the UI visibility toggle; `script.js` uses it to load Firestore scores and set `currentUser`.

**Firestore usage:** `script.js` uses legacy compat-style syntax (`db.collection().doc().get()`) even though `firebase.js` imports from the modular SDK. If adding Firestore writes (e.g. saving scores), use the modular API (`doc`, `getDoc`, `setDoc` from `firebase/firestore`) or switch `db` to the compat export.

**Scoring:** Distance-based tiers (100 / 500 / 1500 / 3000 km), streak multiplier activates at streak ≥ 3 (`onFire = true`), 5-second auto-advance countdown after each guess.
