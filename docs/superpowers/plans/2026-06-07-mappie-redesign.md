# Mappie Redesign Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Rebuild Mappie as a 10-round geography game where players identify a country from a pin on a blank map, with distance-based scoring, streaks, and dual global leaderboards.

**Architecture:** No bundler, vanilla ES modules loaded via `<script type="module">`. Firebase loaded from CDN (`gstatic.com/firebasejs/10.7.0`). Leaflet from unpkg CDN. Split into `game.js` (state), `map.js` (Leaflet), `ui.js` (DOM), `leaderboard.js` (Firestore). `game.js` owns all mutable state and orchestrates the others.

**Tech Stack:** Vanilla JS ES modules, Leaflet.js, Firebase Auth + Firestore (modular SDK v10 via CDN), SweetAlert2, restcountries.com API.

---

## File Map

| File | Action | Responsibility |
|---|---|---|
| `index.html` | Modify | New markup: start screen, play screen, HUD, guess input, result, game-over sections |
| `firebase.js` | Keep | Firebase init, exports `auth`, `db`, `provider` |
| `login.js` | Modify | Fix modular auth API, fix logout global → event listener |
| `map.js` | Create | Leaflet init, pin drop, popup reveal, clear |
| `ui.js` | Create | All DOM updates: round counter, autocomplete, result, game-over, leaderboard tabs |
| `leaderboard.js` | Create | Firestore reads/writes for both leaderboard collections |
| `game.js` | Create | State machine: round loop, scoring, haversine, aliases, endGame |
| `styles.css` | Modify | HUD, guess input, result, game-over, rank badges, leaderboard tables |
| `script.js` | Delete | Replaced entirely by the four new modules |

---

## Task 1: Update index.html with new markup

**Files:**
- Modify: `index.html`

- [ ] **Step 1: Replace index.html with new structure**

```html
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0"/>
  <title>Mappie</title>
  <link rel="stylesheet" href="https://unpkg.com/leaflet/dist/leaflet.css" />
  <link rel="stylesheet" href="styles.css" />
  <script src="firebase.js" type="module" defer></script>
  <script src="login.js" type="module" defer></script>
  <script src="game.js" type="module" defer></script>
  <script src="https://cdn.jsdelivr.net/npm/sweetalert2@11"></script>
</head>
<body>
  <div id="auth-container">
    <h2>Mappie</h2>
    <input type="email" id="login-email" placeholder="Email" />
    <input type="password" id="login-password" placeholder="Password" />
    <button id="login-btn">Login</button>
    <button id="google-login-btn">Login with Google</button>
    <p>No account? <a href="#" id="signup-link">Sign up</a></p>
  </div>

  <div id="signup-container" style="display:none;">
    <h2>Sign Up</h2>
    <input type="email" id="signup-email" placeholder="Email" />
    <input type="password" id="signup-password" placeholder="Password" />
    <button id="register-btn">Create Account</button>
    <p>Have an account? <a href="#" id="login-link">Log in</a></p>
  </div>

  <div id="profile-container" style="display:none;">
    <span id="user-email"></span>
    <button id="logout-btn">Logout</button>
  </div>

  <div id="game-container" style="display:none;">
    <div id="start-screen">
      <h1>Mappie</h1>
      <p class="start-subtitle">A pin appears on the map. Name the country.</p>
      <button id="start-game-btn">Start Game</button>
    </div>

    <div id="play-screen" style="display:none;">
      <div id="hud">
        <span id="round-counter">Round 1 / 10</span>
        <span id="score-display">Score: 0</span>
      </div>

      <div id="guess-map"></div>

      <div id="guess-section">
        <input
          type="text"
          id="guess-input"
          list="country-suggestions"
          placeholder="Type a country name…"
          autocomplete="off"
        />
        <datalist id="country-suggestions"></datalist>
        <button id="submit-btn">Submit Guess</button>
      </div>

      <div id="result-section" style="display:none;"></div>
      <div id="game-over-section" style="display:none;"></div>
    </div>
  </div>

  <script src="https://unpkg.com/leaflet/dist/leaflet.js"></script>
</body>
</html>
```

- [ ] **Step 2: Verify in browser**

Serve with `npx serve .` and open `http://localhost:3000`. Auth form renders. No JS errors in console.

- [ ] **Step 3: Commit**

```bash
git add index.html
git commit -m "Update index.html with new game markup structure"
```

---

## Task 2: Fix login.js

**Files:**
- Modify: `login.js`

Fixes: modular auth API (`auth.onAuthStateChanged` → `onAuthStateChanged(auth, …)`, `auth.signOut()` → `signOut(auth)`), remove `window.logout`, wire logout to `#logout-btn`, update `updateUI` for new DOM structure.

- [ ] **Step 1: Rewrite login.js**

```js
import { auth, provider } from "./firebase.js";
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  onAuthStateChanged,
} from "https://www.gstatic.com/firebasejs/10.7.0/firebase-auth.js";

document.addEventListener("DOMContentLoaded", function () {
  document.getElementById("login-btn").addEventListener("click", async () => {
    const email = document.getElementById("login-email").value;
    const password = document.getElementById("login-password").value;
    try {
      const { user } = await signInWithEmailAndPassword(auth, email, password);
      Swal.fire("Success", "Logged in!", "success");
      updateUI(user);
    } catch (err) {
      Swal.fire("Error", err.message, "error");
    }
  });

  document.getElementById("register-btn").addEventListener("click", async () => {
    const email = document.getElementById("signup-email").value;
    const password = document.getElementById("signup-password").value;
    try {
      const { user } = await createUserWithEmailAndPassword(auth, email, password);
      Swal.fire("Success", "Account created!", "success");
      updateUI(user);
    } catch (err) {
      Swal.fire("Error", err.message, "error");
    }
  });

  document.getElementById("google-login-btn").addEventListener("click", async () => {
    try {
      const { user } = await signInWithPopup(auth, provider);
      Swal.fire("Success", "Logged in with Google!", "success");
      updateUI(user);
    } catch (err) {
      Swal.fire("Error", err.message, "error");
    }
  });

  document.getElementById("logout-btn").addEventListener("click", async () => {
    try {
      await signOut(auth);
      Swal.fire("Success", "Logged out!", "success");
      updateUI(null);
    } catch (err) {
      Swal.fire("Error", err.message, "error");
    }
  });

  document.getElementById("signup-link").addEventListener("click", (e) => {
    e.preventDefault();
    document.getElementById("auth-container").style.display = "none";
    document.getElementById("signup-container").style.display = "flex";
  });

  document.getElementById("login-link").addEventListener("click", (e) => {
    e.preventDefault();
    document.getElementById("signup-container").style.display = "none";
    document.getElementById("auth-container").style.display = "flex";
  });

  onAuthStateChanged(auth, (user) => updateUI(user));
});

function updateUI(user) {
  if (user) {
    document.getElementById("auth-container").style.display = "none";
    document.getElementById("signup-container").style.display = "none";
    document.getElementById("profile-container").style.display = "flex";
    document.getElementById("game-container").style.display = "block";
    document.getElementById("user-email").innerText = user.email;
    document.getElementById("start-screen").style.display = "block";
    document.getElementById("play-screen").style.display = "none";
  } else {
    document.getElementById("auth-container").style.display = "flex";
    document.getElementById("signup-container").style.display = "none";
    document.getElementById("profile-container").style.display = "none";
    document.getElementById("game-container").style.display = "none";
  }
}
```

- [ ] **Step 2: Verify in browser**

Login, logout, Google login all work. On login, start-screen visible inside game-container. No `window.logout` in console.

- [ ] **Step 3: Commit**

```bash
git add login.js
git commit -m "Fix login.js modular auth API and logout event listener"
```

---

## Task 3: Create map.js

**Files:**
- Create: `map.js`

- [ ] **Step 1: Create map.js**

```js
let map = null;
let pinMarker = null;

export function initMap() {
  if (map) return;
  map = L.map("guess-map").setView([20, 0], 2);
  L.tileLayer("https://{s}.basemaps.cartocdn.com/light_nolabels/{z}/{x}/{y}{r}.png", {
    attribution: '&copy; <a href="https://www.carto.com/">CARTO</a>',
    maxZoom: 18,
  }).addTo(map);
}

export function dropPin(latlng) {
  if (pinMarker) {
    map.removeLayer(pinMarker);
  }
  pinMarker = L.marker(latlng).addTo(map);
  map.setView(latlng, 3);
}

export function revealPin(countryName, flagUrl) {
  if (!pinMarker) return;
  pinMarker
    .bindPopup(
      `<div class="map-popup"><img src="${flagUrl}" alt="${countryName}" /><strong>${countryName}</strong></div>`
    )
    .openPopup();
  map.setView(pinMarker.getLatLng(), 3);
}

export function clearMap() {
  if (pinMarker) {
    map.removeLayer(pinMarker);
    pinMarker = null;
  }
  map.closePopup();
  map.setView([20, 0], 2);
}
```

- [ ] **Step 2: Verify (manual)**

Temporarily add to `game.js` (not created yet — skip until Task 5). Note: full verification happens in Task 5.

- [ ] **Step 3: Commit**

```bash
git add map.js
git commit -m "Add map.js Leaflet wrapper"
```

---

## Task 4: Create leaderboard.js

**Files:**
- Create: `leaderboard.js`

- [ ] **Step 1: Create leaderboard.js**

```js
import { db } from "./firebase.js";
import {
  doc,
  getDoc,
  setDoc,
  collection,
  addDoc,
  getDocs,
  query,
  orderBy,
  limit,
  serverTimestamp,
} from "https://www.gstatic.com/firebasejs/10.7.0/firebase-firestore.js";

function getRank(score) {
  if (score >= 8000) return "Geographer";
  if (score >= 5000) return "Cartographer";
  if (score >= 2000) return "Navigator";
  return "Explorer";
}

export async function saveGameResult(uid, displayName, gameScore, rounds) {
  await addDoc(collection(db, "games"), {
    uid,
    score: gameScore,
    rounds,
    timestamp: serverTimestamp(),
  });

  const userRef = doc(db, "users", uid);
  const userSnap = await getDoc(userRef);
  const prev = userSnap.exists() ? userSnap.data() : {};

  const newBest = Math.max(prev.bestScore || 0, gameScore);
  const newCumul = (prev.cumulativeScore || 0) + gameScore;
  const newGames = (prev.gamesPlayed || 0) + 1;

  await setDoc(
    userRef,
    {
      displayName,
      bestScore: newBest,
      cumulativeScore: newCumul,
      gamesPlayed: newGames,
      rank: getRank(newBest),
    },
    { merge: true }
  );

  if (gameScore >= (prev.bestScore || 0)) {
    await setDoc(doc(db, "leaderboard_best", uid), {
      uid,
      displayName,
      bestScore: gameScore,
      rank: getRank(gameScore),
      timestamp: serverTimestamp(),
    });
  }

  await setDoc(doc(db, "leaderboard_cumulative", uid), {
    uid,
    displayName,
    totalScore: newCumul,
    gamesPlayed: newGames,
  });
}

export async function fetchTopBestScores() {
  const q = query(
    collection(db, "leaderboard_best"),
    orderBy("bestScore", "desc"),
    limit(10)
  );
  const snap = await getDocs(q);
  return snap.docs.map((d) => d.data());
}

export async function fetchTopCumulativeScores() {
  const q = query(
    collection(db, "leaderboard_cumulative"),
    orderBy("totalScore", "desc"),
    limit(10)
  );
  const snap = await getDocs(q);
  return snap.docs.map((d) => d.data());
}
```

- [ ] **Step 2: Commit**

```bash
git add leaderboard.js
git commit -m "Add leaderboard.js Firestore read/write module"
```

---

## Task 5: Create ui.js

**Files:**
- Create: `ui.js`

- [ ] **Step 1: Create ui.js**

```js
function getRank(score) {
  if (score >= 8000) return "Geographer";
  if (score >= 5000) return "Cartographer";
  if (score >= 2000) return "Navigator";
  return "Explorer";
}

export function renderRoundCounter(round, total, score, onFire) {
  document.getElementById("round-counter").textContent = `Round ${round} / ${total}`;
  document.getElementById("score-display").textContent =
    `Score: ${score.toLocaleString()}` + (onFire ? "  🔥 ON FIRE!" : "");
}

export function renderGuessInput(countries) {
  const datalist = document.getElementById("country-suggestions");
  datalist.innerHTML = "";
  countries.forEach((c) => {
    const opt = document.createElement("option");
    opt.value = c.name;
    datalist.appendChild(opt);
  });

  const input = document.getElementById("guess-input");
  input.value = "";
  input.disabled = false;
  document.getElementById("submit-btn").disabled = false;

  document.getElementById("guess-section").style.display = "flex";
  document.getElementById("result-section").style.display = "none";
  document.getElementById("game-over-section").style.display = "none";

  input.focus();
}

export function setSubmitHandler(handler) {
  const oldBtn = document.getElementById("submit-btn");
  const oldInput = document.getElementById("guess-input");

  const newBtn = oldBtn.cloneNode(true);
  oldBtn.parentNode.replaceChild(newBtn, oldBtn);
  const newInput = oldInput.cloneNode(true);
  oldInput.parentNode.replaceChild(newInput, oldInput);

  function submit() {
    const val = newInput.value.trim();
    if (!val) return;
    newInput.disabled = true;
    newBtn.disabled = true;
    handler(val);
  }

  newBtn.addEventListener("click", submit);
  newInput.addEventListener("keydown", (e) => {
    if (e.key === "Enter") submit();
  });
}

export function renderResult({ correct, distanceKm, pointsEarned, country, streak, onFire }) {
  document.getElementById("guess-section").style.display = "none";
  const el = document.getElementById("result-section");
  el.style.display = "block";

  const streakMsg = onFire
    ? `<span class="fire-badge">🔥 ON FIRE! ×1.5 (Streak: ${streak})</span>`
    : streak > 1
    ? `<span class="streak-badge">Streak: ${streak}</span>`
    : "";

  el.innerHTML = correct
    ? `<div class="result-card result-correct">
        <p class="result-verdict">✅ Correct!</p>
        <img src="${country.flag}" class="result-flag" alt="${country.name}" />
        <p class="result-country">${country.name}</p>
        <p class="result-points">+${pointsEarned.toLocaleString()} pts ${streakMsg}</p>
       </div>`
    : `<div class="result-card result-wrong">
        <p class="result-verdict">❌ Wrong</p>
        <img src="${country.flag}" class="result-flag" alt="${country.name}" />
        <p class="result-country">${country.name}</p>
        <p class="result-distance">~${distanceKm.toLocaleString()} km away</p>
        <p class="result-points">+${pointsEarned.toLocaleString()} pts</p>
       </div>`;
}

export function renderGameOver({ score, roundResults, bestScores, cumulScores, uid, onPlayAgain }) {
  document.getElementById("guess-section").style.display = "none";
  document.getElementById("result-section").style.display = "none";
  const el = document.getElementById("game-over-section");
  el.style.display = "block";

  const rank = getRank(score);

  const rows = roundResults
    .map(
      (r, i) => `
    <tr class="${r.correct ? "row-correct" : "row-wrong"}">
      <td>${i + 1}</td>
      <td>${r.country}</td>
      <td>${r.guess || "—"}</td>
      <td>${r.correct ? "✅" : `❌ ~${r.distanceKm.toLocaleString()} km`}</td>
      <td>+${r.pointsEarned.toLocaleString()}</td>
    </tr>`
    )
    .join("");

  el.innerHTML = `
    <div class="game-over-header">
      <h2>Game Over</h2>
      <p class="final-score">${score.toLocaleString()} pts</p>
      <span class="rank-badge rank-${rank.toLowerCase()}">${rank}</span>
    </div>
    <table class="rounds-table">
      <thead><tr><th>#</th><th>Country</th><th>Your Guess</th><th>Result</th><th>Pts</th></tr></thead>
      <tbody>${rows}</tbody>
    </table>
    <div class="leaderboard-panel">
      <div class="tabs">
        <button class="tab-btn active" data-tab="best">Best Game</button>
        <button class="tab-btn" data-tab="cumul">All Time</button>
      </div>
      <div id="tab-best" class="tab-content">${buildLeaderboardTable(bestScores, uid, "bestScore", "Score")}</div>
      <div id="tab-cumul" class="tab-content" style="display:none">${buildLeaderboardTable(cumulScores, uid, "totalScore", "Total Pts")}</div>
    </div>
    <button id="play-again-btn">Play Again</button>
  `;

  el.querySelectorAll(".tab-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      el.querySelectorAll(".tab-btn").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      document.getElementById("tab-best").style.display = btn.dataset.tab === "best" ? "block" : "none";
      document.getElementById("tab-cumul").style.display = btn.dataset.tab === "cumul" ? "block" : "none";
    });
  });

  document.getElementById("play-again-btn").addEventListener("click", onPlayAgain);
}

function buildLeaderboardTable(entries, uid, scoreKey, scoreLabel) {
  if (!entries || !entries.length) return "<p class='no-scores'>No scores yet.</p>";
  const rows = entries
    .map(
      (e, i) => `
    <tr class="${e.uid === uid ? "my-row" : ""}">
      <td>${i + 1}</td>
      <td>${e.displayName || "Anonymous"}</td>
      <td>${(e[scoreKey] || 0).toLocaleString()}</td>
      <td>${e.rank ? `<span class="rank-badge rank-${e.rank.toLowerCase()}">${e.rank}</span>` : ""}</td>
    </tr>`
    )
    .join("");
  return `<table class="leaderboard-table">
    <thead><tr><th>#</th><th>Player</th><th>${scoreLabel}</th><th>Rank</th></tr></thead>
    <tbody>${rows}</tbody>
  </table>`;
}
```

- [ ] **Step 2: Commit**

```bash
git add ui.js
git commit -m "Add ui.js DOM layer for game UI"
```

---

## Task 6: Create game.js

**Files:**
- Create: `game.js`

- [ ] **Step 1: Create game.js**

```js
import { auth } from "./firebase.js";
import { initMap, dropPin, revealPin, clearMap } from "./map.js";
import {
  renderRoundCounter,
  renderGuessInput,
  setSubmitHandler,
  renderResult,
  renderGameOver,
} from "./ui.js";
import {
  saveGameResult,
  fetchTopBestScores,
  fetchTopCumulativeScores,
} from "./leaderboard.js";

const TOTAL_ROUNDS = 10;
const COUNTRY_DATA_URL = "https://restcountries.com/v3.1/all";

const ALIASES = {
  usa: "united states",
  us: "united states",
  uk: "united kingdom",
  gb: "united kingdom",
  england: "united kingdom",
  britain: "united kingdom",
  uae: "united arab emirates",
  drc: "dr congo",
  roc: "taiwan",
  prc: "china",
};

let countries = [];
let usedCountries = [];
let currentCountry = null;
let currentRound = 0;
let score = 0;
let streak = 0;
let onFire = false;
let roundResults = [];

function haversineKm([lat1, lng1], [lat2, lng2]) {
  const R = 6371;
  const toRad = (d) => (d * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.asin(Math.sqrt(a));
}

function getRank(s) {
  if (s >= 8000) return "Geographer";
  if (s >= 5000) return "Cartographer";
  if (s >= 2000) return "Navigator";
  return "Explorer";
}

function normalizeGuess(raw) {
  const lower = raw.trim().toLowerCase();
  return ALIASES[lower] || lower;
}

async function loadCountries() {
  if (countries.length > 0) return;
  const res = await fetch(COUNTRY_DATA_URL);
  const data = await res.json();
  countries = data
    .filter((c) => c.latlng && c.latlng.length === 2)
    .map((c) => ({
      name: c.name.common,
      latlng: c.latlng,
      flag: c.flags.svg,
    }));
}

export async function startGame() {
  currentRound = 0;
  score = 0;
  streak = 0;
  onFire = false;
  roundResults = [];
  usedCountries = [];

  try {
    await loadCountries();
  } catch {
    Swal.fire("Error", "Failed to load country data. Check your connection.", "error");
    return;
  }

  startRound();
}

function pickCountry() {
  const available = countries.filter((c) => !usedCountries.includes(c.name));
  return available[Math.floor(Math.random() * available.length)];
}

function startRound() {
  currentCountry = pickCountry();
  usedCountries.push(currentCountry.name);
  currentRound++;

  clearMap();
  dropPin(currentCountry.latlng);
  renderRoundCounter(currentRound, TOTAL_ROUNDS, score, onFire);
  renderGuessInput(countries);
  setSubmitHandler(handleGuess);
}

function handleGuess(raw) {
  const normalized = normalizeGuess(raw);
  const correct = normalized === currentCountry.name.toLowerCase();

  let distanceKm = 0;
  let basePoints = 0;

  if (correct) {
    basePoints = 1000;
    streak++;
    onFire = streak >= 3;
  } else {
    const guessed = countries.find((c) => c.name.toLowerCase() === normalized);
    distanceKm = guessed
      ? Math.round(haversineKm(guessed.latlng, currentCountry.latlng))
      : 20000;
    basePoints = Math.max(0, Math.round(1000 - distanceKm / 10));
    streak = 0;
    onFire = false;
  }

  const pointsEarned = onFire ? Math.round(basePoints * 1.5) : basePoints;
  score += pointsEarned;

  roundResults.push({
    country: currentCountry.name,
    guess: raw,
    pointsEarned,
    correct,
    distanceKm,
  });

  revealPin(currentCountry.name, currentCountry.flag);
  renderResult({
    correct,
    distanceKm,
    pointsEarned,
    country: currentCountry,
    streak,
    onFire,
  });

  if (currentRound >= TOTAL_ROUNDS) {
    setTimeout(endGame, 3000);
  } else {
    setTimeout(startRound, 3000);
  }
}

async function endGame() {
  const user = auth.currentUser;
  clearMap();

  let bestScores = [];
  let cumulScores = [];

  try {
    if (user) {
      await saveGameResult(
        user.uid,
        user.displayName || user.email,
        score,
        roundResults
      );
    }
    [bestScores, cumulScores] = await Promise.all([
      fetchTopBestScores(),
      fetchTopCumulativeScores(),
    ]);
  } catch (err) {
    console.error("Leaderboard save failed:", err);
  }

  renderGameOver({
    score,
    roundResults,
    bestScores,
    cumulScores,
    uid: user?.uid,
    onPlayAgain: startGame,
  });
}

document.addEventListener("DOMContentLoaded", () => {
  document.getElementById("start-game-btn").addEventListener("click", () => {
    document.getElementById("start-screen").style.display = "none";
    document.getElementById("play-screen").style.display = "block";
    initMap();
    startGame();
  });
});
```

- [ ] **Step 2: Delete script.js**

```bash
rm script.js
git add -A
git commit -m "Add game.js state machine, remove script.js"
```

---

## Task 7: Update styles.css

**Design system:** Dark atlas / premium geography game. Teal `#14B8A6` accent (ocean/map), amber `#F59E0B` for score/rank gold, Inter for UI text, JetBrains Mono for numbers. Deep navy-black background, not generic purple.

**Files:**
- Modify: `styles.css`

- [ ] **Step 1: Add Google Fonts import to `<head>` in index.html**

Add this as the first `<link>` in `<head>`, before `leaflet.css`:
```html
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&family=JetBrains+Mono:wght@400;600&display=swap" rel="stylesheet">
```

- [ ] **Step 2: Replace styles.css**

```css
/* ─────────────────────────────────────────
   MAPPIE — Dark Atlas Design System
   Accent:  #14B8A6 (teal / ocean)
   Gold:    #F59E0B (score / rank)
   Base:    #040508 (deep navy-black)
   Font:    Inter + JetBrains Mono
───────────────────────────────────────── */

@import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&family=JetBrains+Mono:wght@400;600&display=swap');

*, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }

:root {
  --bg:           #040508;
  --surface-1:    #0B0E18;
  --surface-2:    #111827;
  --surface-3:    #1A2236;
  --border:       rgba(255, 255, 255, 0.06);
  --border-hi:    rgba(255, 255, 255, 0.12);
  --text-primary: #E8ECF4;
  --text-muted:   #4E5A70;
  --text-sub:     #8896AA;
  --accent:       #14B8A6;
  --accent-dim:   rgba(20, 184, 166, 0.12);
  --accent-glow:  rgba(20, 184, 166, 0.25);
  --gold:         #F59E0B;
  --gold-dim:     rgba(245, 158, 11, 0.12);
  --correct:      #10B981;
  --correct-dim:  rgba(16, 185, 129, 0.10);
  --wrong:        #EF4444;
  --wrong-dim:    rgba(239, 68, 68, 0.10);
  --fire:         #F97316;
  --radius-sm:    6px;
  --radius-md:    10px;
  --radius-lg:    14px;
  --font-ui:      'Inter', system-ui, sans-serif;
  --font-mono:    'JetBrains Mono', monospace;
  --ease-out:     cubic-bezier(0.16, 1, 0.3, 1);
}

html { color-scheme: dark; }

body {
  font-family: var(--font-ui);
  font-size: 15px;
  line-height: 1.6;
  background-color: var(--bg);
  color: var(--text-primary);
  min-height: 100vh;
  display: flex;
  flex-direction: column;
  align-items: center;
  -webkit-font-smoothing: antialiased;
}

/* ── Subtle grid texture on body ── */
body::before {
  content: '';
  position: fixed;
  inset: 0;
  background-image:
    linear-gradient(rgba(20, 184, 166, 0.015) 1px, transparent 1px),
    linear-gradient(90deg, rgba(20, 184, 166, 0.015) 1px, transparent 1px);
  background-size: 48px 48px;
  pointer-events: none;
  z-index: 0;
}

body > * { position: relative; z-index: 1; }

/* ─── AUTH ─────────────────────────── */
#auth-container, #signup-container {
  background: var(--surface-1);
  border: 1px solid var(--border-hi);
  border-radius: var(--radius-lg);
  padding: 40px 36px;
  width: 380px;
  margin-top: 80px;
  display: flex;
  flex-direction: column;
  gap: 12px;
  box-shadow: 0 0 0 1px var(--border), 0 24px 64px rgba(0,0,0,0.5);
}

#auth-container h2, #signup-container h2 {
  font-size: 26px;
  font-weight: 800;
  letter-spacing: -0.5px;
  color: var(--text-primary);
  text-align: center;
  margin-bottom: 4px;
}

#auth-container h2 span, #signup-container h2 span {
  color: var(--accent);
}

input[type="email"],
input[type="text"],
input[type="password"] {
  background: var(--bg);
  border: 1px solid var(--border-hi);
  border-radius: var(--radius-md);
  color: var(--text-primary);
  font-family: var(--font-ui);
  font-size: 15px;
  padding: 11px 14px;
  width: 100%;
  transition: border-color 0.18s, box-shadow 0.18s;
  -webkit-appearance: none;
}

input[type="email"]:focus,
input[type="text"]:focus,
input[type="password"]:focus {
  outline: none;
  border-color: var(--accent);
  box-shadow: 0 0 0 3px var(--accent-dim);
}

input::placeholder { color: var(--text-muted); }

/* ─── BUTTONS ────────────────────────── */
button {
  background: var(--accent);
  border: none;
  border-radius: var(--radius-md);
  color: #021A18;
  cursor: pointer;
  font-family: var(--font-ui);
  font-size: 14px;
  font-weight: 700;
  letter-spacing: 0.2px;
  padding: 11px 18px;
  transition: background 0.18s, transform 0.1s, box-shadow 0.18s;
  width: 100%;
  touch-action: manipulation;
}

button:hover {
  background: #0DCCBA;
  box-shadow: 0 0 16px var(--accent-glow);
}
button:active { transform: scale(0.97); }
button:disabled {
  background: var(--surface-3);
  color: var(--text-muted);
  cursor: not-allowed;
  box-shadow: none;
}

#google-login-btn {
  background: #1A1A1A;
  color: var(--text-primary);
  border: 1px solid var(--border-hi);
}
#google-login-btn:hover { background: #242424; box-shadow: none; }

a { color: var(--accent); font-size: 14px; text-decoration: none; }
a:hover { text-decoration: underline; }

/* ─── PROFILE BAR ─────────────────────── */
#profile-container {
  width: 100%;
  max-width: 920px;
  display: flex;
  justify-content: flex-end;
  align-items: center;
  gap: 12px;
  padding: 14px 16px 0;
}

#user-email {
  font-size: 13px;
  color: var(--text-muted);
  font-variant-numeric: tabular-nums;
}

#logout-btn {
  width: auto;
  padding: 6px 16px;
  font-size: 13px;
  background: var(--surface-2);
  color: var(--text-sub);
  border: 1px solid var(--border);
}
#logout-btn:hover { background: var(--surface-3); box-shadow: none; }

/* ─── GAME CONTAINER ─────────────────── */
#game-container {
  width: 100%;
  max-width: 920px;
  padding: 0 16px 40px;
}

/* ─── START SCREEN ────────────────────── */
#start-screen {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 12px;
  padding: 100px 0 80px;
  text-align: center;
}

#start-screen h1 {
  font-size: 72px;
  font-weight: 800;
  letter-spacing: -3px;
  line-height: 1;
  background: linear-gradient(135deg, var(--text-primary) 0%, var(--accent) 60%, #0DCCBA 100%);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  background-clip: text;
}

.start-subtitle {
  font-size: 17px;
  color: var(--text-sub);
  max-width: 340px;
  line-height: 1.5;
}

#start-game-btn {
  width: auto;
  margin-top: 16px;
  padding: 14px 56px;
  font-size: 16px;
  font-weight: 700;
  border-radius: 50px;
  background: var(--accent);
  letter-spacing: 0.3px;
}

/* ─── HUD ────────────────────────────── */
#hud {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 12px 0 10px;
  border-bottom: 1px solid var(--border);
  margin-bottom: 12px;
}

#round-counter {
  font-size: 12px;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 1.2px;
  color: var(--text-muted);
}

#score-display {
  font-family: var(--font-mono);
  font-size: 15px;
  font-weight: 600;
  color: var(--gold);
  letter-spacing: 0.5px;
}

/* ─── MAP ────────────────────────────── */
#guess-map {
  width: 100%;
  height: 480px;
  border-radius: var(--radius-lg);
  overflow: hidden;
  border: 1px solid var(--border-hi);
  box-shadow: 0 4px 32px rgba(0,0,0,0.4);
}

.map-popup {
  font-family: var(--font-ui);
  text-align: center;
  padding: 4px 2px;
}
.map-popup img {
  width: 48px;
  height: auto;
  border-radius: 3px;
  margin-bottom: 6px;
  display: block;
  margin: 0 auto 6px;
}
.map-popup strong {
  display: block;
  font-size: 13px;
  font-weight: 600;
  color: #111;
}

/* Leaflet popup overrides */
.leaflet-popup-content-wrapper {
  border-radius: var(--radius-md) !important;
  box-shadow: 0 8px 24px rgba(0,0,0,0.3) !important;
}

/* ─── GUESS INPUT ────────────────────── */
#guess-section {
  display: flex;
  gap: 10px;
  margin-top: 14px;
}

#guess-input {
  flex: 1;
  height: 48px;
  font-size: 15px;
  padding: 0 16px;
  border-radius: var(--radius-md);
}

#submit-btn {
  width: auto;
  height: 48px;
  padding: 0 28px;
  flex-shrink: 0;
  font-size: 14px;
  border-radius: var(--radius-md);
}

/* ─── RESULT CARD ────────────────────── */
#result-section { margin-top: 14px; }

.result-card {
  border-radius: var(--radius-lg);
  padding: 24px 28px;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 10px;
  text-align: center;
  animation: slideUp 0.25s var(--ease-out) both;
  border-left: 3px solid transparent;
}

@keyframes slideUp {
  from { opacity: 0; transform: translateY(12px); }
  to   { opacity: 1; transform: translateY(0); }
}

.result-correct {
  background: var(--correct-dim);
  border-color: var(--correct);
  border: 1px solid rgba(16, 185, 129, 0.25);
  border-left: 3px solid var(--correct);
}
.result-wrong {
  background: var(--wrong-dim);
  border: 1px solid rgba(239, 68, 68, 0.2);
  border-left: 3px solid var(--wrong);
}

.result-verdict {
  font-size: 15px;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 1px;
  color: var(--text-muted);
}

.result-correct .result-verdict { color: var(--correct); }
.result-wrong .result-verdict   { color: var(--wrong); }

.result-flag {
  width: 80px;
  height: auto;
  border-radius: 4px;
  box-shadow: 0 2px 8px rgba(0,0,0,0.3);
}

.result-country {
  font-size: 22px;
  font-weight: 700;
  letter-spacing: -0.3px;
  color: var(--text-primary);
}

.result-distance {
  font-family: var(--font-mono);
  font-size: 13px;
  color: var(--text-muted);
}

.result-points {
  font-family: var(--font-mono);
  font-size: 18px;
  font-weight: 600;
  color: var(--gold);
}

.fire-badge {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  background: rgba(249, 115, 22, 0.15);
  color: var(--fire);
  border: 1px solid rgba(249, 115, 22, 0.3);
  border-radius: 20px;
  padding: 3px 12px;
  font-size: 12px;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.5px;
}

.streak-badge {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  background: var(--accent-dim);
  color: var(--accent);
  border: 1px solid rgba(20, 184, 166, 0.25);
  border-radius: 20px;
  padding: 3px 12px;
  font-size: 12px;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.5px;
}

/* ─── GAME OVER ──────────────────────── */
#game-over-section {
  margin-top: 14px;
  animation: slideUp 0.3s var(--ease-out) both;
}

.game-over-header {
  text-align: center;
  padding: 32px 0 24px;
  border-bottom: 1px solid var(--border);
  margin-bottom: 24px;
}

.game-over-header h2 {
  font-size: 13px;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 2px;
  color: var(--text-muted);
  margin-bottom: 8px;
}

.final-score {
  font-family: var(--font-mono);
  font-size: 64px;
  font-weight: 600;
  color: var(--gold);
  letter-spacing: -2px;
  line-height: 1;
  margin-bottom: 12px;
}

/* ─── RANK BADGES ────────────────────── */
.rank-badge {
  display: inline-block;
  border-radius: 4px;
  font-size: 10px;
  font-weight: 700;
  padding: 3px 10px;
  text-transform: uppercase;
  letter-spacing: 1.2px;
  font-family: var(--font-mono);
}

.rank-explorer {
  background: rgba(34, 197, 94, 0.08);
  color: #4ADE80;
  border: 1px solid rgba(34, 197, 94, 0.2);
}
.rank-navigator {
  background: rgba(56, 189, 248, 0.08);
  color: #38BDF8;
  border: 1px solid rgba(56, 189, 248, 0.2);
}
.rank-cartographer {
  background: rgba(20, 184, 166, 0.10);
  color: var(--accent);
  border: 1px solid rgba(20, 184, 166, 0.28);
  box-shadow: 0 0 8px rgba(20, 184, 166, 0.1);
}
.rank-geographer {
  background: rgba(245, 158, 11, 0.10);
  color: var(--gold);
  border: 1px solid rgba(245, 158, 11, 0.28);
  box-shadow: 0 0 10px rgba(245, 158, 11, 0.12);
}

/* ─── ROUNDS TABLE ───────────────────── */
.rounds-table {
  width: 100%;
  border-collapse: collapse;
  font-size: 13px;
  margin-bottom: 24px;
  border-radius: var(--radius-md);
  overflow: hidden;
  border: 1px solid var(--border);
}

.rounds-table th {
  background: var(--surface-1);
  color: var(--text-muted);
  font-weight: 600;
  padding: 10px 14px;
  text-align: left;
  font-size: 10px;
  text-transform: uppercase;
  letter-spacing: 1px;
  border-bottom: 1px solid var(--border-hi);
}

.rounds-table td {
  padding: 10px 14px;
  border-bottom: 1px solid var(--border);
  font-variant-numeric: tabular-nums;
}

.rounds-table tr:last-child td { border-bottom: none; }

.row-correct { background: rgba(16, 185, 129, 0.04); }
.row-wrong   { background: rgba(239, 68, 68, 0.04); }

/* ─── LEADERBOARD ────────────────────── */
.leaderboard-panel {
  background: var(--surface-1);
  border: 1px solid var(--border);
  border-radius: var(--radius-lg);
  padding: 20px;
  margin: 0 0 20px;
}

.tabs {
  display: flex;
  gap: 6px;
  margin-bottom: 18px;
  padding: 3px;
  background: var(--bg);
  border-radius: var(--radius-sm);
  width: fit-content;
}

.tab-btn {
  width: auto;
  padding: 6px 20px;
  font-size: 12px;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.8px;
  background: transparent;
  color: var(--text-muted);
  border-radius: 4px;
  transition: background 0.15s, color 0.15s;
}

.tab-btn:hover:not(.active) {
  background: var(--surface-2);
  color: var(--text-sub);
  box-shadow: none;
}

.tab-btn.active {
  background: var(--surface-3);
  color: var(--accent);
  box-shadow: none;
}

.leaderboard-table {
  width: 100%;
  border-collapse: collapse;
  font-size: 13px;
}

.leaderboard-table th {
  color: var(--text-muted);
  font-size: 10px;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 1px;
  padding: 0 0 10px;
  text-align: left;
  border-bottom: 1px solid var(--border);
}

.leaderboard-table td {
  padding: 9px 0;
  border-bottom: 1px solid var(--border);
  font-variant-numeric: tabular-nums;
  vertical-align: middle;
}

.leaderboard-table tbody tr:last-child td { border-bottom: none; }

.leaderboard-table td:nth-child(1) {
  font-family: var(--font-mono);
  font-size: 11px;
  color: var(--text-muted);
  width: 32px;
}

.leaderboard-table td:nth-child(3) {
  font-family: var(--font-mono);
  color: var(--gold);
  font-weight: 600;
}

.my-row td { color: var(--accent) !important; font-weight: 600; }
.my-row td:nth-child(3) { color: var(--gold) !important; }

.no-scores {
  color: var(--text-muted);
  font-size: 13px;
  padding: 16px 0;
  text-align: center;
}

#play-again-btn {
  width: auto;
  margin: 8px auto 0;
  display: block;
  padding: 12px 48px;
  border-radius: 50px;
  font-size: 15px;
}

/* ─── REDUCED MOTION ─────────────────── */
@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after {
    animation-duration: 0.01ms !important;
    transition-duration: 0.01ms !important;
  }
}

/* ─── RESPONSIVE ─────────────────────── */
@media (max-width: 600px) {
  #auth-container, #signup-container {
    width: 92%;
    padding: 28px 22px;
    margin-top: 48px;
  }
  #start-screen h1 { font-size: 52px; letter-spacing: -2px; }
  #guess-map { height: 300px; }
  .final-score { font-size: 48px; }
  .rounds-table th:nth-child(3),
  .rounds-table td:nth-child(3) { display: none; }
}
```

- [ ] **Step 2: Verify in browser**

Serve with `npx serve .`. Complete a full game: login → start → 10 rounds → game over → check leaderboard tabs → play again. Verify:
- Map renders borderless
- Pin drops each round
- Autocomplete lists countries
- Correct guess shows green card + flag popup on map
- Wrong guess shows red card with distance
- After round 10, game-over section appears with table + leaderboard
- Rank badge color matches tier
- Own row highlighted in leaderboard
- Play Again resets and starts new game

- [ ] **Step 3: Commit**

```bash
git add styles.css
git commit -m "Add dark theme styles for redesigned game UI"
```

---

## Self-Review Checklist

- [x] **Auth flow** — login.js covers email, register, Google, logout, onAuthStateChanged ✓
- [x] **10-round loop** — `TOTAL_ROUNDS = 10`, `currentRound >= TOTAL_ROUNDS` triggers endGame ✓
- [x] **No repeat countries** — `usedCountries[]` filter in `pickCountry()` ✓
- [x] **Scoring formula** — `max(0, 1000 - distanceKm / 10)`, ×1.5 when onFire ✓
- [x] **Streak logic** — increments on correct, resets on wrong, onFire at ≥3 ✓
- [x] **Aliases** — `normalizeGuess()` maps abbreviations to common names ✓
- [x] **3-second auto-advance** — `setTimeout(startRound, 3000)` ✓
- [x] **Firestore modular API** — all calls use `doc()`, `getDoc()`, `setDoc()`, etc. ✓
- [x] **Score saved to Firestore** — `saveGameResult()` called in `endGame()` ✓
- [x] **Leaderboard upsert logic** — `leaderboard_best` only updated on new high score ✓
- [x] **Own row highlighted** — `e.uid === uid` check in `buildLeaderboardTable` ✓
- [x] **Game-over screen** — round breakdown table + dual leaderboard tabs + play again ✓
- [x] **Rank tiers** — Explorer/Navigator/Cartographer/Geographer with colored badges ✓
- [x] **script.js deleted** — removed in Task 6 ✓
- [x] **window.logout removed** — replaced with event listener in login.js ✓
- [x] **Map clears between rounds** — `clearMap()` removes pinMarker + closes popup ✓
- [x] **Country data cached** — `loadCountries()` skips fetch if `countries.length > 0` ✓
