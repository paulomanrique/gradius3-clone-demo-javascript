import { createAudio } from '../utils/audio.js';
import { createSpriteBatcher } from '../utils/sprites.js';
import { Input } from './Input.js';
import { LevelDemo } from '../world/LevelDemo.js';

export class Game {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.width = canvas.width;
    this.height = canvas.height;

    this.input = new Input();
    this.audio = createAudio();
    this.sprites = createSpriteBatcher(this.ctx);

    this.state = 'menu'; // menu | playing | paused | gameover
    this.lastTime = 0;
    this.accumulator = 0;
    this.fixedDt = 1000 / 60; // 60Hz logic

    this.level = new LevelDemo(this);

    document.addEventListener('visibilitychange', () => {
      if (document.hidden) this.pause();
    });

    // Global pause toggle
    window.addEventListener('keydown', (e) => {
      if (e.code === 'KeyP') {
        if (this.state === 'playing') this.pause();
        else if (this.state === 'paused') this.resume();
      }
    });
  }

  async start() {
    if (this.state !== 'playing') {
      this.reset();
      await this.audio.unlock();
      await this.audio.playMusic('bgm_demo');
      this.state = 'playing';
      this.lastTime = performance.now();
      requestAnimationFrame(this.loop);
    }
  }

  reset() {
    this.level.reset();
    this.input.resetTransient();
  }

  pause() {
    if (this.state === 'playing') {
      this.state = 'paused';
      this.audio.pauseMusic();
    }
  }

  resume() {
    if (this.state === 'paused') {
      this.state = 'playing';
      this.audio.resumeMusic();
      this.lastTime = performance.now();
      requestAnimationFrame(this.loop);
    }
  }

  loop = (now) => {
    if (this.state !== 'playing') return;
    const dt = now - this.lastTime;
    this.lastTime = now;
    this.accumulator += dt;

    // Handle input-level toggles
    if (this.input.once.Pause) {
      this.pause();
      return;
    }

    while (this.accumulator >= this.fixedDt) {
      this.update(this.fixedDt / 1000);
      this.accumulator -= this.fixedDt;
    }
    const alpha = this.accumulator / this.fixedDt;
    this.render(alpha);
    requestAnimationFrame(this.loop);
  };

  update(dt) {
    this.input.update();
    this.level.update(dt);
  }

  render(alpha) {
    this.ctx.clearRect(0, 0, this.width, this.height);
    this.level.render(this.ctx, this.sprites, alpha);

    // HUD overlay
    this.level.renderHUD(this.ctx);
  }
}


