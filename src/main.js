import { Game } from './systems/Game.js';

const canvas = document.getElementById('game');
const startBtn = document.getElementById('startBtn');
const overlay = document.getElementById('overlay');

let game = null;

function fitCanvasToViewport() {
  const targetAspect = canvas.width / canvas.height; // 426x240 ~ 16:9 retro
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const actualAspect = vw / vh;
  let scale;
  if (actualAspect > targetAspect) {
    scale = Math.floor(vh / canvas.height);
  } else {
    scale = Math.floor(vw / canvas.width);
  }
  if (scale < 1) scale = 1;
  canvas.style.width = `${canvas.width * scale}px`;
  canvas.style.height = `${canvas.height * scale}px`;
}

window.addEventListener('resize', fitCanvasToViewport);
fitCanvasToViewport();

startBtn.addEventListener('click', async () => {
  overlay.style.display = 'none';
  if (!game) {
    game = new Game(canvas);
  }
  await game.start();
});


