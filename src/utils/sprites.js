// Minimal sprite helper with palette-like fill to emulate SNES-styled flat sprites

export function createSpriteBatcher(ctx) {
  const cache = new Map();

  function getSprite(key, drawFn, w, h) {
    if (cache.has(key)) return cache.get(key);
    const off = document.createElement('canvas');
    off.width = w;
    off.height = h;
    const ictx = off.getContext('2d');
    drawFn(ictx);
    cache.set(key, off);
    return off;
  }

  function drawImage(img, x, y, flipX = false) {
    if (flipX) {
      ctx.save();
      ctx.scale(-1, 1);
      ctx.drawImage(img, -x - img.width, y);
      ctx.restore();
    } else {
      ctx.drawImage(img, x, y);
    }
  }

  return {
    getSprite,
    drawImage,
  };
}

// Prebaked vector-drawn sprites approximating retro look
export const Sprites = {
  player: (palette = { body: '#7bc3ff', trim: '#def', engine: '#ffa500' }) => (ictx) => {
    const w = ictx.canvas.width;
    const h = ictx.canvas.height;
    ictx.clearRect(0, 0, w, h);
    ictx.fillStyle = palette.body;
    // Fuselage
    ictx.beginPath();
    ictx.moveTo(4, h / 2);
    ictx.lineTo(w - 5, h / 2 - 6);
    ictx.lineTo(w - 5, h / 2 + 6);
    ictx.closePath();
    ictx.fill();
    // Cockpit
    ictx.fillStyle = palette.trim;
    ictx.fillRect(w / 2 - 2, h / 2 - 3, 6, 6);
    // Wing top
    ictx.fillStyle = palette.body;
    ictx.beginPath();
    ictx.moveTo(8, h / 2 - 2);
    ictx.lineTo(18, h / 2 - 10);
    ictx.lineTo(24, h / 2 - 6);
    ictx.lineTo(14, h / 2 - 2);
    ictx.closePath();
    ictx.fill();
    // Wing bottom
    ictx.beginPath();
    ictx.moveTo(8, h / 2 + 2);
    ictx.lineTo(18, h / 2 + 10);
    ictx.lineTo(24, h / 2 + 6);
    ictx.lineTo(14, h / 2 + 2);
    ictx.closePath();
    ictx.fill();
    // Engine glow
    const grad = ictx.createRadialGradient(8, h / 2, 0, 8, h / 2, 8);
    grad.addColorStop(0, palette.engine);
    grad.addColorStop(1, 'transparent');
    ictx.fillStyle = grad;
    ictx.beginPath();
    ictx.arc(8, h / 2, 8, 0, Math.PI * 2);
    ictx.fill();
  },

  enemyOrb: (palette = { body: '#ff857b', glow: '#ff3b3b' }) => (ictx) => {
    const w = ictx.canvas.width;
    const h = ictx.canvas.height;
    ictx.clearRect(0, 0, w, h);
    const grad = ictx.createRadialGradient(w / 2, h / 2, 2, w / 2, h / 2, Math.max(w, h) / 2);
    grad.addColorStop(0, palette.glow);
    grad.addColorStop(1, palette.body);
    ictx.fillStyle = grad;
    ictx.beginPath();
    ictx.arc(w / 2, h / 2, Math.min(w, h) / 2 - 1, 0, Math.PI * 2);
    ictx.fill();
    ictx.fillStyle = '#fff8';
    ictx.beginPath();
    ictx.arc(w / 2 - 3, h / 2 - 3, 3, 0, Math.PI * 2);
    ictx.fill();
  },

  bullet: (color = '#e6f2ff') => (ictx) => {
    const w = ictx.canvas.width;
    const h = ictx.canvas.height;
    ictx.clearRect(0, 0, w, h);
    ictx.fillStyle = color;
    ictx.fillRect(0, h / 2 - 1, w, 2);
  },

  powerCapsule: (palette = { shell: '#ffdf7b', core: '#fff' }) => (ictx) => {
    const w = ictx.canvas.width;
    const h = ictx.canvas.height;
    ictx.clearRect(0, 0, w, h);
    ictx.fillStyle = palette.shell;
    ictx.fillRect(1, 3, w - 2, h - 6);
    ictx.strokeStyle = '#0007';
    ictx.strokeRect(1.5, 3.5, w - 3, h - 7);
    ictx.fillStyle = palette.core;
    ictx.fillRect(w / 2 - 2, h / 2 - 2, 4, 4);
  },
};


