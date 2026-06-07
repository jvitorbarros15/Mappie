const THEME_KEY = 'mappie-theme';
const DARK_THEME = 'dark';
const LIGHT_THEME = 'light';

function initTheme() {
  const savedTheme = localStorage.getItem(THEME_KEY) || DARK_THEME;
  setTheme(savedTheme);
}

function setTheme(theme) {
  if (theme === LIGHT_THEME) {
    document.documentElement.setAttribute('data-theme', LIGHT_THEME);
    const btn = document.getElementById('theme-toggle-btn');
    if (btn) btn.innerText = '☀️ Light';
  } else {
    document.documentElement.removeAttribute('data-theme');
    const btn = document.getElementById('theme-toggle-btn');
    if (btn) btn.innerText = '🌙 Dark';
  }
  localStorage.setItem(THEME_KEY, theme);
}

function toggleTheme() {
  const currentTheme = localStorage.getItem(THEME_KEY) || DARK_THEME;
  const newTheme = currentTheme === DARK_THEME ? LIGHT_THEME : DARK_THEME;
  setTheme(newTheme);
}

document.addEventListener('DOMContentLoaded', function () {
  initTheme();
  const themeBtn = document.getElementById('theme-toggle-btn');
  if (themeBtn) {
    themeBtn.addEventListener('click', toggleTheme);
  }
});

export { initTheme, setTheme, toggleTheme };
