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
