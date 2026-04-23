/**
 * pearl.js
 * --------
 * Sammelobjekte & Power-Ups. Alle Typen in einer Klasse:
 *
 *   pearl        +5 Punkte     (Standard)
 *   treasure     +10 Punkte    (Schatztruhe)
 *   magicshell   +20 Punkte    (Magische Muschel)
 *   shield       Schutzschild  (1 Treffer Shield)
 *   oxygen       Sauerstoffblase (längerer Schild, 2 Treffer)
 *   lightflash   Leuchtblitz   (trifft Boss, zerstört Projektile)
 *   inkcloud     Tintenwolke   (unsichtbar für 3s)
 */
(function (global) {
  'use strict';

  const TYPE_CONFIG = {
    pearl:      { radius: 8,  glow: '#fff6b5',  score: 5,  powerup: null },
    treasure:   { radius: 12, glow: '#ffcc33',  score: 10, powerup: null },
    magicshell: { radius: 13, glow: '#b39ddb',  score: 20, powerup: null },
    shield:     { radius: 12, glow: '#82dcff',  score: 0,  powerup: 'shield' },
    oxygen:     { radius: 13, glow: '#90caf9',  score: 0,  powerup: 'oxygen' },
    lightflash: { radius: 12, glow: '#ffff6b',  score: 0,  powerup: 'lightflash' },
    inkcloud:   { radius: 12, glow: '#9575cd',  score: 0,  powerup: 'inkcloud' },
  };

  class Pearl {
    constructor(config) {
      this.x = config.x;
      this.y = config.y;
      this.speed = config.speed || -2.2;
      this.type = config.type || 'pearl';
      this.cfg = TYPE_CONFIG[this.type] || TYPE_CONFIG.pearl;
      this.radius = this.cfg.radius;
      this.collected = false;
      this.phase = Math.random() * Math.PI * 2;
    }

    update(dt) {
      this.x += this.speed * dt;
      this.phase += 0.08 * dt;
    }

    isOffscreen() {
      return this.x + this.radius < 0;
    }

    collidesWith(bounds) {
      if (this.collected) return false;
      const dx = this.x - bounds.cx;
      const dy = this.y - bounds.cy;
      const rr = this.radius + bounds.r;
      return (dx * dx + dy * dy) < (rr * rr);
    }

    collect() {
      this.collected = true;
    }

    draw(ctx) {
      if (this.collected) return;
      const bob = Math.sin(this.phase) * 2;
      ctx.save();
      ctx.translate(this.x, this.y + bob);

      switch (this.type) {
        case 'pearl':      this._drawPearl(ctx); break;
        case 'treasure':   this._drawTreasure(ctx); break;
        case 'magicshell': this._drawMagicShell(ctx); break;
        case 'shield':     this._drawShield(ctx); break;
        case 'oxygen':     this._drawOxygen(ctx); break;
        case 'lightflash': this._drawLightflash(ctx); break;
        case 'inkcloud':   this._drawInkcloud(ctx); break;
        default:           this._drawPearl(ctx);
      }

      ctx.restore();
    }

    _drawGlow(ctx, color, size) {
      const g = ctx.createRadialGradient(0, 0, 2, 0, 0, size);
      g.addColorStop(0, color);
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(0, 0, size, 0, Math.PI * 2);
      ctx.fill();
    }

    _drawPearl(ctx) {
      this._drawGlow(ctx, 'rgba(255, 255, 230, 0.6)', this.radius * 2.2);
      const grad = ctx.createRadialGradient(-3, -3, 1, 0, 0, this.radius);
      grad.addColorStop(0, '#fff');
      grad.addColorStop(0.5, '#e8f0ff');
      grad.addColorStop(1, '#8eb0d6');
      ctx.fillStyle = grad;
      ctx.strokeStyle = '#5a7ea0';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(0, 0, this.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,0.8)';
      ctx.beginPath();
      ctx.arc(-3, -3, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }

    _drawTreasure(ctx) {
      this._drawGlow(ctx, 'rgba(255, 200, 50, 0.55)', this.radius * 2);
      // Truhe
      ctx.fillStyle = '#8b5a2b';
      ctx.strokeStyle = '#4a2d10';
      ctx.lineWidth = 1.5;
      ctx.fillRect(-10, -4, 20, 12);
      ctx.strokeRect(-10, -4, 20, 12);

      // Deckel (leicht offen, glühend)
      ctx.fillStyle = '#a97144';
      ctx.beginPath();
      ctx.moveTo(-11, -5);
      ctx.lineTo(-11, -10);
      ctx.quadraticCurveTo(0, -16, 11, -10);
      ctx.lineTo(11, -5);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Goldene Münzen im Spalt
      ctx.fillStyle = '#ffcc33';
      ctx.shadowColor = '#ffcc33';
      ctx.shadowBlur = 6;
      for (let i = -1; i <= 1; i++) {
        ctx.beginPath();
        ctx.arc(i * 4, -4, 2.5, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.shadowBlur = 0;

      // Schloss
      ctx.fillStyle = '#ffd700';
      ctx.fillRect(-2, -1, 4, 5);
    }

    _drawMagicShell(ctx) {
      const pulse = 1 + Math.sin(this.phase * 3) * 0.08;
      this._drawGlow(ctx, 'rgba(180, 100, 255, 0.6)', this.radius * 2.5 * pulse);

      // Muschel-Fächer
      ctx.save();
      ctx.scale(pulse, pulse);
      const grad = ctx.createLinearGradient(0, -this.radius, 0, this.radius);
      grad.addColorStop(0, '#e1bee7');
      grad.addColorStop(1, '#6a1b9a');
      ctx.fillStyle = grad;
      ctx.strokeStyle = '#4a148c';
      ctx.lineWidth = 1.2;

      ctx.beginPath();
      ctx.moveTo(0, this.radius);
      ctx.lineTo(-this.radius, -this.radius * 0.3);
      ctx.quadraticCurveTo(0, -this.radius * 1.2, this.radius, -this.radius * 0.3);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Rippen
      ctx.strokeStyle = 'rgba(255,255,255,0.5)';
      ctx.lineWidth = 1;
      for (let i = -2; i <= 2; i++) {
        ctx.beginPath();
        ctx.moveTo(0, this.radius);
        ctx.lineTo(i * this.radius * 0.4, -this.radius * 0.5);
        ctx.stroke();
      }

      // Magisches Sternchen
      ctx.fillStyle = '#fff';
      ctx.font = 'bold 10px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('✦', 0, -1);
      ctx.restore();
    }

    _drawShield(ctx) {
      const pulse = 1 + Math.sin(this.phase * 2) * 0.1;
      this._drawGlow(ctx, 'rgba(130, 220, 255, 0.5)', this.radius * 2.5 * pulse);

      ctx.strokeStyle = 'rgba(120, 220, 255, 0.9)';
      ctx.fillStyle = 'rgba(120, 220, 255, 0.25)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, this.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = 'rgba(255,255,255,0.7)';
      ctx.beginPath();
      ctx.arc(-4, -4, 3, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#fff';
      ctx.font = 'bold 10px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('S', 0, 1);
    }

    _drawOxygen(ctx) {
      const pulse = 1 + Math.sin(this.phase * 2.5) * 0.12;
      this._drawGlow(ctx, 'rgba(130, 180, 255, 0.5)', this.radius * 2.8 * pulse);

      // Doppelblase
      ctx.strokeStyle = 'rgba(144, 202, 249, 0.9)';
      ctx.fillStyle = 'rgba(144, 202, 249, 0.25)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(-3, 0, this.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(4, 2, this.radius * 0.7, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#fff';
      ctx.font = 'bold 9px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('O₂', -3, 0);
    }

    _drawLightflash(ctx) {
      const pulse = 1 + Math.sin(this.phase * 4) * 0.2;
      this._drawGlow(ctx, 'rgba(255, 255, 150, 0.8)', this.radius * 3 * pulse);

      // Blitz-Symbol
      ctx.save();
      ctx.rotate(this.phase * 0.3);
      ctx.fillStyle = '#ffe500';
      ctx.strokeStyle = '#c49000';
      ctx.lineWidth = 1.5;
      ctx.shadowColor = '#ffee44';
      ctx.shadowBlur = 10;
      ctx.beginPath();
      ctx.moveTo(-3, -this.radius);
      ctx.lineTo(4, -2);
      ctx.lineTo(-1, -2);
      ctx.lineTo(3, this.radius);
      ctx.lineTo(-4, 2);
      ctx.lineTo(1, 2);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    _drawInkcloud(ctx) {
      const pulse = 1 + Math.sin(this.phase * 2) * 0.1;
      this._drawGlow(ctx, 'rgba(103, 58, 183, 0.5)', this.radius * 2.5 * pulse);

      ctx.fillStyle = 'rgba(74, 20, 140, 0.8)';
      ctx.strokeStyle = '#311b92';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(0, 0, this.radius * 0.9, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(-5, -3, this.radius * 0.6, 0, Math.PI * 2);
      ctx.arc(5, 3, this.radius * 0.5, 0, Math.PI * 2);
      ctx.arc(4, -5, this.radius * 0.4, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#fff';
      ctx.font = 'bold 9px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('👻', 0, 1);
    }

    getScore() { return this.cfg.score; }
    getPowerup() { return this.cfg.powerup; }
  }

  global.Pearl = Pearl;
  global.PEARL_TYPES = TYPE_CONFIG;
})(window);
