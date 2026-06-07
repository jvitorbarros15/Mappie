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
