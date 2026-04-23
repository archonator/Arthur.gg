/**
 * bird.js  (enthält nun den Protagonisten: Arthur M. - ein Fisch)
 * ----------------------------------------------------------------
 * Arthur-Klasse: Physik (Gravitation wirkt wie Auftrieb/Abtauchen),
 * Schwimm-Animation (Flossen, Schwanz), Kollisionsbox.
 *
 * Die Physik bleibt analog zu Flappy Bird: "Flap" = nach oben schwimmen,
 * ohne Flap sinkt Arthur langsam wegen negativem Auftrieb.
 */
(function (global) {
  'use strict';

  class Arthur {
    constructor(config) {
      this.name = 'Arthur M.';
      this.startX = config.x;
      this.startY = config.y;
      this.x = config.x;
      this.y = config.y;
      this.radius = config.radius || 16;

      // Physik
      this.gravity = config.gravity || 0.38;  // etwas weniger als Luft - Wasser bremst
      this.flapImpulse = config.flapImpulse || -6.8;
      this.maxFallSpeed = config.maxFallSpeed || 9;

      this.vy = 0;
      this.rotation = 0;
      this.tailPhase = 0;
      this.finPhase = 0;
      this.alive = true;
    }

    reset() {
      this.x = this.startX;
      this.y = this.startY;
      this.vy = 0;
      this.rotation = 0;
      this.tailPhase = 0;
      this.finPhase = 0;
      this.alive = true;
    }

    /**
     * "Flap" = kräftiger Flossenschlag nach oben.
     */
    flap() {
      if (!this.alive) return;
      this.vy = this.flapImpulse;
      this.finPhase = 0;
    }

    update(dt) {
      this.vy += this.gravity * dt;
      if (this.vy > this.maxFallSpeed) this.vy = this.maxFallSpeed;
      this.y += this.vy * dt;

      // Rotation: Beim Aufsteigen leicht nach oben, beim Sinken Nase runter
      const target = Math.max(-0.35, Math.min(0.9, this.vy / 10));
      this.rotation += (target - this.rotation) * 0.15 * dt;

      // Schwanz wackelt ständig, Flosse nach Flap
      this.tailPhase += 0.28 * dt;
      this.finPhase += 0.22 * dt;
    }

    kill() { this.alive = false; }

    getBounds() {
      const r = this.radius * 0.8;
      return {
        left: this.x - r,
        right: this.x + r,
        top: this.y - r,
        bottom: this.y + r,
        cx: this.x,
        cy: this.y,
        r: r,
      };
    }

    draw(ctx) {
      ctx.save();
      ctx.translate(this.x, this.y);
      ctx.rotate(this.rotation);

      const R = this.radius;

      // Schwanzflosse (wackelt)
      const tailWag = Math.sin(this.tailPhase * Math.PI * 2) * 0.35;
      ctx.save();
      ctx.translate(-R * 0.95, 0);
      ctx.rotate(tailWag);

      const tailGrad = ctx.createLinearGradient(-R * 0.6, 0, 0, 0);
      tailGrad.addColorStop(0, '#d35400');
      tailGrad.addColorStop(1, '#f39c12');

      ctx.fillStyle = tailGrad;
      ctx.strokeStyle = '#8b3a00';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(-R * 0.9, -R * 0.7);
      ctx.lineTo(-R * 0.7, 0);
      ctx.lineTo(-R * 0.9, R * 0.7);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();

      // Körper - oranger Fisch mit Highlight oben (Licht von oben-links)
      const bodyGrad = ctx.createRadialGradient(
        -R * 0.3, -R * 0.4, 2,
        0, 0, R * 1.4
      );
      bodyGrad.addColorStop(0, '#ffdd99');
      bodyGrad.addColorStop(0.4, '#f39c12');
      bodyGrad.addColorStop(1, '#b0531a');

      ctx.fillStyle = bodyGrad;
      ctx.strokeStyle = '#8b3a00';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.ellipse(0, 0, R * 1.15, R * 0.85, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Bauch - weißer Streifen unten
      ctx.fillStyle = 'rgba(255,255,255,0.35)';
      ctx.beginPath();
      ctx.ellipse(0, R * 0.3, R * 0.9, R * 0.35, 0, 0, Math.PI * 2);
      ctx.fill();

      // Seitliche Schwimmflosse (animiert)
      const finFlap = Math.sin(this.finPhase * Math.PI * 2) * 0.4;
      ctx.save();
      ctx.translate(-R * 0.1, R * 0.2);
      ctx.rotate(finFlap);
      ctx.fillStyle = '#e67e22';
      ctx.strokeStyle = '#8b3a00';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.ellipse(0, R * 0.2, R * 0.4, R * 0.25, 0.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();

      // Rückenflosse
      ctx.fillStyle = '#d35400';
      ctx.strokeStyle = '#8b3a00';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(-R * 0.4, -R * 0.7);
      ctx.lineTo(0, -R * 1.1);
      ctx.lineTo(R * 0.3, -R * 0.65);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Streifen am Körper
      ctx.strokeStyle = 'rgba(139, 58, 0, 0.45)';
      ctx.lineWidth = 1.5;
      for (let i = -1; i <= 1; i++) {
        ctx.beginPath();
        ctx.moveTo(i * R * 0.35, -R * 0.55);
        ctx.quadraticCurveTo(
          i * R * 0.35 + R * 0.1, 0,
          i * R * 0.35, R * 0.45
        );
        ctx.stroke();
      }

      // Auge
      ctx.fillStyle = '#fff';
      ctx.beginPath();
      ctx.arc(R * 0.45, -R * 0.25, R * 0.28, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#8b3a00';
      ctx.lineWidth = 1.1;
      ctx.stroke();

      // Pupille
      ctx.fillStyle = '#111';
      ctx.beginPath();
      ctx.arc(R * 0.52, -R * 0.25, R * 0.13, 0, Math.PI * 2);
      ctx.fill();

      // Glanzpunkt im Auge
      ctx.fillStyle = '#fff';
      ctx.beginPath();
      ctx.arc(R * 0.48, -R * 0.3, R * 0.05, 0, Math.PI * 2);
      ctx.fill();

      // Mund
      ctx.strokeStyle = '#8b3a00';
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.moveTo(R * 1.0, R * 0.05);
      ctx.quadraticCurveTo(R * 1.15, R * 0.12, R * 1.05, R * 0.2);
      ctx.stroke();

      ctx.restore();
    }
  }

  // Global als Fish und Arthur verfügbar
  global.Arthur = Arthur;
  global.Fish = Arthur;
})(window);
