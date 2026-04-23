/**
 * background.js
 * -------------
 * Parallax-Hintergrund für die Unterwasserwelt - mit Theme-Support.
 *
 * Themes:
 *   - reef       (Level 1) warmes Sonnenuntergangs-Riff
 *   - underworld (Level 2) düstere Neon-Algen-Stadt
 *   - ruins      (Level 3) offener Ozean mit stürmischen Ruinen
 *   - abyss      (Level 4) schwarze Tiefsee mit Anglerfischen
 *   - volcano    (Level 5) glühender Vulkan mit Lava-Partikeln
 *
 * Ebenen pro Theme (variieren):
 *   Wasser-Gradient, Lichtstrahlen, ferne Kreaturen, Kelp/Ruinen,
 *   Felsen/Boden, Blasen/Partikel
 */
(function (global) {
  'use strict';

  const THEMES = {
    reef: {
      water:    ['#ffb57d', '#1fa8c7', '#0f7a9c'],
      lightRays: true,
      kelpHue: 120,
      rockHue: 30,
      rockSat: 30,
      particleColor: 'rgba(255,255,255,0.4)',
      particleType: 'bubble',
      farCreatures: 'smallfish',
    },
    underworld: {
      water:    ['#2b1055', '#1a0d3a', '#0a0420'],
      lightRays: false,
      kelpHue: 280,
      rockHue: 250,
      rockSat: 30,
      particleColor: 'rgba(180, 120, 255, 0.5)',
      particleType: 'bubble',
      farCreatures: 'skeleton',
    },
    ruins: {
      water:    ['#4a6378', '#2c4a65', '#0f2940'],
      lightRays: true,
      kelpHue: 195,
      rockHue: 220,
      rockSat: 15,
      particleColor: 'rgba(80, 80, 120, 0.6)',
      particleType: 'ink',
      farCreatures: 'jellyfish',
    },
    abyss: {
      water:    ['#050510', '#030208', '#000000'],
      lightRays: false,
      kelpHue: 200,
      rockHue: 220,
      rockSat: 8,
      particleColor: 'rgba(255, 230, 130, 0.85)',
      particleType: 'angler',
      farCreatures: 'mutant',
    },
    volcano: {
      water:    ['#4d0c0c', '#2a0606', '#150000'],
      lightRays: false,
      kelpHue: 15,
      rockHue: 10,
      rockSat: 40,
      particleColor: 'rgba(255, 130, 40, 0.8)',
      particleType: 'ember',
      farCreatures: 'magma',
    },
    sky: { // Happy-End-Theme
      water:    ['#ffd89e', '#87ceeb', '#4aa3d4'],
      lightRays: true,
      kelpHue: 80,
      rockHue: 40,
      rockSat: 60,
      particleColor: 'rgba(255, 255, 200, 0.8)',
      particleType: 'bubble',
      farCreatures: 'dolphin',
    },
  };

  class Background {
    constructor(canvasWidth, canvasHeight) {
      this.w = canvasWidth;
      this.h = canvasHeight;

      this.themeName = 'reef';
      this.theme = THEMES.reef;

      this.depthLevel = 0;

      this.farFish = this._initFarFish(5);
      this.kelp = this._initKelp(7);
      this.rocks = this._initRocks(4);
      this.particles = this._initParticles(18);

      this.lightOffset = 0;
    }

    setTheme(name) {
      if (THEMES[name]) {
        this.themeName = name;
        this.theme = THEMES[name];
        // Parteien neu initialisieren für Theme-spezifische Farben
        this.farFish = this._initFarFish(5);
      }
    }

    _initFarFish(n) {
      const arr = [];
      for (let i = 0; i < n; i++) {
        arr.push({
          x: Math.random() * this.w,
          y: 80 + Math.random() * (this.h - 200),
          size: 6 + Math.random() * 8,
          speed: 0.15 + Math.random() * 0.35,
          dir: Math.random() < 0.5 ? -1 : 1,
          wobble: Math.random() * Math.PI * 2,
        });
      }
      return arr;
    }

    _initKelp(n) {
      const arr = [];
      for (let i = 0; i < n; i++) {
        arr.push({
          x: (this.w / n) * i + Math.random() * 40,
          height: 100 + Math.random() * 140,
          sway: Math.random() * Math.PI * 2,
        });
      }
      return arr;
    }

    _initRocks(n) {
      const arr = [];
      for (let i = 0; i < n; i++) {
        arr.push({
          x: Math.random() * this.w * 1.5,
          width: 60 + Math.random() * 80,
          height: 30 + Math.random() * 50,
        });
      }
      return arr;
    }

    _initParticles(n) {
      const arr = [];
      for (let i = 0; i < n; i++) {
        arr.push(this._spawnParticle(true));
      }
      return arr;
    }

    _spawnParticle(initial) {
      return {
        x: Math.random() * this.w,
        y: initial ? Math.random() * this.h : this.h + 10,
        r: 2 + Math.random() * 5,
        speed: 0.4 + Math.random() * 0.8,
        sway: Math.random() * Math.PI * 2,
      };
    }

    setDepth(level) {
      this.depthLevel = Math.max(0, Math.min(3, level));
    }

    update(dt, gameSpeed) {
      const baseSpeed = Math.abs(gameSpeed);

      this.farFish.forEach((f) => {
        f.x += (f.speed * f.dir * dt) - baseSpeed * 0.05 * dt;
        f.wobble += 0.04 * dt;
        if (f.x < -20) f.x = this.w + 20;
        if (f.x > this.w + 20) f.x = -20;
      });

      this.kelp.forEach((k) => {
        k.x -= baseSpeed * 0.3 * dt;
        k.sway += 0.03 * dt;
        if (k.x < -30) k.x += this.w + 60;
      });

      this.rocks.forEach((r) => {
        r.x -= baseSpeed * 0.6 * dt;
        if (r.x + r.width < 0) r.x = this.w + Math.random() * 200;
      });

      this.particles.forEach((b, i) => {
        b.y -= b.speed * dt;
        b.x += Math.sin(b.sway) * 0.3 * dt;
        b.sway += 0.05 * dt;
        if (b.y < -10) {
          this.particles[i] = this._spawnParticle(false);
        }
      });

      this.lightOffset += 0.005 * dt;
    }

    draw(ctx) {
      this._drawWater(ctx);
      if (this.theme.lightRays) this._drawLightRays(ctx);
      this.farFish.forEach((f) => this._drawFarCreature(ctx, f));
      this.kelp.forEach((k) => this._drawKelp(ctx, k));
      this._drawSand(ctx);
      this.rocks.forEach((r) => this._drawRock(ctx, r));
      this.particles.forEach((b) => this._drawParticle(ctx, b));
    }

    _drawWater(ctx) {
      const c = this.theme.water;
      const grad = ctx.createLinearGradient(0, 0, 0, this.h);
      grad.addColorStop(0, c[0]);
      grad.addColorStop(0.5, c[1]);
      grad.addColorStop(1, c[2]);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, this.w, this.h);

      // Depth-Overlay verdunkelt zusätzlich bei Story-Mode-Levels
      if (this.depthLevel > 0) {
        ctx.fillStyle = `rgba(0,0,0,${this.depthLevel * 0.08})`;
        ctx.fillRect(0, 0, this.w, this.h);
      }
    }

    _drawLightRays(ctx) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = 0.12;
      for (let i = 0; i < 4; i++) {
        const x = ((i / 4) + this.lightOffset * 0.02) * this.w;
        ctx.fillStyle = 'rgba(255, 255, 220, 0.6)';
        ctx.beginPath();
        ctx.moveTo(x % this.w, 0);
        ctx.lineTo((x % this.w) + 30, 0);
        ctx.lineTo((x % this.w) + 90, this.h * 0.6);
        ctx.lineTo((x % this.w) - 30, this.h * 0.6);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
    }

    _drawFarCreature(ctx, f) {
      ctx.save();
      ctx.translate(f.x, f.y + Math.sin(f.wobble) * 4);
      ctx.scale(f.dir, 1);

      switch (this.theme.farCreatures) {
        case 'skeleton': {
          ctx.strokeStyle = 'rgba(220, 220, 230, 0.4)';
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.ellipse(0, 0, f.size, f.size * 0.5, 0, 0, Math.PI * 2);
          ctx.stroke();
          ctx.beginPath();
          for (let i = -f.size * 0.7; i < f.size; i += 3) {
            ctx.moveTo(i, -f.size * 0.4);
            ctx.lineTo(i, f.size * 0.4);
          }
          ctx.stroke();
          break;
        }
        case 'jellyfish': {
          ctx.fillStyle = 'rgba(180, 220, 255, 0.25)';
          ctx.beginPath();
          ctx.arc(0, 0, f.size, Math.PI, 0);
          ctx.fill();
          ctx.strokeStyle = 'rgba(180, 220, 255, 0.4)';
          ctx.lineWidth = 1;
          for (let i = -2; i <= 2; i++) {
            ctx.beginPath();
            ctx.moveTo(i * 3, 0);
            ctx.quadraticCurveTo(i * 3 + 2, f.size * 0.6, i * 3, f.size * 1.2);
            ctx.stroke();
          }
          break;
        }
        case 'mutant': {
          ctx.fillStyle = 'rgba(160, 50, 50, 0.35)';
          ctx.beginPath();
          ctx.ellipse(0, 0, f.size * 1.2, f.size * 0.6, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = 'rgba(255, 230, 130, 0.9)';
          ctx.beginPath();
          ctx.arc(f.size * 0.5, -f.size * 0.2, 1.5, 0, Math.PI * 2);
          ctx.fill();
          break;
        }
        case 'magma': {
          ctx.fillStyle = 'rgba(255, 90, 30, 0.6)';
          ctx.beginPath();
          ctx.arc(0, 0, f.size, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = 'rgba(255, 200, 80, 0.8)';
          ctx.beginPath();
          ctx.arc(-f.size * 0.2, -f.size * 0.2, f.size * 0.5, 0, Math.PI * 2);
          ctx.fill();
          break;
        }
        case 'dolphin': {
          ctx.fillStyle = 'rgba(80, 100, 130, 0.55)';
          ctx.beginPath();
          ctx.ellipse(0, 0, f.size * 1.4, f.size * 0.5, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.beginPath();
          ctx.moveTo(-f.size * 1.2, 0);
          ctx.lineTo(-f.size * 1.6, -f.size * 0.5);
          ctx.lineTo(-f.size * 1.6, f.size * 0.5);
          ctx.closePath();
          ctx.fill();
          break;
        }
        default: { // smallfish
          ctx.fillStyle = 'rgba(255,255,255,0.18)';
          ctx.beginPath();
          ctx.ellipse(0, 0, f.size, f.size * 0.5, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.beginPath();
          ctx.moveTo(-f.size, 0);
          ctx.lineTo(-f.size - 4, -f.size * 0.4);
          ctx.lineTo(-f.size - 4, f.size * 0.4);
          ctx.closePath();
          ctx.fill();
        }
      }
      ctx.restore();
    }

    _drawKelp(ctx, k) {
      const baseY = this.h - 15;
      const topY = baseY - k.height;
      const hue = this.theme.kelpHue;
      ctx.save();
      ctx.strokeStyle = `hsla(${hue}, 55%, 25%, 0.85)`;
      ctx.fillStyle = `hsla(${hue}, 60%, 20%, 0.75)`;
      ctx.lineWidth = 6;
      ctx.lineCap = 'round';

      const sway = Math.sin(k.sway) * 8;
      ctx.beginPath();
      ctx.moveTo(k.x, baseY);
      ctx.quadraticCurveTo(k.x + sway, (baseY + topY) / 2, k.x + sway * 1.5, topY);
      ctx.stroke();

      for (let i = 1; i <= 4; i++) {
        const t = i / 5;
        const yy = baseY + (topY - baseY) * t;
        const xx = k.x + sway * t * 1.5;
        ctx.beginPath();
        ctx.ellipse(xx + (i % 2 ? 8 : -8), yy, 10, 4, i % 2 ? 0.5 : -0.5, 0, Math.PI * 2);
        ctx.fill();
      }

      // In Underworld/Abyss: Neon-Glow
      if (this.themeName === 'underworld' || this.themeName === 'abyss') {
        ctx.strokeStyle = `hsla(${hue}, 100%, 70%, 0.5)`;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(k.x, baseY);
        ctx.quadraticCurveTo(k.x + sway, (baseY + topY) / 2, k.x + sway * 1.5, topY);
        ctx.stroke();
      }
      ctx.restore();
    }

    _drawSand(ctx) {
      const sandY = this.h - 15;
      const hue = this.theme.rockHue;
      const sat = this.theme.rockSat;
      ctx.fillStyle = `hsl(${hue}, ${sat}%, 30%)`;
      ctx.fillRect(0, sandY, this.w, 15);

      ctx.fillStyle = `hsl(${hue}, ${sat + 10}%, 22%)`;
      ctx.beginPath();
      ctx.moveTo(0, sandY);
      for (let x = 0; x <= this.w; x += 20) {
        ctx.lineTo(x, sandY + Math.sin(x * 0.1) * 3);
      }
      ctx.lineTo(this.w, this.h);
      ctx.lineTo(0, this.h);
      ctx.closePath();
      ctx.fill();

      // Lava-Glow in Volcano-Theme
      if (this.themeName === 'volcano') {
        const glow = ctx.createLinearGradient(0, sandY - 20, 0, this.h);
        glow.addColorStop(0, 'rgba(255, 100, 40, 0)');
        glow.addColorStop(1, 'rgba(255, 100, 40, 0.6)');
        ctx.fillStyle = glow;
        ctx.fillRect(0, sandY - 20, this.w, this.h - sandY + 20);
      }
    }

    _drawRock(ctx, r) {
      const y = this.h - 15 - r.height;
      const hue = this.theme.rockHue;
      const sat = this.theme.rockSat;
      const grad = ctx.createLinearGradient(r.x, y, r.x, y + r.height);
      grad.addColorStop(0, `hsl(${hue}, ${sat}%, 35%)`);
      grad.addColorStop(1, `hsl(${hue}, ${sat + 5}%, 18%)`);
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(r.x, this.h - 15);
      ctx.quadraticCurveTo(r.x + r.width * 0.2, y - 5, r.x + r.width * 0.5, y);
      ctx.quadraticCurveTo(r.x + r.width * 0.8, y - 3, r.x + r.width, this.h - 15);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = 'rgba(255,255,255,0.08)';
      ctx.beginPath();
      ctx.moveTo(r.x + r.width * 0.1, this.h - 20);
      ctx.quadraticCurveTo(r.x + r.width * 0.3, y + 5, r.x + r.width * 0.5, y + 5);
      ctx.lineTo(r.x + r.width * 0.4, y + 15);
      ctx.quadraticCurveTo(r.x + r.width * 0.2, y + 20, r.x + r.width * 0.1, y + 30);
      ctx.closePath();
      ctx.fill();
    }

    _drawParticle(ctx, b) {
      ctx.save();
      switch (this.theme.particleType) {
        case 'ember':
          ctx.fillStyle = 'rgba(255, 180, 50, 0.9)';
          ctx.shadowColor = 'rgba(255, 100, 20, 0.9)';
          ctx.shadowBlur = 8;
          ctx.beginPath();
          ctx.arc(b.x, b.y, b.r * 0.6, 0, Math.PI * 2);
          ctx.fill();
          break;
        case 'angler':
          ctx.fillStyle = 'rgba(255, 230, 140, 0.85)';
          ctx.shadowColor = 'rgba(255, 230, 140, 0.9)';
          ctx.shadowBlur = 12;
          ctx.beginPath();
          ctx.arc(b.x, b.y, b.r * 0.5, 0, Math.PI * 2);
          ctx.fill();
          break;
        case 'ink':
          ctx.fillStyle = 'rgba(30, 20, 60, 0.5)';
          ctx.beginPath();
          ctx.arc(b.x, b.y, b.r * 1.4, 0, Math.PI * 2);
          ctx.fill();
          break;
        default: // bubble
          ctx.strokeStyle = 'rgba(255,255,255,0.35)';
          ctx.fillStyle = 'rgba(255,255,255,0.15)';
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = 'rgba(255,255,255,0.5)';
          ctx.beginPath();
          ctx.arc(b.x - b.r * 0.3, b.y - b.r * 0.3, b.r * 0.25, 0, Math.PI * 2);
          ctx.fill();
      }
      ctx.restore();
    }
  }

  global.Background = Background;
  global.BG_THEMES = THEMES;
})(window);
