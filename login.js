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
