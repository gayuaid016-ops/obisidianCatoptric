import { Game } from './game.js';

window.addEventListener('DOMContentLoaded', () => {
  const canvas = document.getElementById('game-canvas');
  if (!(canvas instanceof HTMLCanvasElement)) {
    console.error('Could not find #game-canvas element.');
    return;
  }

  const game = new Game(canvas);
  game.init();

  const overlay = document.getElementById('login-overlay');
  const loginForm = document.getElementById('login-form');
  const usernameInput = document.getElementById('username');
  const passwordInput = document.getElementById('password');
  const loginBtn = document.getElementById('login-btn');
  const loginStatus = document.getElementById('login-status');
  const startBtn = document.getElementById('start-btn');
  const levelCards = document.querySelectorAll('.level-card');

  let isLoggedIn = false;
  let selectedLevel = 0;

  // Level selector cards
  levelCards.forEach((card) => {
    card.addEventListener('click', () => {
      const idx = Number(card.getAttribute('data-level') ?? 0);
      selectedLevel = idx;
      levelCards.forEach((c) => c.classList.remove('selected'));
      card.classList.add('selected');
      game.loadLevel(selectedLevel);
    });
  });

  // Login form submission
  loginForm?.addEventListener('submit', (e) => {
    e.preventDefault();
    const user = usernameInput?.value.trim() ?? '';
    const pass = passwordInput?.value.trim() ?? '';

    if (!user || !pass) {
      if (loginStatus) {
        loginStatus.textContent = 'Please enter both Explorer ID and Access Key.';
        loginStatus.className = 'status-text error';
      }
      return;
    }

    isLoggedIn = true;
    if (loginStatus) {
      loginStatus.textContent = `Welcome, ${user}. Select a level and press Start Game.`;
      loginStatus.className = 'status-text success';
    }
    if (loginBtn) {
      loginBtn.textContent = 'Logged In';
      loginBtn.disabled = true;
    }
    if (startBtn) {
      startBtn.disabled = false;
    }
  });

  // Start Game button
  startBtn?.addEventListener('click', () => {
    if (!isLoggedIn) return;
    game.loadLevel(selectedLevel);
    game.gameState.startPlaying();
    overlay?.classList.add('hidden');
  });
});
