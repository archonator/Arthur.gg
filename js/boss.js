/**
 * boss.js
 * -------
 * Boss-Kämpfe für Story-Modus.
 *
 * Kay (Level 3): mechanischer Tintenfisch. Schießt Tintenraketen.
 *                Kann mit Leuchtblitz-Power-Up getroffen werden (3 HP).
 *                Alternativ: Der Spieler überlebt 20 Sekunden, um zu gewinnen.
 *
 * Juri (Level 5): Lava-Fischhund. Spuckt Feuerkugeln.
 *                 Muss durch Leuchtblitz besiegt werden (3 HP) oder 25s überlebt.
 *
 * Beide Bosse patrouillieren rechts im Sichtfeld und schießen Projektile.
 * Der Spieler wählt aus: Entweder den Boss mit Leuchtblitzen treffen oder
 * lange genug ausweichen - beide Wege gewinnen.
 */
(function (global) {
  'use strict';

  const BOSS_CONFIG = {
    kay: {
      maxHp: 3,
      surviveTime: 1100,    // frames (~18s bei 60fps)
      shootInterval: 55,
      projectileSpeed: -3.5,
      projectileType: 'ink',
      patrolAmp: 120,
      patrolSpeed: 0.04,
      color: '#4a148c',
      accent: '#8e24aa',
      name: 'Kay',
    },
    juri: {
      maxHp: 3,
      surviveTime: 1500,    // frames (~25s)
      shootInterval: 45,
      projectileSpeed: -4.0,
      projectileType: 'fire',
      patrolAmp: 150,
      patrolSpeed: 0.05,
      color: '#2a1010',
      accent: '#ff3b20',
      name: 'Juri',
    },
  };

  class Boss {
    constructor(type, canvasWidth, canvasHeight) {
      this.type = type;
      this.w = canvasWidth;
      this.h = canvasHeight;
      const cfg = BOSS_CONFIG[type];
      this.cfg = cfg;
      this.hp = cfg.maxHp;
      this.maxHp = cfg.maxHp;
      this.timer = 0;
      this.shootCounter = 0;
      this.projectiles = [];
      this.x = canvasWidth - 80;
      this.y = canvasHeight / 2;
      this.patrolPhase = 0;
      this.defeated = false;
      this.hitFlash = 0;
      this.bobPhase = 0;
    }

    update(dt) {
      if (this.defeated) return;
      this.timer += dt;
      this.patrolPhase += this.cfg.patrolSpeed * dt;
      this.bobPhase += 0.12 * dt;
      this.y = this.h / 2 + Math.sin(this.patrolPhase) * this.cfg.patrolAmp;

      // Hit-Flash abklingen
      if (this.hitFlash > 0) this.hitFlash = Math.max(0, this.hitFlash - 0.06 * dt);

      // Schießen
      this.shootCounter += dt;
      if (this.shootCounter >= this.cfg.shootInterval) {
        this._shoot();
        this.shootCounter = 0;
      }

      // Projektile updaten
      for (let i = this.projectiles.length - 1; i >= 0; i--) {
        const p = this.projectiles[i];
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.phase += 0.15 * dt;
        if (p.x + p.r < 0 || p.x > this.w + 50 || p.y < -50 || p.y > this.h + 50) {
          this.projectiles.splice(i, 1);
        }
      }
    }

    /**
     * Check, ob das Überlebens-Ziel erreicht ist.
     */
    isTimeUp() {
      return this.timer >= this.cfg.surviveTime;
    }

    _shoot() {
      const baseY = this.y;
      const variance = (Math.random() - 0.5) * 40;
      this.projectiles.push({
        x: this.x - 20,
        y: baseY + variance,
        vx: this.cfg.projectileSpeed,
        vy: (Math.random() - 0.5) * 1.5,
        r: this.cfg.projectileType === 'fire' ? 12 : 10,
        phase: 0,
        type: this.cfg.projectileType,
      });
    }

    /**
     * Gibt alle aktiven Projektile als Kreis-Objekte zurück.
     */
    getProjectiles() {
      return this.projectiles;
    }

    /**
     * Entfernt ein Projektil per Index (bei Treffer).
     */
    removeProjectile(i) {
      this.projectiles.splice(i, 1);
    }

    /**
     * Trifft den Boss - z.B. durch einen Leuchtblitz.
     * Gibt true zurück, wenn dadurch besiegt.
     */
    takeHit() {
      if (this.defeated) return false;
      this.hp -= 1;
      this.hitFlash = 1;
      if (this.hp <= 0) {
        this.defeated = true;
        return true;
      }
      return false;
    }

    /**
     * Kollisions-Check gegen den Boss selbst (Körper).
     */
    collidesWithBody(bounds) {
      if (this.defeated) return false;
      const bodyRadius = 36;
      const dx = this.x - bounds.cx;
      const dy = this.y - bounds.cy;
      return (dx * dx + dy * dy) < (bodyRadius + bounds.r) * (bodyRadius + bounds.r);
    }

    draw(ctx) {
      if (this.defeated) return;

      ctx.save();
      ctx.translate(this.x, this.y + Math.sin(this.bobPhase) * 4);

      if (this.hitFlash > 0) {
        ctx.shadowColor = '#ffffff';
        ctx.shadowBlur = 20 * this.hitFlash;
      }

      if (this.type === 'kay') this._drawKay(ctx);
      else if (this.type === 'juri') this._drawJuri(ctx);

      ctx.restore();

      // HP-Balken über dem Boss
      this._drawHpBar(ctx);

      // Projektile
      this.projectiles.forEach((p) => this._drawProjectile(ctx, p));
    }

    _drawKay(ctx) {
      // Body
      ctx.fillStyle = '#4a148c';
      ctx.strokeStyle = '#1a0340';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(0, -5, 34, Math.PI, 0);
      ctx.lineTo(34, 15);
      ctx.lineTo(-34, 15);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Tentakel
      ctx.strokeStyle = '#6a1b9a';
      ctx.lineWidth = 5;
      ctx.lineCap = 'round';
      for (let i = -3; i <= 3; i++) {
        const wave = Math.sin(this.bobPhase + i) * 5;
        ctx.beginPath();
        ctx.moveTo(i * 9, 15);
        ctx.quadraticCurveTo(i * 9 + wave, 28, i * 10 + wave, 42);
        ctx.stroke();
      }

      // Mech-Arms
      ctx.strokeStyle = '#9e9e9e';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(-24, 8);
      ctx.lineTo(-38, 20);
      ctx.moveTo(24, 8);
      ctx.lineTo(38, 20);
      ctx.stroke();

      // Elektro-Augen
      ctx.fillStyle = '#00e676';
      ctx.shadowColor = '#00e676';
      ctx.shadowBlur = 10;
      ctx.beginPath();
      ctx.arc(-10, -10, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(10, -10, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;

      ctx.fillStyle = '#000';
      ctx.beginPath();
      ctx.arc(-10, -10, 2, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(10, -10, 2, 0, Math.PI * 2);
      ctx.fill();
    }

    _drawJuri(ctx) {
      // Lava-Fischhund
      ctx.fillStyle = '#1f0808';
      ctx.strokeStyle = '#5a0000';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.ellipse(0, 0, 42, 28, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Panzer-Platten mit Lava-Glow
      ctx.strokeStyle = '#ff3b20';
      ctx.shadowColor = '#ff3b20';
      ctx.shadowBlur = 6;
      ctx.lineWidth = 2;
      for (let i = -2; i <= 2; i++) {
        ctx.beginPath();
        ctx.moveTo(i * 12, -22);
        ctx.lineTo(i * 12, 22);
        ctx.stroke();
      }
      ctx.shadowBlur = 0;

      // Schwanzflosse
      ctx.fillStyle = '#2a0a0a';
      ctx.beginPath();
      ctx.moveTo(-40, 0);
      ctx.lineTo(-58, -18);
      ctx.lineTo(-55, 0);
      ctx.lineTo(-58, 18);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#5a0000';
      ctx.stroke();

      // Glühende Augen
      ctx.fillStyle = '#ffff60';
      ctx.shadowColor = '#ff3b20';
      ctx.shadowBlur = 12;
      ctx.beginPath();
      ctx.arc(12, -8, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(22, -8, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;

      // Zähne
      ctx.fillStyle = '#fff';
      for (let i = 0; i < 4; i++) {
        const tx = 15 + i * 5;
        ctx.beginPath();
        ctx.moveTo(tx, 8);
        ctx.lineTo(tx + 2, 18);
        ctx.lineTo(tx + 4, 8);
        ctx.closePath();
        ctx.fill();
      }

      // Lava-Amulett
      ctx.fillStyle = '#ffaa00';
      ctx.shadowColor = '#ff3b20';
      ctx.shadowBlur = 10;
      ctx.beginPath();
      ctx.arc(0, 10, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;
    }

    _drawProjectile(ctx, p) {
      ctx.save();
      if (p.type === 'ink') {
        // Tintenrakete
        ctx.fillStyle = '#1a0330';
        ctx.strokeStyle = '#4a148c';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // "Schwanz" der Tinte
        ctx.fillStyle = 'rgba(74, 20, 140, 0.4)';
        ctx.beginPath();
        ctx.arc(p.x + 8, p.y, p.r * 0.7, 0, Math.PI * 2);
        ctx.arc(p.x + 14, p.y, p.r * 0.4, 0, Math.PI * 2);
        ctx.fill();
      } else { // fire
        ctx.shadowColor = '#ff5a00';
        ctx.shadowBlur = 18;
        const grad = ctx.createRadialGradient(p.x, p.y, 2, p.x, p.y, p.r);
        grad.addColorStop(0, '#fff5a8');
        grad.addColorStop(0.4, '#ffb347');
        grad.addColorStop(1, '#c2291c');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r + Math.sin(p.phase) * 1.5, 0, Math.PI * 2);
        ctx.fill();

        // Feuer-Flackern
        ctx.fillStyle = 'rgba(255, 200, 80, 0.6)';
        ctx.beginPath();
        ctx.arc(p.x + 5, p.y - 2, p.r * 0.6, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    _drawHpBar(ctx) {
      const barW = 80;
      const barH = 8;
      const x = this.x - barW / 2;
      const y = this.y - 60;

      // Name
      ctx.fillStyle = '#fff';
      ctx.strokeStyle = '#000';
      ctx.lineWidth = 3;
      ctx.font = 'bold 12px sans-serif';
      ctx.textAlign = 'center';
      ctx.strokeText(this.cfg.name, this.x, y - 6);
      ctx.fillText(this.cfg.name, this.x, y - 6);

      // HP-Balken
      ctx.fillStyle = 'rgba(0,0,0,0.6)';
      ctx.fillRect(x - 1, y - 1, barW + 2, barH + 2);
      ctx.fillStyle = '#333';
      ctx.fillRect(x, y, barW, barH);

      const hpRatio = this.hp / this.maxHp;
      const hpColor = hpRatio > 0.66 ? '#ff3b20' : hpRatio > 0.33 ? '#ffa020' : '#ffeb3b';
      ctx.fillStyle = hpColor;
      ctx.fillRect(x, y, barW * hpRatio, barH);
    }
  }

  global.Boss = Boss;
  global.BOSS_CONFIG = BOSS_CONFIG;
})(window);
