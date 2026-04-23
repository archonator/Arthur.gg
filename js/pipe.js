/**
 * pipe.js
 * -------
 * Unterwasser-"Pipes" als Korallen-Säulen mit oberer und unterer Säule
 * und einer Lücke dazwischen, durch die Arthur schwimmt.
 *
 * Wichtig: Die Beleuchtung ist konsistent (Licht von oben-links).
 * Die obere und untere Säule werden mit passenden Gradients und
 * Kappen-Schatten gezeichnet - die obere Kappe wirft Schatten nach unten,
 * die untere nach oben. Die Säulen werden NICHT einfach vertikal gespiegelt.
 */
(function (global) {
  'use strict';

  class Pipe {
    /**
     * @param {object} config
     *   canvasWidth, canvasHeight
     *   x            - Start-X
     *   gapY         - Mitte der Lücke
     *   gapSize      - Höhe der Lücke
     *   width        - Säulen-Breite
     *   speed        - px pro frame (negativ = nach links)
     *   hazardAmp    - optional, Amplitude der vertikalen Bewegung (hart)
     *   hazardSpeed  - optional, Geschwindigkeit der vertikalen Bewegung
     */
    constructor(config) {
      this.canvasWidth = config.canvasWidth;
      this.canvasHeight = config.canvasHeight;
      this.x = config.x;
      this.baseGapY = config.gapY;
      this.gapY = config.gapY;
      this.gapSize = config.gapSize;
      this.width = config.width || 64;
      this.speed = config.speed || -2.2;
      this.capHeight = 18;
      this.scored = false;

      // Bewegliche Hindernisse (nur im Schwer-Modus)
      this.hazardAmp = config.hazardAmp || 0;
      this.hazardSpeed = config.hazardSpeed || 0;
      this.hazardPhase = Math.random() * Math.PI * 2;

      // Farb-Variation für die Korallen
      const hueOptions = [
        { main: '#ff6b9d', dark: '#b33a6a', light: '#ffb3cd' }, // rosa
        { main: '#9b59b6', dark: '#5c3070', light: '#d2a7e5' }, // lila
        { main: '#e74c3c', dark: '#8f2518', light: '#f4a398' }, // rot
        { main: '#f39c12', dark: '#a5650a', light: '#ffd38a' }, // orange
      ];
      this.palette = hueOptions[Math.floor(Math.random() * hueOptions.length)];
    }

    update(dt) {
      this.x += this.speed * dt;
      if (this.hazardAmp > 0) {
        this.hazardPhase += this.hazardSpeed * dt;
        this.gapY = this.baseGapY + Math.sin(this.hazardPhase) * this.hazardAmp;
      }
    }

    isOffscreen() {
      return this.x + this.width < 0;
    }

    getTopRect() {
      return {
        left: this.x,
        right: this.x + this.width,
        top: 0,
        bottom: this.gapY - this.gapSize / 2,
      };
    }

    getBottomRect() {
      return {
        left: this.x,
        right: this.x + this.width,
        top: this.gapY + this.gapSize / 2,
        bottom: this.canvasHeight,
      };
    }

    /**
     * Prüft Kollision gegen eine Kreis-Bounds (getBounds vom Fisch).
     */
    collidesWith(bounds) {
      const top = this.getTopRect();
      const bottom = this.getBottomRect();
      return rectCircle(top, bounds) || rectCircle(bottom, bounds);
    }

    /**
     * Hat der Spieler diese Säule passiert? (für Score)
     */
    hasBeenPassed(playerX) {
      return !this.scored && playerX > this.x + this.width;
    }

    draw(ctx) {
      const top = this.getTopRect();
      const bottom = this.getBottomRect();
      this._drawColumn(ctx, top.left, top.top, this.width, top.bottom - top.top, 'top');
      this._drawColumn(ctx, bottom.left, bottom.top, this.width, bottom.bottom - bottom.top, 'bottom');
    }

    _drawColumn(ctx, x, y, w, h, orientation) {
      const p = this.palette;

      // Säule - horizontaler Gradient: linke Seite hell (Licht von oben-links),
      // rechte Seite dunkler. Das ist für beide Säulen (oben/unten) gleich.
      const colGrad = ctx.createLinearGradient(x, 0, x + w, 0);
      colGrad.addColorStop(0, p.light);
      colGrad.addColorStop(0.35, p.main);
      colGrad.addColorStop(1, p.dark);

      ctx.fillStyle = colGrad;
      ctx.fillRect(x, y, w, h);

      // Vertikale Kontur links/rechts
      ctx.strokeStyle = p.dark;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(x + 1, y);
      ctx.lineTo(x + 1, y + h);
      ctx.moveTo(x + w - 1, y);
      ctx.lineTo(x + w - 1, y + h);
      ctx.stroke();

      // Streifen-Textur (wie Koralle/Anemone)
      ctx.strokeStyle = 'rgba(0,0,0,0.12)';
      ctx.lineWidth = 1;
      for (let i = 1; i < 6; i++) {
        const lineX = x + (w / 6) * i;
        ctx.beginPath();
        ctx.moveTo(lineX, y);
        ctx.lineTo(lineX, y + h);
        ctx.stroke();
      }

      // Kappe - eine an der zum Gap zeigenden Seite
      // top-Säule: Kappe unten, bottom-Säule: Kappe oben
      const capH = this.capHeight;
      const capX = x - 4;
      const capW = w + 8;
      const capY = orientation === 'top' ? (y + h - capH) : y;

      // Kappen-Gradient identisch, damit Licht-Richtung konsistent bleibt
      const capGrad = ctx.createLinearGradient(capX, 0, capX + capW, 0);
      capGrad.addColorStop(0, p.light);
      capGrad.addColorStop(0.4, p.main);
      capGrad.addColorStop(1, p.dark);

      ctx.fillStyle = capGrad;
      ctx.fillRect(capX, capY, capW, capH);

      // Rand um die Kappe
      ctx.strokeStyle = p.dark;
      ctx.lineWidth = 2;
      ctx.strokeRect(capX + 1, capY + 1, capW - 2, capH - 2);

      // Schatten-Seam unter bzw. über der Kappe - Richtung der Kappe
      ctx.fillStyle = 'rgba(0,0,0,0.25)';
      if (orientation === 'top') {
        // Kappe ist unten, Säule oben → Schatten wirft die Kappe auf das Wasser darunter
        // (in der Lücke), aber auf der Säule selbst entsteht unter der Kappen-Unterkante
        // ein kleiner dunkler Bereich (die Kappe steht etwas vor).
        // Das zeichnen wir NICHT doppelt - die Kante reicht.
        // Helle Oberkante der Kappe (wo Licht drauf scheint)
        ctx.fillStyle = 'rgba(255,255,255,0.18)';
        ctx.fillRect(capX + 2, capY + 2, capW - 4, 2);
      } else {
        // Bottom-Säule: Kappe ist oben, d.h. Licht von oben-links trifft die Kappen-Oberseite
        ctx.fillStyle = 'rgba(255,255,255,0.22)';
        ctx.fillRect(capX + 2, capY + 2, capW - 4, 3);
      }

      // Dekorative Seeanemonen/Luftblasen oben auf der bottom-cap
      if (orientation === 'bottom') {
        const bubbleColor = p.light;
        ctx.fillStyle = bubbleColor;
        ctx.strokeStyle = p.dark;
        ctx.lineWidth = 1;
        for (let i = 0; i < 3; i++) {
          const bx = capX + 6 + i * (capW - 12) / 2;
          const by = capY + capH - 2;
          ctx.beginPath();
          ctx.arc(bx, by - 4, 3, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        }
      }
    }
  }

  /**
   * Kollision Rechteck ↔ Kreis (für Fisch-Bounds)
   */
  function rectCircle(rect, c) {
    const cx = Math.max(rect.left, Math.min(c.cx, rect.right));
    const cy = Math.max(rect.top,  Math.min(c.cy, rect.bottom));
    const dx = c.cx - cx;
    const dy = c.cy - cy;
    return (dx * dx + dy * dy) < (c.r * c.r);
  }

  global.Pipe = Pipe;
})(window);
