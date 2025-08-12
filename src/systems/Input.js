const KEYS = {
  ArrowUp: 'Up',
  ArrowDown: 'Down',
  ArrowLeft: 'Left',
  ArrowRight: 'Right',
  KeyZ: 'Shoot',
  KeyX: 'Power',
  KeyP: 'Pause',
};

export class Input {
  constructor() {
    this.down = {};
    this.once = {};
    this.prev = {};
    window.addEventListener('keydown', this.onKeyDown, { passive: true });
    window.addEventListener('keyup', this.onKeyUp, { passive: true });
  }

  onKeyDown = (e) => {
    const name = KEYS[e.code];
    if (!name) return;
    if (!this.down[name]) this.once[name] = true;
    this.down[name] = true;
  };

  onKeyUp = (e) => {
    const name = KEYS[e.code];
    if (!name) return;
    this.down[name] = false;
  };

  update() {
    this.prev = { ...this.down };
    this.once = {};
  }

  resetTransient() {
    this.once = {};
  }
}


