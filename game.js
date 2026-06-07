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
const COUNTRY_DATA_URL = "https://restcountries.com/v3.1/all?fields=name,latlng,flags";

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
    document.getElementById("guess-map").classList.add("active");
    startGame();
  });
});
