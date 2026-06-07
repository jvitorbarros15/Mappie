# Mappie Redesign — Design Spec
**Date:** 2026-06-07  
**Status:** Approved

---

## Overview

Mappie is a browser-based geography guessing game. The redesign changes the core mechanic from "place a pin on the country" to "identify the country a pin is already placed in", adds a 10-round game structure, modularizes the codebase, and introduces dual global leaderboards.

---

## Game Flow

Each game consists of 10 rounds, no repeat countries.

**Each round:**
1. Blank map (land/water only, no borders, no labels) displays with a pin dropped at the target country's centroid (`latlng` from restcountries API)
2. Player types the country name — autocomplete list assists, handles common aliases (e.g. "USA" → "United States", "UK" → "United Kingdom")
3. Player submits guess
4. Reveal: correct country name + flag shown, correct centroid marked on map, distance between guessed country centroid and correct country centroid displayed
5. 3-second pause → next round automatically
6. After round 10: game-over screen

**Game-over screen shows:**
- Total score for the game
- Per-round breakdown (country, guess, points earned, correct/wrong)
- Player's position on both leaderboards
- Personal best comparison

---

## Scoring

| Condition | Points |
|---|---|
| Exact correct match | 1000 |
| Wrong guess | `max(0, 1000 - distance_km / 10)` |
| 3+ correct streak active | × 1.5 multiplier |

- Distance = km between guessed country centroid and correct country centroid (from restcountries `latlng` data)
- Maximum possible score per game: 10,000 pts (all exact, streak active from round 3)

**Rank tiers** (based on best single-game score):

| Tier | Score Range |
|---|---|
| Explorer | 0 – 1,999 |
| Navigator | 2,000 – 4,999 |
| Cartographer | 5,000 – 7,999 |
| Geographer | 8,000 – 10,000 |

---

## Module Architecture

```
index.html          — static markup, loads all modules as type="module"
firebase.js         — init Firebase app, export auth / db / provider (modular SDK)
login.js            — auth UI, onAuthStateChanged → show/hide game container
game.js             — round state machine, country pool, scoring logic, game-end trigger
map.js              — Leaflet init, pin drop at country point, reveal animation
ui.js               — DOM updates, autocomplete input, round counter, result display
leaderboard.js      — Firestore read/write for both leaderboard collections
styles.css          — all styling
```

**Separation rules:**
- `game.js` owns all mutable state: `currentRound`, `score`, `streak`, `onFire`, `countries[]`, `usedCountries[]`
- `game.js` calls exported functions from `map.js` and `ui.js` — no direct DOM access in game logic
- `leaderboard.js` only touches Firestore, called by `game.js` at game end
- All Firestore calls use the modular SDK (`doc`, `getDoc`, `setDoc`, `updateDoc`, `query`, `orderBy`, `limit` from `firebase/firestore`)

---

## Firestore Data Model

```
users/{uid}
  displayName: string
  email: string
  cumulativeScore: number
  gamesPlayed: number
  bestScore: number
  rank: string           // tier name

games/{gameId}           // auto-ID
  uid: string
  score: number
  rounds: Array<{
    country: string,
    guess: string,
    pointsEarned: number,
    correct: boolean,
    distanceKm: number
  }>
  timestamp: Timestamp

leaderboard_best/{uid}   // keyed by uid — one entry per player
  displayName: string
  bestScore: number
  rank: string
  timestamp: Timestamp

leaderboard_cumulative/{uid}
  displayName: string
  totalScore: number
  gamesPlayed: number
```

Both leaderboard collections are **upserted** at game end (only update `leaderboard_best` if new score > current best). Queried top-10 ordered by score descending.

---

## Leaderboard UI

Two tabs on a leaderboard panel, accessible via button during game (non-interrupting):

**Best Game tab** — top 10 single-game scores
- Columns: rank position, player name, score, tier badge

**All Time tab** — top 10 cumulative scores
- Columns: rank position, player name, total pts, games played

- Player's own row highlighted even if outside top 10
- Refreshes at game-end and on tab switch

---

## Map Tiles

Use CartoDB light_nolabels (already in use):
```
https://{s}.basemaps.cartocdn.com/light_nolabels/{z}/{x}/{y}{r}.png
```
No country labels, minimal border rendering. Pin placed at country `latlng` centroid from restcountries API. The centroid is also used as the "correct location" for distance scoring when the player guesses wrong.

---

## Bugs Fixed in This Redesign

1. **Firestore compat/modular mismatch** — `script.js` uses `db.collection().doc()` (compat syntax) but `firebase.js` exports a modular `getFirestore()` instance. All Firestore calls rewritten to modular API.
2. **Score never saved** — current code loads score from Firestore but never writes it back after a guess.
3. **No game-end condition** — current game is infinite with no round limit.
4. **`logout()` assigned to `window`** — should be a proper event listener.

---

## Out of Scope

- Mobile-optimized layout (can be added later)
- Sound effects / animations beyond reveal
- Multiplayer / real-time rooms
- Custom country sets / difficulty modes
