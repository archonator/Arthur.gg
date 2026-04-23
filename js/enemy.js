/**
 * enemy.js
 * --------
 * Feinde (Piranha, Hai, Elektro-Aal, Qualle), Spieler-Projektile
 * (Blasen-Torpedos), Feind-Projektile (Elektro-Orb) und Partikel
 * fuer das Juice-Paket.
 *
 * Gemeinsame Feind-Schnittstelle:
 *   update(dt) / draw(ctx) / takeHit() -> bool killed
 *   getBounds() -> { cx, cy, r }
 *   collidesWithCircle(cx, cy, r) -> bool
 *   isOffscreen() -> bool
 *   shoots() -> optional: returns new EnemyProjectile oder null
 *   dying, scoreValue
 */
(function (global) {
  'use strict';

  // ------------------- Piranha (Basis-Feind) -------------------

  class Piranha {
    constructor(config) {
      this.type = 'piranha';
      this.x = config.x;
      this.y = config.y;
      this.vx = config.speed != null ? config.speed : -3.0;
      this.baseY = config.y;
      this.phase = Math.random() * Math.PI * 2;
      this.wobble = config.wobble != null ? config.wobble : 8;
      this.wobbleSpeed = 0.05;
      this.radius = config.radius || 14;
      this.hp = config.hp || 1;
      this.maxHp = this.hp;
      this.dying = false;
      this.deathTimer = 0;
      this.hitFlash = 0;
      this.tailPhase = Math.random() * Math.PI * 2;
      this.scoreValue = 1;
    }

    update(dt) {
      if (this.dying) { this.deathTimer += dt; return; }
      this.x += this.vx * dt;
      this.phase += this.wobbleSpeed * dt;
      this.y = this.baseY + Math.sin(this.phase) * this.wobble;
      this.tailPhase += 0.35 * dt;
      if (this.hitFlash > 0) this.hitFlash = Math.max(0, this.hitFlash - dt * 0.08);
    }

    takeHit() {
      if (this.dying) return false;
      this.hp -= 1;
      this.hitFlash = 1;
      if (this.hp <= 0) { this.dying = true; return true; }
      return false;
    }

    shoots() { return null; }

    getBounds() { return { cx: this.x, cy: this.y, r: this.radius }; }

    collidesWithCircle(cx, cy, r) {
      if (this.dying) return false;
      const dx = this.x - cx, dy = this.y - cy, rr = this.radius + r;
      return dx * dx + dy * dy < rr * rr;
    }

    isOffscreen() {
      return this.x < -40 || (this.dying && this.deathTimer > 18);
    }

    draw(ctx) {
      if (this.dying) { _drawExplosion(ctx, this.x, this.y, this.radius, this.deathTimer); return; }
      ctx.save();
      ctx.translate(this.x, this.y);
      const R = this.radius;
      const wag = Math.sin(this.tailPhase * Math.PI * 2) * 0.35;
      ctx.save();
      ctx.translate(R * 0.95, 0);
      ctx.rotate(wag);
      const tailGrad = ctx.createLinearGradient(0, 0, R * 0.6, 0);
      tailGrad.addColorStop(0, '#6a1b1b'); tailGrad.addColorStop(1, '#b93030');
      ctx.fillStyle = tailGrad; ctx.strokeStyle = '#3a0b0b'; ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(R * 0.9, -R * 0.75);
      ctx.lineTo(R * 0.7, 0);
      ctx.lineTo(R * 0.9, R * 0.75);
      ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.restore();

      const flash = this.hitFlash;
      const bodyGrad = ctx.createRadialGradient(R * 0.2, -R * 0.35, 2, 0, 0, R * 1.4);
      bodyGrad.addColorStop(0, flash > 0 ? '#fff' : '#ff8080');
      bodyGrad.addColorStop(0.4, flash > 0 ? '#ffa0a0' : '#c0392b');
      bodyGrad.addColorStop(1, '#6a1b1b');
      ctx.fillStyle = bodyGrad; ctx.strokeStyle = '#3a0b0b'; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.ellipse(0, 0, R * 1.15, R * 0.8, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

      ctx.fillStyle = 'rgba(255,220,220,0.3)';
      ctx.beginPath(); ctx.ellipse(0, R * 0.3, R * 0.85, R * 0.3, 0, 0, Math.PI * 2); ctx.fill();

      ctx.fillStyle = '#8a1f1f'; ctx.strokeStyle = '#3a0b0b'; ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(R * 0.3, -R * 0.7); ctx.lineTo(-R * 0.1, -R * 1.1); ctx.lineTo(-R * 0.35, -R * 0.65);
      ctx.closePath(); ctx.fill(); ctx.stroke();

      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(-R * 0.4, -R * 0.2, R * 0.28, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#3a0b0b'; ctx.lineWidth = 1; ctx.stroke();
      ctx.fillStyle = '#ff3030'; ctx.beginPath(); ctx.arc(-R * 0.46, -R * 0.2, R * 0.18, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#000'; ctx.beginPath(); ctx.arc(-R * 0.5, -R * 0.22, R * 0.1, 0, Math.PI * 2); ctx.fill();

      ctx.fillStyle = '#fff'; ctx.strokeStyle = '#3a0b0b'; ctx.lineWidth = 0.8;
      for (let i = 0; i < 3; i++) {
        const tx = -R * 1.0 + i * R * 0.18;
        ctx.beginPath();
        ctx.moveTo(tx, R * 0.08); ctx.lineTo(tx - R * 0.05, R * 0.25); ctx.lineTo(tx + R * 0.05, R * 0.08);
        ctx.closePath(); ctx.fill(); ctx.stroke();
      }

      ctx.strokeStyle = '#3a0b0b'; ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(-R * 1.05, R * 0.05);
      ctx.quadraticCurveTo(-R * 0.85, R * 0.18, -R * 0.65, R * 0.05);
      ctx.stroke();

      if (this.maxHp > 1) _drawHpDots(ctx, R, this.maxHp, this.hp);
      ctx.restore();
    }
  }

  // ------------------- Hai (Shark) -------------------
  // 3 HP, schwimmt langsam heran und spurtet dann einmal horizontal an.

  class Shark {
    constructor(config) {
      this.type = 'shark';
      this.x = config.x;
      this.y = config.y;
      this.baseY = config.y;
      this.vx = config.speed != null ? config.speed : -2.2;
      this.wobble = 4;
      this.wobbleSpeed = 0.03;
      this.phase = Math.random() * Math.PI * 2;
      this.radius = 22;
      this.hp = 3;
      this.maxHp = 3;
      this.dying = false;
      this.deathTimer = 0;
      this.hitFlash = 0;
      this.tailPhase = 0;
      this.scoreValue = 3;

      // Sprint
      this.sprintTimer = 60 + Math.random() * 60; // ~1-2s bevor Sprint startet
      this.sprinting = false;
      this.sprintCooldown = 180;
    }

    update(dt) {
      if (this.dying) { this.deathTimer += dt; return; }

      this.sprintTimer -= dt;
      if (!this.sprinting && this.sprintTimer <= 0) {
        this.sprinting = true;
        this.sprintCooldown = 50;
      }
      if (this.sprinting) {
        this.sprintCooldown -= dt;
        if (this.sprintCooldown <= 0) {
          this.sprinting = false;
          this.sprintTimer = 150;
        }
      }

      const vx = this.sprinting ? this.vx * 3.2 : this.vx;
      this.x += vx * dt;
      this.phase += this.wobbleSpeed * dt;
      this.y = this.baseY + Math.sin(this.phase) * this.wobble;
      this.tailPhase += (this.sprinting ? 0.8 : 0.3) * dt;
      if (this.hitFlash > 0) this.hitFlash = Math.max(0, this.hitFlash - dt * 0.08);
    }

    takeHit() {
      if (this.dying) return false;
      this.hp -= 1;
      this.hitFlash = 1;
      if (this.hp <= 0) { this.dying = true; return true; }
      return false;
    }

    shoots() { return null; }

    getBounds() { return { cx: this.x, cy: this.y, r: this.radius * 0.85 }; }

    collidesWithCircle(cx, cy, r) {
      if (this.dying) return false;
      const dx = this.x - cx, dy = this.y - cy, rr = this.radius * 0.85 + r;
      return dx * dx + dy * dy < rr * rr;
    }

    isOffscreen() {
      return this.x < -60 || (this.dying && this.deathTimer > 22);
    }

    draw(ctx) {
      if (this.dying) { _drawExplosion(ctx, this.x, this.y, this.radius, this.deathTimer); return; }
      ctx.save();
      ctx.translate(this.x, this.y);
      const R = this.radius;
      const flash = this.hitFlash;

      // Sprint-Glow
      if (this.sprinting) {
        ctx.save();
        ctx.globalAlpha = 0.4;
        const g = ctx.createRadialGradient(0, 0, R * 0.5, 0, 0, R * 1.6);
        g.addColorStop(0, 'rgba(255,255,255,0.6)');
        g.addColorStop(1, 'rgba(100,180,255,0)');
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.arc(0, 0, R * 1.6, 0, Math.PI * 2); ctx.fill();
        ctx.restore();

        // Speedlines
        ctx.strokeStyle = 'rgba(255,255,255,0.7)';
        ctx.lineWidth = 2;
        for (let i = 0; i < 4; i++) {
          const off = i * 6 - 9;
          ctx.beginPath();
          ctx.moveTo(R * 1.3, off);
          ctx.lineTo(R * 2.2, off);
          ctx.stroke();
        }
      }

      // Schwanz (dreieckig)
      const wag = Math.sin(this.tailPhase * Math.PI * 2) * 0.4;
      ctx.save();
      ctx.translate(R * 1.0, 0);
      ctx.rotate(wag * 0.6);
      ctx.fillStyle = flash > 0 ? '#f0f4f8' : '#3b4a5a';
      ctx.strokeStyle = '#1a2330'; ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(R * 0.9, -R * 0.9);
      ctx.lineTo(R * 0.55, 0);
      ctx.lineTo(R * 0.9, R * 0.9);
      ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.restore();

      // Koerper - Torpedo
      const bodyGrad = ctx.createLinearGradient(0, -R, 0, R);
      bodyGrad.addColorStop(0, flash > 0 ? '#fff' : '#708090');
      bodyGrad.addColorStop(0.55, flash > 0 ? '#d0d8e0' : '#4a5968');
      bodyGrad.addColorStop(1, '#cfd6dd'); // heller Bauch
      ctx.fillStyle = bodyGrad;
      ctx.strokeStyle = '#1a2330'; ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.ellipse(0, 0, R * 1.25, R * 0.7, 0, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();

      // Rueckenflosse
      ctx.fillStyle = '#3b4a5a'; ctx.strokeStyle = '#1a2330'; ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(R * 0.25, -R * 0.6);
      ctx.lineTo(-R * 0.05, -R * 1.15);
      ctx.lineTo(-R * 0.3, -R * 0.55);
      ctx.closePath(); ctx.fill(); ctx.stroke();

      // Brustflosse
      ctx.beginPath();
      ctx.moveTo(-R * 0.25, R * 0.3);
      ctx.lineTo(-R * 0.55, R * 0.9);
      ctx.lineTo(-R * 0.05, R * 0.55);
      ctx.closePath(); ctx.fill(); ctx.stroke();

      // Kiemen
      ctx.strokeStyle = '#1a2330'; ctx.lineWidth = 1;
      for (let i = 0; i < 3; i++) {
        const gx = -R * 0.45 + i * R * 0.12;
        ctx.beginPath();
        ctx.moveTo(gx, -R * 0.1); ctx.quadraticCurveTo(gx + R * 0.04, R * 0.05, gx, R * 0.2);
        ctx.stroke();
      }

      // Auge
      ctx.fillStyle = '#fff';
      ctx.beginPath(); ctx.arc(-R * 0.55, -R * 0.15, R * 0.18, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#000';
      ctx.beginPath(); ctx.arc(-R * 0.6, -R * 0.17, R * 0.1, 0, Math.PI * 2); ctx.fill();

      // Maul mit Zahnreihe
      ctx.fillStyle = '#fff'; ctx.strokeStyle = '#1a2330'; ctx.lineWidth = 0.8;
      for (let i = 0; i < 4; i++) {
        const tx = -R * 1.1 + i * R * 0.15;
        ctx.beginPath();
        ctx.moveTo(tx, R * 0.08); ctx.lineTo(tx - R * 0.05, R * 0.22); ctx.lineTo(tx + R * 0.05, R * 0.08);
        ctx.closePath(); ctx.fill(); ctx.stroke();
      }
      ctx.strokeStyle = '#1a2330'; ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(-R * 1.15, R * 0.05);
      ctx.quadraticCurveTo(-R * 0.85, R * 0.2, -R * 0.55, R * 0.05);
      ctx.stroke();

      if (this.maxHp > 1) _drawHpDots(ctx, R, this.maxHp, this.hp);
      ctx.restore();
    }
  }

  // ------------------- Elektro-Aal (Electric Eel) -------------------
  // 2 HP, schiesst regelmaessig elektrische Orbs nach links.

  class ElectricEel {
    constructor(config) {
      this.type = 'eel';
      this.x = config.x;
      this.y = config.y;
      this.baseY = config.y;
      this.vx = config.speed != null ? config.speed : -1.8;
      this.phase = Math.random() * Math.PI * 2;
      this.wobble = 16;
      this.wobbleSpeed = 0.07;
      this.radius = 16;
      this.hp = 2;
      this.maxHp = 2;
      this.dying = false;
      this.deathTimer = 0;
      this.hitFlash = 0;
      this.zapPhase = 0;
      this.shootTimer = 70 + Math.random() * 40;
      this.scoreValue = 2;
    }

    update(dt) {
      if (this.dying) { this.deathTimer += dt; return; }
      this.x += this.vx * dt;
      this.phase += this.wobbleSpeed * dt;
      this.y = this.baseY + Math.sin(this.phase) * this.wobble;
      this.zapPhase += 0.25 * dt;
      if (this.hitFlash > 0) this.hitFlash = Math.max(0, this.hitFlash - dt * 0.08);
      this.shootTimer -= dt;
    }

    takeHit() {
      if (this.dying) return false;
      this.hp -= 1;
      this.hitFlash = 1;
      if (this.hp <= 0) { this.dying = true; return true; }
      return false;
    }

    shoots(canvasW) {
      // Schiesst nur im sichtbaren Bereich, etwa 1x pro Sekunde
      if (this.dying) return null;
      if (this.x > canvasW - 20 || this.x < 40) return null;
      if (this.shootTimer > 0) return null;
      this.shootTimer = 90 + Math.random() * 30;
      return new EnemyProjectile({ x: this.x - this.radius, y: this.y, speed: -4.0, type: 'spark' });
    }

    getBounds() { return { cx: this.x, cy: this.y, r: this.radius }; }

    collidesWithCircle(cx, cy, r) {
      if (this.dying) return false;
      const dx = this.x - cx, dy = this.y - cy, rr = this.radius + r;
      return dx * dx + dy * dy < rr * rr;
    }

    isOffscreen() {
      return this.x < -40 || (this.dying && this.deathTimer > 18);
    }

    draw(ctx) {
      if (this.dying) { _drawExplosion(ctx, this.x, this.y, this.radius, this.deathTimer); return; }
      ctx.save();
      ctx.translate(this.x, this.y);
      const R = this.radius;
      const flash = this.hitFlash;
      const charge = 0.5 + 0.5 * Math.sin(this.zapPhase * 2);

      // Elektrische Aura
      ctx.save();
      ctx.globalAlpha = 0.3 + charge * 0.35;
      const aura = ctx.createRadialGradient(0, 0, R * 0.5, 0, 0, R * 1.8);
      aura.addColorStop(0, 'rgba(255,255,180,0.8)');
      aura.addColorStop(1, 'rgba(255,255,0,0)');
      ctx.fillStyle = aura;
      ctx.beginPath(); ctx.arc(0, 0, R * 1.8, 0, Math.PI * 2); ctx.fill();
      ctx.restore();

      // Langer wellen-Koerper
      const bodyGrad = ctx.createLinearGradient(0, -R, 0, R);
      bodyGrad.addColorStop(0, flash > 0 ? '#fff' : '#ffea66');
      bodyGrad.addColorStop(0.5, flash > 0 ? '#ffe6b0' : '#c7a13d');
      bodyGrad.addColorStop(1, '#6e4b18');
      ctx.fillStyle = bodyGrad; ctx.strokeStyle = '#3a2a0a'; ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.ellipse(0, 0, R * 1.5, R * 0.55, 0, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();

      // Gelbe Streifen
      ctx.strokeStyle = 'rgba(255,255,120,0.8)'; ctx.lineWidth = 1.5;
      for (let i = -2; i <= 2; i++) {
        const sx = i * R * 0.35;
        ctx.beginPath();
        ctx.moveTo(sx, -R * 0.4);
        ctx.lineTo(sx + R * 0.05, R * 0.4);
        ctx.stroke();
      }

      // Zickzack-Funken
      if (charge > 0.6) {
        ctx.strokeStyle = `rgba(255,255,200,${charge})`; ctx.lineWidth = 1.5;
        for (let k = 0; k < 2; k++) {
          ctx.beginPath();
          ctx.moveTo(-R * 1.4, (k - 0.5) * R * 0.6);
          ctx.lineTo(-R * 1.7, 0);
          ctx.lineTo(-R * 1.95, (k - 0.5) * R * 0.6);
          ctx.lineTo(-R * 2.2, 0);
          ctx.stroke();
        }
      }

      // Auge
      ctx.fillStyle = '#fff';
      ctx.beginPath(); ctx.arc(-R * 0.9, -R * 0.1, R * 0.2, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#000';
      ctx.beginPath(); ctx.arc(-R * 0.95, -R * 0.12, R * 0.1, 0, Math.PI * 2); ctx.fill();

      if (this.maxHp > 1) _drawHpDots(ctx, R, this.maxHp, this.hp);
      ctx.restore();
    }
  }

  // ------------------- Qualle (Jellyfish) -------------------
  // 1 HP, langsam, drifted hoch/runter. Spawnt im Schwarm.

  class Jellyfish {
    constructor(config) {
      this.type = 'jellyfish';
      this.x = config.x;
      this.y = config.y;
      this.baseY = config.y;
      this.vx = config.speed != null ? config.speed : -2.0;
      this.vy = (Math.random() - 0.5) * 0.8;
      this.phase = Math.random() * Math.PI * 2;
      this.wobble = 14;
      this.wobbleSpeed = 0.04;
      this.radius = 13;
      this.hp = 1;
      this.maxHp = 1;
      this.dying = false;
      this.deathTimer = 0;
      this.hitFlash = 0;
      this.pulsePhase = Math.random() * Math.PI * 2;
      this.tintR = 210 + Math.floor(Math.random() * 30);
      this.tintG = 160 + Math.floor(Math.random() * 60);
      this.tintB = 230 + Math.floor(Math.random() * 20);
      this.scoreValue = 1;
    }

    update(dt) {
      if (this.dying) { this.deathTimer += dt; return; }
      this.x += this.vx * dt;
      this.phase += this.wobbleSpeed * dt;
      this.y = this.baseY + Math.sin(this.phase) * this.wobble;
      this.pulsePhase += 0.09 * dt;
      if (this.hitFlash > 0) this.hitFlash = Math.max(0, this.hitFlash - dt * 0.08);
    }

    takeHit() {
      if (this.dying) return false;
      this.hp -= 1;
      this.hitFlash = 1;
      if (this.hp <= 0) { this.dying = true; return true; }
      return false;
    }

    shoots() { return null; }

    getBounds() { return { cx: this.x, cy: this.y, r: this.radius }; }

    collidesWithCircle(cx, cy, r) {
      if (this.dying) return false;
      const dx = this.x - cx, dy = this.y - cy, rr = this.radius + r;
      return dx * dx + dy * dy < rr * rr;
    }

    isOffscreen() {
      return this.x < -40 || (this.dying && this.deathTimer > 18);
    }

    draw(ctx) {
      if (this.dying) { _drawExplosion(ctx, this.x, this.y, this.radius, this.deathTimer); return; }
      ctx.save();
      ctx.translate(this.x, this.y);
      const R = this.radius;
      const pulse = 1 + Math.sin(this.pulsePhase) * 0.12;
      const flash = this.hitFlash;
      const r = this.tintR, g = this.tintG, b = this.tintB;

      // Glocke
      const bellGrad = ctx.createRadialGradient(0, -R * 0.2, 1, 0, 0, R * 1.4);
      bellGrad.addColorStop(0, flash > 0 ? 'rgba(255,255,255,0.95)' : `rgba(${r},${g},${b},0.95)`);
      bellGrad.addColorStop(0.7, `rgba(${r - 30},${g - 40},${b - 10},0.7)`);
      bellGrad.addColorStop(1, `rgba(${r - 60},${g - 60},${b - 40},0.1)`);
      ctx.fillStyle = bellGrad; ctx.strokeStyle = `rgba(${r - 60},${g - 60},${b - 40},0.8)`; ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.ellipse(0, 0, R * pulse, R * 0.75, 0, Math.PI, 0, false);
      ctx.lineTo(R * pulse, R * 0.1);
      ctx.quadraticCurveTo(R * 0.5, R * 0.25, 0, R * 0.15);
      ctx.quadraticCurveTo(-R * 0.5, R * 0.25, -R * pulse, R * 0.1);
      ctx.closePath();
      ctx.fill(); ctx.stroke();

      // Innere Kreise
      ctx.fillStyle = `rgba(255,255,255,0.35)`;
      ctx.beginPath(); ctx.arc(-R * 0.25, -R * 0.25, R * 0.22, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(R * 0.25, -R * 0.25, R * 0.22, 0, Math.PI * 2); ctx.fill();

      // Tentakel
      ctx.strokeStyle = `rgba(${r},${g},${b},0.85)`; ctx.lineWidth = 1.3;
      for (let i = -2; i <= 2; i++) {
        const sx = i * R * 0.3;
        const phase = this.pulsePhase + i;
        ctx.beginPath();
        ctx.moveTo(sx, R * 0.15);
        ctx.quadraticCurveTo(
          sx + Math.sin(phase) * R * 0.25, R * 0.9,
          sx + Math.sin(phase + 1) * R * 0.3, R * 1.6
        );
        ctx.stroke();
      }

      ctx.restore();
    }
  }

  // ------------------- Spieler-Blasen-Torpedo -------------------

  class Projectile {
    constructor(config) {
      this.x = config.x;
      this.y = config.y;
      this.vx = config.speed != null ? config.speed : 6.5;
      this.radius = 5;
      this.phase = Math.random() * Math.PI * 2;
      this.dead = false;
    }

    update(dt) { this.x += this.vx * dt; this.phase += 0.5 * dt; }
    isOffscreen(width) { return this.x > width + 20 || this.dead; }
    getBounds() { return { cx: this.x, cy: this.y, r: this.radius }; }

    draw(ctx) {
      ctx.save();
      ctx.translate(this.x, this.y);
      const pulse = 1 + Math.sin(this.phase) * 0.08;

      ctx.globalAlpha = 0.55;
      const tailGrad = ctx.createLinearGradient(-14, 0, 0, 0);
      tailGrad.addColorStop(0, 'rgba(180, 230, 255, 0)');
      tailGrad.addColorStop(1, 'rgba(180, 230, 255, 0.8)');
      ctx.fillStyle = tailGrad;
      ctx.beginPath();
      ctx.moveTo(-14, -2); ctx.lineTo(0, -3); ctx.lineTo(0, 3); ctx.lineTo(-14, 2);
      ctx.closePath(); ctx.fill();
      ctx.globalAlpha = 1;

      const grad = ctx.createRadialGradient(-1.5, -1.5, 0.5, 0, 0, this.radius * pulse);
      grad.addColorStop(0, 'rgba(255, 255, 255, 1)');
      grad.addColorStop(0.5, 'rgba(180, 230, 255, 0.95)');
      grad.addColorStop(1, 'rgba(80, 150, 210, 0.75)');
      ctx.fillStyle = grad;
      ctx.beginPath(); ctx.arc(0, 0, this.radius * pulse, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.7)'; ctx.lineWidth = 0.8; ctx.stroke();

      ctx.fillStyle = 'rgba(255,255,255,0.9)';
      ctx.beginPath(); ctx.arc(-1.5, -1.8, 1.2, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }
  }

  // ------------------- Feind-Projektil (Elektro-Orb) -------------------

  class EnemyProjectile {
    constructor(config) {
      this.x = config.x;
      this.y = config.y;
      this.vx = config.speed != null ? config.speed : -4.0;
      this.radius = 8;
      this.phase = Math.random() * Math.PI * 2;
      this.type = config.type || 'spark';
      this.dead = false;
    }

    update(dt) { this.x += this.vx * dt; this.phase += 0.5 * dt; }
    isOffscreen(width) { return this.x < -20 || this.x > width + 20 || this.dead; }
    getBounds() { return { cx: this.x, cy: this.y, r: this.radius }; }

    draw(ctx) {
      ctx.save();
      ctx.translate(this.x, this.y);
      const crackle = 0.7 + Math.sin(this.phase * 4) * 0.3;

      // Glow
      const glow = ctx.createRadialGradient(0, 0, 1, 0, 0, this.radius * 2.2);
      glow.addColorStop(0, `rgba(255,255,200,${0.9 * crackle})`);
      glow.addColorStop(0.6, 'rgba(255,230,80,0.4)');
      glow.addColorStop(1, 'rgba(255,150,0,0)');
      ctx.fillStyle = glow;
      ctx.beginPath(); ctx.arc(0, 0, this.radius * 2.2, 0, Math.PI * 2); ctx.fill();

      // Kern
      ctx.fillStyle = '#fffdd0';
      ctx.beginPath(); ctx.arc(0, 0, this.radius * 0.6, 0, Math.PI * 2); ctx.fill();

      // Zickzack-Funken
      ctx.strokeStyle = `rgba(255,255,150,${crackle})`; ctx.lineWidth = 1.5;
      for (let k = 0; k < 3; k++) {
        const ang = (k / 3) * Math.PI * 2 + this.phase;
        ctx.beginPath();
        const r1 = this.radius * 0.7, r2 = this.radius * 1.4;
        ctx.moveTo(Math.cos(ang) * r1, Math.sin(ang) * r1);
        ctx.lineTo(Math.cos(ang + 0.4) * r2, Math.sin(ang + 0.4) * r2);
        ctx.stroke();
      }

      ctx.restore();
    }
  }

  // ------------------- Partikel (Juice) -------------------

  class Particle {
    constructor(config) {
      this.x = config.x;
      this.y = config.y;
      this.vx = config.vx || 0;
      this.vy = config.vy || 0;
      this.life = config.life || 30;
      this.maxLife = this.life;
      this.size = config.size || 3;
      this.color = config.color || '#ffeb3b';
      this.gravity = config.gravity != null ? config.gravity : 0.03;
      this.fade = config.fade != null ? config.fade : true;
    }

    update(dt) {
      this.x += this.vx * dt;
      this.y += this.vy * dt;
      this.vy += this.gravity * dt;
      this.vx *= Math.pow(0.97, dt);
      this.life -= dt;
    }

    isDead() { return this.life <= 0; }

    draw(ctx) {
      const alpha = this.fade ? Math.max(0, this.life / this.maxLife) : 1;
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.fillStyle = this.color;
      ctx.beginPath();
      ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  // ------------------- Shared helpers -------------------

  function _drawExplosion(ctx, x, y, radius, t) {
    if (t > 20) return;
    ctx.save();
    ctx.translate(x, y);
    const grow = 1 + t * 0.12;
    const alpha = Math.max(0, 1 - t / 20);
    ctx.globalAlpha = alpha;
    const grad = ctx.createRadialGradient(0, 0, 1, 0, 0, radius * grow);
    grad.addColorStop(0, 'rgba(255, 255, 200, 1)');
    grad.addColorStop(0.4, 'rgba(255, 150, 60, 0.9)');
    grad.addColorStop(1, 'rgba(255, 0, 0, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath(); ctx.arc(0, 0, radius * grow * 1.4, 0, Math.PI * 2); ctx.fill();

    ctx.strokeStyle = `rgba(255, 220, 120, ${alpha})`; ctx.lineWidth = 2;
    for (let i = 0; i < 6; i++) {
      const ang = (i / 6) * Math.PI * 2;
      const r1 = radius * 0.5, r2 = radius * (0.9 + t * 0.15);
      ctx.beginPath();
      ctx.moveTo(Math.cos(ang) * r1, Math.sin(ang) * r1);
      ctx.lineTo(Math.cos(ang) * r2, Math.sin(ang) * r2);
      ctx.stroke();
    }
    ctx.restore();
  }

  function _drawHpDots(ctx, R, maxHp, hp) {
    for (let i = 0; i < maxHp; i++) {
      ctx.fillStyle = i < hp ? '#ff6b6b' : 'rgba(255,107,107,0.25)';
      ctx.beginPath();
      ctx.arc(-R * 0.4 + i * R * 0.4, -R * 1.3, R * 0.14, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // ------------------- Factory -------------------

  function createEnemy(type, config) {
    switch (type) {
      case 'shark': return new Shark(config);
      case 'eel': return new ElectricEel(config);
      case 'jellyfish': return new Jellyfish(config);
      case 'piranha':
      default: return new Piranha(config);
    }
  }

  // Backwards-compat: global.Enemy ist weiterhin die Piranha-Klasse
  global.Enemy = Piranha;
  global.Piranha = Piranha;
  global.Shark = Shark;
  global.ElectricEel = ElectricEel;
  global.Jellyfish = Jellyfish;
  global.Projectile = Projectile;
  global.EnemyProjectile = EnemyProjectile;
  global.Particle = Particle;
  global.createEnemy = createEnemy;
})(window);
