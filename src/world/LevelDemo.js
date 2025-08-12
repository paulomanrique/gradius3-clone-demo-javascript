import { Sprites } from '../utils/sprites.js';

class Entity {
  constructor(x, y) {
    this.x = x;
    this.y = y;
    this.vx = 0;
    this.vy = 0;
    this.w = 0;
    this.h = 0;
    this.dead = false;
  }
}

class Player extends Entity {
  constructor(game) {
    super(40, game.height / 2);
    this.game = game;
    this.speed = 120;
    this.fireCd = 0;
    this.powerIndex = 0; // Gradius-like roulette
    this.powerActive = {
      SpeedUp: 0,
      Missile: 0,
      Double: 0,
      Laser: 0,
      Option: 0,
      Shield: 0,
    };

    this.sprite = game.sprites.getSprite('player', Sprites.player(), 36, 20);
    this.w = this.sprite.width;
    this.h = this.sprite.height;
  }

  update(dt) {
    const input = this.game.input;
    let dx = 0, dy = 0;
    if (input.down.Up) dy -= 1;
    if (input.down.Down) dy += 1;
    if (input.down.Left) dx -= 1;
    if (input.down.Right) dx += 1;
    const spUp = 1 + 0.25 * this.powerActive.SpeedUp;
    const sp = this.speed * spUp;
    this.x += dx * sp * dt;
    this.y += dy * sp * dt;
    this.x = Math.max(0, Math.min(this.game.width - this.w, this.x));
    this.y = Math.max(0, Math.min(this.game.height - this.h, this.y));

    this.fireCd -= dt;
    if (input.down.Shoot && this.fireCd <= 0) {
      this.fire();
      this.fireCd = this.powerActive.Laser ? 0.07 : 0.12;
    }

    if (input.once.Power) {
      this.consumePower();
    }
  }

  fire() {
    const g = this.game;
    const yMid = this.y + this.h / 2;
    const baseSpeed = 240;
    if (this.powerActive.Laser) {
      g.level.spawnBullet(this.x + this.w - 2, yMid - 1, 380, 0, 'laser');
    } else if (this.powerActive.Double) {
      g.level.spawnBullet(this.x + this.w - 2, yMid - 3, baseSpeed, -30, 'bullet');
      g.level.spawnBullet(this.x + this.w - 2, yMid + 3, baseSpeed, 30, 'bullet');
    } else {
      g.level.spawnBullet(this.x + this.w - 2, yMid, baseSpeed, 0, 'bullet');
    }
    g.audio.sfxShoot();
  }

  advanceRoulette() {
    this.powerIndex = (this.powerIndex + 1) % 6;
  }

  consumePower() {
    // Simplified: always consume to activate one level of current index
    const names = ['SpeedUp', 'Missile', 'Double', 'Laser', 'Option', 'Shield'];
    const name = names[this.powerIndex];
    if (name) {
      this.powerActive[name] = Math.min((this.powerActive[name] || 0) + 1, name === 'Option' ? 2 : 1);
      this.game.audio.sfxPowerUp();
    }
  }
}

class Bullet extends Entity {
  constructor(x, y, vx, vy, kind) {
    super(x, y);
    this.vx = vx;
    this.vy = vy;
    this.kind = kind;
    this.life = 2;
    this.w = kind === 'laser' ? 18 : 8;
    this.h = 2;
  }
  update(dt, level) {
    this.x += this.vx * dt;
    this.y += this.vy * dt;
    this.life -= dt;
    if (this.x > level.game.width + 20 || this.y < -10 || this.y > level.game.height + 10 || this.life <= 0) {
      this.dead = true;
    }
  }
  render(ctx, sprites) {
    const key = this.kind === 'laser' ? 'laser_sprite' : 'bullet_sprite';
    const img = sprites.getSprite(key, Sprites.bullet(this.kind === 'laser' ? '#9ff' : '#fff'), this.w, this.h);
    sprites.drawImage(img, this.x | 0, this.y | 0);
  }
}

class EnemyOrb extends Entity {
  constructor(x, y) {
    super(x, y);
    this.vx = -60;
    this.w = 16;
    this.h = 16;
  }
  update(dt, level) {
    this.x += this.vx * dt;
    if (this.x < -30) this.dead = true;
    // Sine motion
    this.y += Math.sin((performance.now() / 200) + this.x) * 0.2;

    // Collide with bullets
    for (const b of level.bullets) {
      if (!b.dead && overlap(this, b)) {
        this.dead = true;
        b.dead = true;
        level.game.audio.sfxExplosion();
        // Chance to drop capsule
        if (Math.random() < 0.2) level.spawnCapsule(this.x, this.y);
        break;
      }
    }
  }
  render(ctx, sprites) {
    const img = sprites.getSprite('enemy_orb', Sprites.enemyOrb(), 16, 16);
    sprites.drawImage(img, this.x | 0, this.y | 0);
  }
}

class Capsule extends Entity {
  constructor(x, y) {
    super(x, y);
    this.vx = -40;
    this.w = 14;
    this.h = 10;
  }
  update(dt, level) {
    this.x += this.vx * dt;
    if (this.x < -20) this.dead = true;

    // Pickup
    if (overlap(this, level.player)) {
      level.player.advanceRoulette();
      this.dead = true;
      level.game.audio.sfxPowerUp();
    }
  }
  render(ctx, sprites) {
    const img = sprites.getSprite('capsule', Sprites.powerCapsule(), this.w, this.h);
    sprites.drawImage(img, this.x | 0, this.y | 0);
  }
}

function overlap(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

export class LevelDemo {
  constructor(game) {
    this.game = game;
    this.player = new Player(game);
    this.bullets = [];
    this.enemies = [];
    this.capsules = [];

    this.scrollX = 0;
    this.time = 0;
    this.spawnTimer = 0;
  }

  reset() {
    this.player = new Player(this.game);
    this.bullets = [];
    this.enemies = [];
    this.capsules = [];
    this.scrollX = 0;
    this.time = 0;
    this.spawnTimer = 0;
  }

  spawnEnemyWave() {
    // Simple wave of orbs entering from the right
    const yBase = 40 + Math.random() * (this.game.height - 80);
    for (let i = 0; i < 5; i++) {
      this.enemies.push(new EnemyOrb(this.game.width + i * 26, yBase + Math.sin(i) * 18));
    }
  }

  spawnCapsule(x, y) {
    this.capsules.push(new Capsule(x, y));
  }

  spawnBullet(x, y, vx, vy, kind) {
    this.bullets.push(new Bullet(x, y, vx, vy, kind));
  }

  update(dt) {
    this.time += dt;
    this.scrollX += 40 * dt;
    this.spawnTimer -= dt;
    if (this.spawnTimer <= 0) {
      this.spawnEnemyWave();
      this.spawnTimer = 2.5;
    }

    this.player.update(dt);

    for (const b of this.bullets) b.update(dt, this);
    for (const e of this.enemies) e.update(dt, this);
    for (const c of this.capsules) c.update(dt, this);

    this.bullets = this.bullets.filter((e) => !e.dead);
    this.enemies = this.enemies.filter((e) => !e.dead);
    this.capsules = this.capsules.filter((e) => !e.dead);
  }

  renderBackground(ctx) {
    const w = this.game.width;
    const h = this.game.height;
    // Parallax starfield layers
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, w, h);

    const seed = Math.floor(this.scrollX);
    function star(x, y, a) {
      ctx.globalAlpha = a;
      ctx.fillRect(x, y, 1, 1);
      ctx.globalAlpha = 1;
    }

    ctx.fillStyle = '#cfe7ff';
    for (let i = 0; i < 120; i++) {
      const sx = (seed * 0.5 + i * 53) % w;
      const sy = (i * 97) % h;
      star(w - sx, sy, 0.9);
    }
    ctx.fillStyle = '#7bb7ff';
    for (let i = 0; i < 80; i++) {
      const sx = (seed * 0.8 + i * 71) % w;
      const sy = (i * 41) % h;
      star(w - sx, sy, 0.6);
    }
    ctx.fillStyle = '#5577aa';
    for (let i = 0; i < 60; i++) {
      const sx = (seed * 1.3 + i * 89) % w;
      const sy = (i * 23) % h;
      star(w - sx, sy, 0.4);
    }

    // Distant nebula strip
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#0a0b14');
    g.addColorStop(1, '#0b1120');
    ctx.fillStyle = g;
    ctx.fillRect(0, h - 50, w, 50);
  }

  render(ctx, sprites) {
    this.renderBackground(ctx);

    for (const c of this.capsules) c.render(ctx, sprites);
    for (const e of this.enemies) e.render(ctx, sprites);
    for (const b of this.bullets) b.render(ctx, sprites);

    // Player and options
    sprites.drawImage(this.player.sprite, this.player.x | 0, this.player.y | 0);
    for (let i = 0; i < (this.player.powerActive.Option || 0); i++) {
      const optX = this.player.x - 12 - i * 10;
      const optY = this.player.y + Math.sin((this.time * 4) + i) * 4;
      sprites.drawImage(this.player.sprite, optX | 0, optY | 0);
    }
  }

  renderHUD(ctx) {
    const w = this.game.width;
    const y = this.game.height - 18;
    ctx.fillStyle = '#0b0d12';
    ctx.fillRect(0, y, w, 18);
    ctx.strokeStyle = '#233';
    ctx.strokeRect(0.5, y + 0.5, w - 1, 17);

    const labels = ['SPEED UP', 'MISSILE', 'DOUBLE', 'LASER', 'OPTION', 'SHIELD'];
    const boxW = 66;
    const sel = this.player.powerIndex;
    for (let i = 0; i < labels.length; i++) {
      const x = 6 + i * (boxW + 2);
      ctx.fillStyle = i === sel ? '#1e2a45' : '#121824';
      ctx.fillRect(x, y + 2, boxW, 14);
      ctx.strokeStyle = i === sel ? '#6bb7ff' : '#2a3a55';
      ctx.strokeRect(x + 0.5, y + 2.5, boxW - 1, 13);
      ctx.fillStyle = '#cfe7ff';
      ctx.font = '7px monospace';
      ctx.textBaseline = 'middle';
      ctx.fillText(labels[i], x + 4, y + 9);
    }

    // Pause hint
    ctx.fillStyle = '#8aa9c9';
    ctx.font = '8px monospace';
    ctx.fillText('Z: TIRO  X: POWER  P: PAUSA', 6, y - 4);
  }
}


