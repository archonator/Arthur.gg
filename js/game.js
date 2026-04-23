/**
 * game.js
 * -------
 * Zentrale Game-Engine für "Arthurs Bossfight".
 *
 * Modi:
 *   endless - klassisches Flappy mit 3 Schwierigkeiten
 *   story   - 5-Level-Kampagne mit Cutscenes und Bosskämpfen
 *
 * States:
 *   menu / cutscene / playing / boss / paused / gameOver / levelComplete / victory
 */
(function (global) {
  'use strict';

  const STATES = {
    MENU: 'menu',
    CUTSCENE: 'cutscene',
    PLAYING: 'playing',
    BOSS: 'boss',
    PAUSED: 'paused',
    GAME_OVER: 'gameOver',
    LEVEL_COMPLETE: 'levelComplete',
    VICTORY: 'victory',
  };

  const MODES = {
    ENDLESS: 'endless',
    STORY: 'story',
  };

  const DIFFICULTY_CONFIG = {
    easy:   { speed: -2.0, gapSize: 170, spawnInterval: 150, hazardAmp: 0,  hazardSpeed: 0 },
    normal: { speed: -2.6, gapSize: 140, spawnInterval: 130, hazardAmp: 0,  hazardSpeed: 0 },
    hard:   { speed: -3.2, gapSize: 120, spawnInterval: 115, hazardAmp: 40, hazardSpeed: 0.04 },
  };

  class Game {
    constructor(canvas) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d');
      this.w = canvas.width;
      this.h = canvas.height;

      this.bg = new Background(this.w, this.h);
      this.player = new Arthur({ x: this.w * 0.28, y: this.h / 2, radius: 16 });
      this.cutscene = new Cutscene(canvas);
      this.pipes = [];
      this.pearls = [];
      this.enemies = [];
      this.projectiles = [];
      this.enemyProjectiles = [];
      this.particles = [];
      this.shootCooldown = 0;
      this.enemySpawnCounter = 0;
      this.boss = null;

      this.state = STATES.MENU;
      this.mode = MODES.ENDLESS;
      this.difficulty = 'easy';
      this.levelIndex = 0;
      this.score = 0;
      this.levelScore = 0;
      this.bestScore = 0;

      // Power-Ups
      this.shield = false;        // 1x Schild
      this.oxygenCharges = 0;     // 2x Schild (Sauerstoff)
      this.inkcloudTimer = 0;     // unsichtbar (Tintenwolke)

      this.shieldFlashPhase = 0;
      this.frameCounter = 0;
      this.spawnCounter = 0;

      // Juice
      this.shakeTime = 0;
      this.shakeAmp = 0;
      this.damageFlash = 0;        // kurzer roter Blitz
      this.vignettePulse = 0;

      // Combo
      this.combo = 0;
      this.bestCombo = 0;
      this.comboFlash = 0;

      this.lastTime = 0;
      this._animFrame = null;

      this.onScoreChange = null;
      this.onGameOver = null;
      this.onStateChange = null;
      this.onLevelChange = null;

      this.STATES = STATES;
      this.MODES = MODES;
    }

    start() {
      this.lastTime = performance.now();
      const loop = (now) => {
        const dt = Math.min((now - this.lastTime) / (1000 / 60), 3);
        this.lastTime = now;
        this.update(dt);
        this.draw();
        this._animFrame = requestAnimationFrame(loop);
      };
      this._animFrame = requestAnimationFrame(loop);
    }

    setDifficulty(d) {
      if (DIFFICULTY_CONFIG[d]) {
        this.difficulty = d;
        this.bestScore = Storage.getBestScore(d);
      }
    }

    // ---------- Endless Mode ----------

    startEndlessRun() {
      this.mode = MODES.ENDLESS;
      this.player.reset();
      this.pipes = [];
      this.pearls = [];
      this.enemies = [];
      this.projectiles = [];
      this.enemyProjectiles = [];
      this.particles = [];
      this.shootCooldown = 0;
      this.enemySpawnCounter = 0;
      this.boss = null;
      this.score = 0;
      this.levelScore = 0;
      this.shield = false;
      this.oxygenCharges = 0;
      this.inkcloudTimer = 0;
      this.frameCounter = 0;
      this.spawnCounter = 0;
      this.combo = 0;
      this.comboFlash = 0;
      this.shakeTime = 0;
      this.shakeAmp = 0;
      this.damageFlash = 0;
      this.bg.setTheme('reef');
      this.bg.setDepth(0);
      this.bestScore = Storage.getBestScore(this.difficulty);
      this._setState(STATES.PLAYING);
      if (this.onScoreChange) this.onScoreChange(0);
    }

    // ---------- Story Mode ----------

    startStoryMode() {
      this.mode = MODES.STORY;
      this.levelIndex = 0;
      this._beginCurrentLevelIntro();
    }

    _beginCurrentLevelIntro() {
      const level = Story.getLevel(this.levelIndex);
      if (!level) {
        this._beginEpilogue();
        return;
      }
      this._setState(STATES.CUTSCENE);
      if (this.onLevelChange) this.onLevelChange(level);
      this.cutscene.start(level.intro, () => {
        this._beginLevelPlay();
      });
    }

    _beginLevelPlay() {
      const level = Story.getLevel(this.levelIndex);
      this.player.reset();
      this.pipes = [];
      this.pearls = [];
      this.enemies = [];
      this.projectiles = [];
      this.enemyProjectiles = [];
      this.particles = [];
      this.shootCooldown = 0;
      this.enemySpawnCounter = 0;
      this.boss = null;
      this.levelScore = 0;
      this.shield = false;
      this.oxygenCharges = 0;
      this.inkcloudTimer = 0;
      this.frameCounter = 0;
      this.spawnCounter = 0;
      this.combo = 0;
      this.comboFlash = 0;
      this.shakeTime = 0;
      this.shakeAmp = 0;
      this.damageFlash = 0;
      this.bg.setTheme(level.theme);
      this.bg.setDepth(0);
      this._setState(STATES.PLAYING);
      if (this.onScoreChange) this.onScoreChange(0);
    }

    _onLevelTargetReached() {
      const level = Story.getLevel(this.levelIndex);
      if (level.boss) {
        this._beginBossFight(level.boss);
      } else {
        this._beginLevelOutro();
      }
    }

    _beginBossFight(bossCfg) {
      // Keine neuen Pipes - nur Boss
      this.pipes = [];
      this.enemies = [];
      this.projectiles = [];
      this.enemyProjectiles = [];
      this.boss = new Boss(bossCfg.type, this.w, this.h);
      this._setState(STATES.BOSS);
    }

    _beginLevelOutro() {
      const level = Story.getLevel(this.levelIndex);
      this._setState(STATES.CUTSCENE);
      this.cutscene.start(level.outro, () => {
        this.levelIndex++;
        this._beginCurrentLevelIntro();
      });
    }

    _beginEpilogue() {
      this.bg.setTheme('sky');
      this._setState(STATES.CUTSCENE);
      this.cutscene.start(Story.EPILOGUE, () => {
        this._setState(STATES.VICTORY);
      });
    }

    pause() {
      if (this.state === STATES.PLAYING || this.state === STATES.BOSS) {
        this._prevState = this.state;
        this._setState(STATES.PAUSED);
      }
    }

    resume() {
      if (this.state === STATES.PAUSED) {
        this._setState(this._prevState || STATES.PLAYING);
      }
    }

    returnToMenu() {
      this._setState(STATES.MENU);
    }

    onFlap() {
      if (this.state === STATES.PLAYING || this.state === STATES.BOSS) {
        this.player.flap();
        Sound.flap();
      } else if (this.state === STATES.CUTSCENE) {
        this.cutscene.advance();
      } else if (this.state === STATES.LEVEL_COMPLETE) {
        this._beginLevelOutro();
      } else if (this.state === STATES.VICTORY) {
        this.returnToMenu();
        if (this.onGameOver) this.onGameOver({ victory: true });
      }
    }

    /**
     * Spieler aktiviert manuell einen Leuchtblitz (automatisch beim Aufsammeln).
     * Trifft aktiven Boss und zerstört Projektile.
     */
    useLightflash() {
      if (this.boss) {
        const defeated = this.boss.takeHit();
        this.boss.projectiles = []; // Projektile zerstören
        Sound.hit();
        if (defeated) {
          Sound.score();
          this._onBossDefeated();
        }
      }
    }

    _onBossDefeated() {
      this._beginLevelOutro();
    }

    _setState(s) {
      this.state = s;
      if (this.onStateChange) this.onStateChange(s);
    }

    update(dt) {
      // Hintergrund-Animation immer
      const bgSpeed = (this.state === STATES.PLAYING || this.state === STATES.BOSS)
        ? this._currentSpeed()
        : -0.8;
      this.bg.update(dt, bgSpeed);

      if (this.state === STATES.CUTSCENE) {
        this.cutscene.update(dt);
        return;
      }

      if (this.state !== STATES.PLAYING && this.state !== STATES.BOSS) return;

      this.frameCounter += dt;

      // Juice-Timer
      if (this.shakeTime > 0) this.shakeTime = Math.max(0, this.shakeTime - dt);
      if (this.damageFlash > 0) this.damageFlash = Math.max(0, this.damageFlash - dt * 0.05);
      if (this.comboFlash > 0) this.comboFlash = Math.max(0, this.comboFlash - dt * 0.05);
      this.vignettePulse += 0.08 * dt;

      // Partikel updaten
      for (let i = this.particles.length - 1; i >= 0; i--) {
        this.particles[i].update(dt);
        if (this.particles[i].isDead()) this.particles.splice(i, 1);
      }

      // Tintenwolken-Timer
      if (this.inkcloudTimer > 0) {
        this.inkcloudTimer = Math.max(0, this.inkcloudTimer - dt);
      }

      // Player
      this.player.update(dt);
      if (this.player.y - this.player.radius < 0) {
        this.player.y = this.player.radius;
        this.player.vy = 0;
      }
      const floorY = this.h - 15;
      if (this.player.y + this.player.radius > floorY) {
        this._hit();
        return;
      }

      if (this.state === STATES.PLAYING) {
        this._updatePlaying(dt);
      } else if (this.state === STATES.BOSS) {
        this._updateBoss(dt);
      }

      this.shieldFlashPhase += 0.12 * dt;
    }

    _updatePlaying(dt) {
      this.spawnCounter += dt;
      const cfg = this._currentPipeCfg();
      if (this.spawnCounter >= cfg.spawnInterval) {
        this._spawnPipe(cfg);
        this.spawnCounter = 0;
      }

      // Pipes
      for (let i = this.pipes.length - 1; i >= 0; i--) {
        const p = this.pipes[i];
        p.update(dt);

        if (p.hasBeenPassed(this.player.x)) {
          p.scored = true;
          this.score += 1;
          this.levelScore += 1;
          Sound.score();
          this._incCombo();
          this._burstParticles(this.player.x + 20, this.player.y, '#f4a261', 6);
          this._onScoreUpdate();

          if (this.mode === MODES.STORY) {
            const level = Story.getLevel(this.levelIndex);
            if (level && this.levelScore >= level.scoreToBeat && this.state === STATES.PLAYING) {
              this._onLevelTargetReached();
              return;
            }
          }
        }

        if (!this._isInvisible() && p.collidesWith(this.player.getBounds())) {
          if (this._consumeDefense()) {
            Sound.hit();
            this._onPlayerDamaged(4, 14);
            this.pipes.splice(i, 1);
            continue;
          } else {
            this._hit();
            return;
          }
        }

        if (p.isOffscreen()) {
          this.pipes.splice(i, 1);
        }
      }

      this._updatePearls(dt);
      if (this._updateEnemies(dt)) return;
    }

    _updateBoss(dt) {
      if (!this.boss) return;
      this.boss.update(dt);

      // Ausweich-Sieg: Timer abgelaufen
      if (this.boss.isTimeUp()) {
        this.boss.defeated = true;
        Sound.score();
        this._triggerShake(8, 24);
        this._burstParticles(this.boss.x || this.w / 2, this.boss.y || this.h / 2, '#ffd700', 24);
        this._onBossDefeated();
        return;
      }

      // Projektil-Kollisionen
      const projs = this.boss.getProjectiles();
      for (let i = projs.length - 1; i >= 0; i--) {
        const p = projs[i];
        const b = this.player.getBounds();
        const dx = p.x - b.cx;
        const dy = p.y - b.cy;
        const rr = p.r + b.r;
        if (!this._isInvisible() && (dx * dx + dy * dy) < rr * rr) {
          this.boss.removeProjectile(i);
          if (this._consumeDefense()) {
            Sound.hit();
            this._onPlayerDamaged(4, 14);
          } else {
            this._hit();
            return;
          }
        }
      }

      // Boss-Körper
      if (!this._isInvisible() && this.boss.collidesWithBody(this.player.getBounds())) {
        if (this._consumeDefense()) {
          Sound.hit();
          this._onPlayerDamaged(5, 16);
        } else {
          this._hit();
          return;
        }
      }

      // Auch im Boss-Kampf Perlen sammeln
      this._updatePearls(dt);

      // Ab und zu Leuchtblitze droppen während des Boss-Kampfes
      if (this.frameCounter % 200 < 1) {
        this._spawnLightflash();
      }
    }

    _currentEnemyCfg() {
      if (this.mode !== MODES.STORY) return null;
      const level = Story.getLevel(this.levelIndex);
      return level && level.enemyConfig ? level.enemyConfig : null;
    }

    _spawnEnemy(cfg) {
      const pool = cfg.types || ['piranha'];
      const pick = pool[Math.floor(Math.random() * pool.length)];

      if (pick === 'jellyfish_swarm') {
        // 3 Quallen kurz hintereinander in versetzten Bahnen
        const baseY = 100 + Math.random() * (this.h - 220);
        for (let k = 0; k < 3; k++) {
          this.enemies.push(createEnemy('jellyfish', {
            x: this.w + 30 + k * 35,
            y: baseY + (k - 1) * 40,
            speed: cfg.speed * 0.6,
          }));
        }
        return;
      }

      const margin = 60;
      const y = margin + Math.random() * (this.h - margin * 2);
      const base = { x: this.w + 30, y, speed: cfg.speed, hp: cfg.hp, wobble: cfg.wobble };
      this.enemies.push(createEnemy(pick, base));
    }

    _shoot() {
      const b = this.player.getBounds();
      this.projectiles.push(new Projectile({
        x: b.cx + b.r + 2,
        y: b.cy + 2,
        speed: 7,
      }));
      Sound.flap();
    }

    /**
     * Gegner spawnen/updaten, Projektile updaten, Treffer auswerten.
     * Returns true wenn Spieler getroffen und das Spiel vorbei ist.
     */
    _updateEnemies(dt) {
      const cfg = this._currentEnemyCfg();

      // Auto-Shoot, aber nur wenn auf diesem Level Feinde moeglich sind
      if (cfg) {
        this.shootCooldown -= dt;
        if (this.shootCooldown <= 0) {
          this._shoot();
          this.shootCooldown = 36; // ~0.6s bei 60fps
        }

        // Enemy-Spawn
        this.enemySpawnCounter += dt;
        if (this.enemySpawnCounter >= cfg.spawnInterval) {
          this._spawnEnemy(cfg);
          this.enemySpawnCounter = 0;
        }
      }

      // Spieler-Projektile updaten + Feinde treffen
      for (let i = this.projectiles.length - 1; i >= 0; i--) {
        const pr = this.projectiles[i];
        pr.update(dt);

        for (let j = 0; j < this.enemies.length; j++) {
          const en = this.enemies[j];
          if (en.dying) continue;
          if (en.collidesWithCircle(pr.x, pr.y, pr.radius)) {
            pr.dead = true;
            const killed = en.takeHit();
            if (killed) {
              const bonus = en.scoreValue || 1;
              this.score += bonus;
              this.levelScore += bonus;
              this._incCombo();
              this._burstParticles(en.x, en.y, this._particleColorFor(en.type), 14);
              this._triggerShake(2 + (bonus > 1 ? 2 : 0), 6);
              this._onScoreUpdate();
              Sound.score();
            } else {
              this._burstParticles(pr.x, pr.y, '#ffffff', 4);
              Sound.hit();
            }
            break;
          }
        }

        if (pr.isOffscreen(this.w)) {
          this.projectiles.splice(i, 1);
        }
      }

      // Feinde updaten + Kollision mit Spieler, Feind-Projektile sammeln
      for (let i = this.enemies.length - 1; i >= 0; i--) {
        const en = this.enemies[i];
        en.update(dt);

        // Feind schiesst eventuell
        if (typeof en.shoots === 'function') {
          const shot = en.shoots(this.w);
          if (shot) this.enemyProjectiles.push(shot);
        }

        if (!en.dying && !this._isInvisible()) {
          const b = this.player.getBounds();
          if (en.collidesWithCircle(b.cx, b.cy, b.r)) {
            if (this._consumeDefense()) {
              Sound.hit();
              this._onPlayerDamaged(6, 16);
              en.takeHit();
              en.takeHit(); // sofort killen bei Schild-Rempler
            } else {
              this._hit();
              return true;
            }
          }
        }

        if (en.isOffscreen()) {
          this.enemies.splice(i, 1);
        }
      }

      // Feind-Projektile updaten + Treffer am Spieler
      for (let i = this.enemyProjectiles.length - 1; i >= 0; i--) {
        const ep = this.enemyProjectiles[i];
        ep.update(dt);
        if (!this._isInvisible()) {
          const b = this.player.getBounds();
          const dx = ep.x - b.cx, dy = ep.y - b.cy, rr = ep.radius + b.r;
          if (dx * dx + dy * dy < rr * rr) {
            this.enemyProjectiles.splice(i, 1);
            if (this._consumeDefense()) {
              Sound.hit();
              this._onPlayerDamaged(5, 14);
            } else {
              this._hit();
              return true;
            }
            continue;
          }
        }
        if (ep.isOffscreen(this.w)) this.enemyProjectiles.splice(i, 1);
      }

      return false;
    }

    // ---------- Juice-Helfer ----------

    _triggerShake(amp, dur) {
      if (amp > this.shakeAmp) this.shakeAmp = amp;
      if (dur > this.shakeTime) this.shakeTime = dur;
    }

    _burstParticles(x, y, color, count) {
      for (let i = 0; i < count; i++) {
        const ang = Math.random() * Math.PI * 2;
        const spd = 1.5 + Math.random() * 3;
        this.particles.push(new Particle({
          x, y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - 0.5,
          life: 18 + Math.random() * 14,
          size: 2 + Math.random() * 2,
          color,
          gravity: 0.03,
        }));
      }
    }

    _particleColorFor(type) {
      switch (type) {
        case 'shark': return '#90a4ae';
        case 'eel': return '#fff176';
        case 'jellyfish': return '#ce93d8';
        case 'piranha':
        default: return '#ff8a65';
      }
    }

    _onPlayerDamaged(shakeAmp, shakeDur) {
      this._triggerShake(shakeAmp, shakeDur);
      this.damageFlash = 1;
      this._resetCombo();
      const b = this.player.getBounds();
      this._burstParticles(b.cx, b.cy, '#ffffff', 10);
    }

    _incCombo() {
      this.combo += 1;
      if (this.combo > this.bestCombo) this.bestCombo = this.combo;
      this.comboFlash = 1;
    }

    _resetCombo() {
      this.combo = 0;
    }

    _updatePearls(dt) {
      for (let i = this.pearls.length - 1; i >= 0; i--) {
        const pl = this.pearls[i];
        pl.update(dt);

        if (pl.collidesWith(this.player.getBounds())) {
          this._onPearlCollected(pl);
          pl.collect();
          this.pearls.splice(i, 1);
          continue;
        }

        if (pl.isOffscreen()) {
          this.pearls.splice(i, 1);
        }
      }
    }

    _onPearlCollected(pl) {
      const s = pl.getScore();
      if (s > 0) {
        this.score += s;
        this.levelScore += s;
        this._onScoreUpdate();
      }

      const power = pl.getPowerup();
      if (power === 'shield') {
        this.shield = true;
      } else if (power === 'oxygen') {
        this.oxygenCharges = 2;
      } else if (power === 'lightflash') {
        this.useLightflash();
      } else if (power === 'inkcloud') {
        this.inkcloudTimer = 180; // ~3s bei 60fps
      }
      Sound.score();
    }

    _spawnPipe(cfg) {
      const minGapY = cfg.gapSize / 2 + 60;
      const maxGapY = this.h - cfg.gapSize / 2 - 80;
      const gapY = minGapY + Math.random() * (maxGapY - minGapY);

      this.pipes.push(new Pipe({
        canvasWidth: this.w,
        canvasHeight: this.h,
        x: this.w + 20,
        gapY,
        gapSize: cfg.gapSize,
        width: 64,
        speed: cfg.speed,
        hazardAmp: cfg.hazardAmp,
        hazardSpeed: cfg.hazardSpeed,
      }));

      this._maybeSpawnPearl(cfg, gapY);
    }

    _maybeSpawnPearl(cfg, gapY) {
      const pool = this._collectiblePool();
      if (!pool || pool.length === 0) return;

      const r = Math.random();
      if (r > 0.55) return; // 45% Chance, dass was gedroppt wird

      // Wähle zufällig aus Pool
      const type = pool[Math.floor(Math.random() * pool.length)];
      const yVariance = (Math.random() - 0.5) * cfg.gapSize * 0.4;
      this.pearls.push(new Pearl({
        x: this.w + 20 + 80,
        y: gapY + yVariance,
        speed: cfg.speed,
        type,
      }));
    }

    _spawnLightflash() {
      const cfg = this._currentPipeCfg();
      const y = 80 + Math.random() * (this.h - 160);
      this.pearls.push(new Pearl({
        x: this.w + 20,
        y,
        speed: cfg.speed * 0.9,
        type: 'lightflash',
      }));
    }

    _collectiblePool() {
      if (this.mode === MODES.STORY) {
        const level = Story.getLevel(this.levelIndex);
        return level ? level.collectibles : ['pearl'];
      }
      // Endless
      return ['pearl', 'pearl', 'treasure', 'shield'];
    }

    _currentPipeCfg() {
      if (this.mode === MODES.STORY) {
        const level = Story.getLevel(this.levelIndex);
        return level ? level.pipeConfig : DIFFICULTY_CONFIG[this.difficulty];
      }
      return DIFFICULTY_CONFIG[this.difficulty];
    }

    _currentSpeed() {
      return this._currentPipeCfg().speed;
    }

    _onScoreUpdate() {
      const depth = Math.min(3, Math.floor((this.mode === MODES.STORY ? this.levelScore : this.score) / 10));
      this.bg.setDepth(depth);
      if (this.onScoreChange) this.onScoreChange(this.mode === MODES.STORY ? this.levelScore : this.score);
    }

    _consumeDefense() {
      if (this.oxygenCharges > 0) {
        this.oxygenCharges -= 1;
        return true;
      }
      if (this.shield) {
        this.shield = false;
        return true;
      }
      return false;
    }

    _isInvisible() {
      return this.inkcloudTimer > 0;
    }

    _hit() {
      this.player.kill();
      Sound.crash();
      this._triggerShake(10, 20);
      this.damageFlash = 1;
      this._resetCombo();
      const b = this.player.getBounds();
      this._burstParticles(b.cx, b.cy, '#ff5252', 22);

      if (this.mode === MODES.ENDLESS) {
        const result = Storage.addScore(this.difficulty, this.score);
        this.bestScore = Storage.getBestScore(this.difficulty);
        this._setState(STATES.GAME_OVER);
        if (this.onGameOver) {
          this.onGameOver({
            score: this.score,
            best: this.bestScore,
            isNewRecord: result.isNewRecord,
            difficulty: this.difficulty,
            mode: 'endless',
          });
        }
      } else {
        // Story: Level fehlgeschlagen
        this._setState(STATES.GAME_OVER);
        if (this.onGameOver) {
          this.onGameOver({
            score: this.levelScore,
            best: 0,
            isNewRecord: false,
            mode: 'story',
            levelFailed: true,
            levelName: Story.getLevel(this.levelIndex).name,
          });
        }
      }
    }

    retryCurrentLevel() {
      if (this.mode === MODES.STORY) {
        this._beginCurrentLevelIntro();
      } else {
        this.startEndlessRun();
      }
    }

    // ---------- Draw ----------

    draw() {
      const ctx = this.ctx;
      ctx.clearRect(0, 0, this.w, this.h);

      // Screen-Shake (nur im Gameplay)
      const shaking = this.shakeTime > 0 && this.shakeAmp > 0 &&
                      (this.state === STATES.PLAYING || this.state === STATES.BOSS);
      if (shaking) {
        ctx.save();
        const intensity = this.shakeAmp * (this.shakeTime / 20);
        const dx = (Math.random() - 0.5) * intensity * 2;
        const dy = (Math.random() - 0.5) * intensity * 2;
        ctx.translate(dx, dy);
      }

      this.bg.draw(ctx);

      this.pipes.forEach((p) => p.draw(ctx));
      this.pearls.forEach((pl) => pl.draw(ctx));
      this.enemies.forEach((en) => en.draw(ctx));
      this.projectiles.forEach((pr) => pr.draw(ctx));
      this.enemyProjectiles.forEach((ep) => ep.draw(ctx));

      if (this.boss) this.boss.draw(ctx);

      // Spieler - unsichtbar oder normal
      if (this._isInvisible()) {
        ctx.save();
        ctx.globalAlpha = 0.3;
        this.player.draw(ctx);
        ctx.restore();
        // Tintenwolken-Aura
        this._drawInkAura(ctx);
      } else {
        if ((this.shield || this.oxygenCharges > 0) &&
            (this.state === STATES.PLAYING || this.state === STATES.BOSS)) {
          this._drawShieldRing(ctx);
        }
        this.player.draw(ctx);
      }

      // Partikel obendrauf
      this.particles.forEach((pt) => pt.draw(ctx));

      if (shaking) ctx.restore();

      // Damage-Vignette (rot) bei Treffer
      if (this.damageFlash > 0 &&
          (this.state === STATES.PLAYING || this.state === STATES.BOSS)) {
        this._drawDamageVignette(ctx);
      }

      // "Bedrohungs"-Vignette wenn ungeschuetzt
      if ((this.state === STATES.PLAYING || this.state === STATES.BOSS) &&
          !this.shield && this.oxygenCharges === 0) {
        this._drawDangerVignette(ctx);
      }

      // Story-Level-Progress-Indikator
      if (this.mode === MODES.STORY &&
          (this.state === STATES.PLAYING || this.state === STATES.BOSS)) {
        this._drawLevelProgress(ctx);
      }

      // Combo-Counter
      if ((this.state === STATES.PLAYING || this.state === STATES.BOSS) && this.combo >= 2) {
        this._drawCombo(ctx);
      }

      if (this.state === STATES.CUTSCENE) {
        this.cutscene.draw();
      }

      if (this.state === STATES.PAUSED) {
        ctx.fillStyle = 'rgba(0,0,0,0.3)';
        ctx.fillRect(0, 0, this.w, this.h);
      }

      if (this.state === STATES.VICTORY) {
        this._drawVictory(ctx);
      }
    }

    _drawDamageVignette(ctx) {
      const a = this.damageFlash;
      ctx.save();
      const g = ctx.createRadialGradient(this.w / 2, this.h / 2, this.w * 0.2, this.w / 2, this.h / 2, this.w * 0.85);
      g.addColorStop(0, 'rgba(255, 0, 0, 0)');
      g.addColorStop(0.6, `rgba(255, 0, 0, ${0.22 * a})`);
      g.addColorStop(1, `rgba(120, 0, 0, ${0.75 * a})`);
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, this.w, this.h);
      ctx.restore();
    }

    _drawDangerVignette(ctx) {
      const pulse = 0.08 + 0.04 * Math.sin(this.vignettePulse);
      ctx.save();
      const g = ctx.createRadialGradient(this.w / 2, this.h / 2, this.w * 0.35, this.w / 2, this.h / 2, this.w * 0.75);
      g.addColorStop(0, 'rgba(0, 0, 0, 0)');
      g.addColorStop(1, `rgba(120, 0, 0, ${pulse})`);
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, this.w, this.h);
      ctx.restore();
    }

    _drawCombo(ctx) {
      const milestone = this.combo >= 10;
      const bigMilestone = this.combo >= 20;
      const scale = 1 + this.comboFlash * 0.35;
      const baseSize = bigMilestone ? 28 : (milestone ? 24 : 20);
      const color = bigMilestone ? '#ffeb3b' : (milestone ? '#ffa726' : '#ffffff');

      ctx.save();
      ctx.translate(this.w - 18, 22);
      ctx.scale(scale, scale);
      ctx.textAlign = 'right';
      ctx.font = `bold ${baseSize}px sans-serif`;
      ctx.strokeStyle = 'rgba(0,0,0,0.65)';
      ctx.lineWidth = 4;
      ctx.strokeText(`x${this.combo}`, 0, 0);
      ctx.fillStyle = color;
      ctx.fillText(`x${this.combo}`, 0, 0);

      ctx.font = 'bold 10px sans-serif';
      ctx.strokeStyle = 'rgba(0,0,0,0.65)';
      ctx.lineWidth = 3;
      ctx.strokeText('COMBO', 0, -baseSize * 0.95);
      ctx.fillStyle = 'rgba(255,255,255,0.85)';
      ctx.fillText('COMBO', 0, -baseSize * 0.95);
      ctx.restore();
    }

    _drawShieldRing(ctx) {
      const b = this.player.getBounds();
      const pulse = 1 + Math.sin(this.shieldFlashPhase) * 0.08;
      const hp = this.oxygenCharges > 0 ? this.oxygenCharges + 1 : 1;
      ctx.save();
      ctx.strokeStyle = hp > 1 ? 'rgba(144, 202, 249, 0.8)' : 'rgba(130, 220, 255, 0.8)';
      ctx.fillStyle = hp > 1 ? 'rgba(144, 202, 249, 0.15)' : 'rgba(130, 220, 255, 0.15)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(b.cx, b.cy, b.r * 1.7 * pulse, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    _drawInkAura(ctx) {
      const b = this.player.getBounds();
      ctx.save();
      ctx.fillStyle = 'rgba(74, 20, 140, 0.5)';
      ctx.beginPath();
      ctx.arc(b.cx, b.cy, b.r * 2.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    _drawLevelProgress(ctx) {
      const level = Story.getLevel(this.levelIndex);
      if (!level) return;
      const ratio = Math.min(1, this.levelScore / level.scoreToBeat);
      const barW = this.w - 40;
      const barH = 6;
      const x = 20;
      const y = 62;

      ctx.save();
      ctx.fillStyle = 'rgba(0,0,0,0.4)';
      ctx.fillRect(x - 1, y - 1, barW + 2, barH + 2);
      ctx.fillStyle = '#333';
      ctx.fillRect(x, y, barW, barH);
      ctx.fillStyle = '#f4a261';
      ctx.fillRect(x, y, barW * ratio, barH);

      ctx.fillStyle = '#fff';
      ctx.strokeStyle = '#000';
      ctx.lineWidth = 3;
      ctx.font = 'bold 12px sans-serif';
      ctx.textAlign = 'center';
      const label = `Level ${level.id}: ${level.name}`;
      ctx.strokeText(label, this.w / 2, y - 6);
      ctx.fillText(label, this.w / 2, y - 6);
      ctx.restore();
    }

    _drawVictory(ctx) {
      ctx.save();
      ctx.fillStyle = 'rgba(0, 100, 160, 0.4)';
      ctx.fillRect(0, 0, this.w, this.h);

      // Sonne
      const sunGrad = ctx.createRadialGradient(this.w * 0.75, 80, 10, this.w * 0.75, 80, 120);
      sunGrad.addColorStop(0, 'rgba(255, 240, 180, 1)');
      sunGrad.addColorStop(1, 'rgba(255, 240, 180, 0)');
      ctx.fillStyle = sunGrad;
      ctx.fillRect(0, 0, this.w, this.h);

      ctx.fillStyle = '#fff';
      ctx.strokeStyle = '#000';
      ctx.lineWidth = 4;
      ctx.font = 'bold 40px sans-serif';
      ctx.textAlign = 'center';
      ctx.strokeText('ENDE', this.w / 2, this.h / 2 - 10);
      ctx.fillText('ENDE', this.w / 2, this.h / 2 - 10);

      ctx.font = '18px sans-serif';
      ctx.lineWidth = 3;
      ctx.strokeText('Tippe zum Hauptmenü', this.w / 2, this.h / 2 + 24);
      ctx.fillText('Tippe zum Hauptmenü', this.w / 2, this.h / 2 + 24);
      ctx.restore();
    }
  }

  global.Game = Game;
  global.GAME_STATES = STATES;
  global.GAME_MODES = MODES;
})(window);
