import { Game } from './game.js';

window.addEventListener('DOMContentLoaded', () => {
  const canvas = document.getElementById('game-canvas');
  if (!(canvas instanceof HTMLCanvasElement)) {
    console.error('Could not find #game-canvas element.');
    return;
  }

  const game = new Game(canvas);
  game.init();

  const overlay = document.getElementById('start-overlay');
  const startBtn = document.getElementById('start-btn');
  const levelCards = document.querySelectorAll('.level-card');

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

  // Start Game button — immediately enters gameplay
  const startGame = () => {
    game.renderSystem.resize();
    game.loadLevel(selectedLevel);
    game.gameState.startPlaying();
    overlay?.classList.add('hidden');
    canvas.focus();
  };

  startBtn?.addEventListener('click', startGame);
});
