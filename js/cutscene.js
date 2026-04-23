/**
 * cutscene.js - Manga-Style Unterwasser-Dialoge
 * ---------------------------------------------
 * Rendert Dialog-Cutscenes mit liebevollem, leicht naivem Manga-Look:
 *  - Unterwasser-Backdrop mit wogenden Kelp-Silhouetten
 *  - aufsteigende Bläschen & tanzende Lichtstrahlen
 *  - großes Portrait-Medaillon mit Wellen-Rahmen und Kirakira-Sparkles
 *  - cremige Manga-Sprechblase mit Tail zum Sprecher
 *  - süße Portraits mit großen Manga-Augen, Blush & kleinen Details
 */
(function (global) {
  'use strict';

  class Cutscene {
    constructor(canvas) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d');
      this.w = canvas.width;
      this.h = canvas.height;

      this.script = null;
      this.lineIndex = 0;
      this.charIndex = 0;
      this.active = false;
      this.onDone = null;
      this.typewriterSpeed = 1.5;

      this.portraitPulse = 0;
      this.time = 0;

      // Hintergrund-Bläschen
      this.bubbles = [];
      for (let i = 0; i < 28; i++) this.bubbles.push(this._spawnBubble(true));

      // Kirakira-Sparkles um Portrait
      this.sparkles = [];
      for (let i = 0; i < 12; i++) {
        this.sparkles.push({
          angle: Math.random() * Math.PI * 2,
          dist: 84 + Math.random() * 22,
          phase: Math.random() * Math.PI * 2,
          size: 1.8 + Math.random() * 2.4,
          speed: 0.003 + Math.random() * 0.004,
        });
      }

      // Herzen/Extras (z.B. für Sara) - tauchen zufällig auf
      this.floaters = [];

      // Kelp-Phasen
      this.kelpPhases = [
        Math.random() * 10,
        Math.random() * 10,
        Math.random() * 10,
        Math.random() * 10,
      ];
    }

    _spawnBubble(initial) {
      return {
        x: Math.random() * this.w,
        y: initial ? Math.random() * this.h : this.h + 20,
        r: 2 + Math.random() * 8,
        vy: 0.3 + Math.random() * 1.1,
        sway: Math.random() * Math.PI * 2,
        swayAmp: 0.4 + Math.random() * 1.2,
      };
    }

    start(script, onDone) {
      this.script = script.slice();
      this.lineIndex = 0;
      this.charIndex = 0;
      this.active = true;
      this.onDone = onDone;
    }

    isActive() { return this.active; }

    advance() {
      if (!this.active) return;
      const line = this.script[this.lineIndex];
      if (!line) return;
      if (this.charIndex < line.text.length) {
        this.charIndex = line.text.length;
        return;
      }
      this.lineIndex++;
      this.charIndex = 0;
      if (this.lineIndex >= this.script.length) {
        this.active = false;
        if (this.onDone) this.onDone();
      }
    }

    update(dt) {
      if (!this.active) return;
      const line = this.script[this.lineIndex];
      if (!line) return;
      this.charIndex = Math.min(line.text.length, this.charIndex + this.typewriterSpeed * dt);
      this.portraitPulse += 0.06 * dt;
      this.time += dt;

      for (const b of this.bubbles) {
        b.y -= b.vy * dt;
        b.sway += 0.04 * dt;
        if (b.y < -b.r * 2) Object.assign(b, this._spawnBubble(false));
      }

      for (const s of this.sparkles) s.phase += 0.08 * dt;
    }

    draw() {
      if (!this.active) return;
      const ctx = this.ctx;
      const line = this.script[this.lineIndex];
      if (!line) return;

      const char = Story.getCharacter(line.char);
      const isNarrator = line.char === 'narrator';

      this._drawUnderwaterBackdrop(ctx);
      this._drawLightRays(ctx);
      this._drawKelpSilhouettes(ctx);
      this._drawBubbles(ctx);
      this._drawVignette(ctx);

      // Portrait-Medaillon oben mittig (nicht bei Narrator)
      const portraitCX = this.w / 2;
      const portraitCY = 148;
      const portraitR = 68;

      if (!isNarrator) {
        this._drawPortraitMedallion(ctx, line.char, portraitCX, portraitCY, portraitR);
        this._drawNameTag(ctx, char, portraitCX, portraitCY + portraitR + 16);
      } else {
        this._drawNarratorTitle(ctx, portraitCX, 90);
      }

      // Manga-Sprechblase unten
      const boxH = 168;
      const boxY = this.h - boxH - 24;
      const boxX = 20;
      const boxW = this.w - 40;
      const tailX = isNarrator ? null : portraitCX;

      this._drawSpeechBubble(ctx, boxX, boxY, boxW, boxH, tailX, char.accent);

      // Text
      const padding = 22;
      const textX = boxX + padding;
      const textY = boxY + padding + 2;
      const textW = boxW - padding * 2;
      const visibleText = line.text.substring(0, Math.floor(this.charIndex));

      ctx.fillStyle = isNarrator ? '#1a3a58' : '#102c44';
      ctx.font = isNarrator
        ? 'italic 600 16px -apple-system, "Segoe UI", sans-serif'
        : '500 16px -apple-system, "Segoe UI", sans-serif';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      this._wrapText(ctx, visibleText, textX, textY, textW, 22);

      // Blinkender Cursor während Typen
      const isLineDone = this.charIndex >= line.text.length;
      if (!isLineDone && Math.floor(this.time * 0.2) % 2 === 0) {
        // nichts extra (Text läuft schon)
      }

      // Weiter-Hinweis
      if (isLineDone) {
        const isLast = this.lineIndex === this.script.length - 1;
        this._drawContinuePrompt(ctx, boxX + boxW - 34, boxY + boxH - 22, isLast);
      }
    }

    // ==================== Hintergrund ====================

    _drawUnderwaterBackdrop(ctx) {
      const grad = ctx.createLinearGradient(0, 0, 0, this.h);
      grad.addColorStop(0, '#0a3560');
      grad.addColorStop(0.5, '#062a52');
      grad.addColorStop(1, '#02152e');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, this.w, this.h);

      // Sanfter Caustics-Overlay
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = 0.08;
      for (let i = 0; i < 6; i++) {
        const t = this.time * 0.01;
        const cx = (i / 6) * this.w + Math.sin(t + i) * 30;
        const cy = 80 + Math.cos(t * 0.8 + i * 1.4) * 40;
        const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, 140);
        g.addColorStop(0, '#bde4ff');
        g.addColorStop(1, 'rgba(189, 228, 255, 0)');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, this.w, this.h);
      }
      ctx.restore();
    }

    _drawLightRays(ctx) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 4; i++) {
        const ox = (this.w / 5) * (i + 1) + Math.sin(this.time * 0.01 + i) * 12;
        const grad = ctx.createLinearGradient(ox, 0, ox + 30, this.h);
        grad.addColorStop(0, 'rgba(180, 220, 255, 0.12)');
        grad.addColorStop(0.5, 'rgba(180, 220, 255, 0.04)');
        grad.addColorStop(1, 'rgba(180, 220, 255, 0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.moveTo(ox - 22, 0);
        ctx.lineTo(ox + 50, 0);
        ctx.lineTo(ox + 95, this.h);
        ctx.lineTo(ox - 48, this.h);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
    }

    _drawKelpSilhouettes(ctx) {
      ctx.save();
      ctx.fillStyle = 'rgba(4, 20, 42, 0.78)';
      const drawKelp = (baseX, baseY, height, width, phase) => {
        ctx.beginPath();
        for (let y = 0; y <= height; y += 8) {
          const sway = Math.sin(this.time * 0.02 + phase + y * 0.04) * 10;
          const x = baseX + sway + width * (1 - y / height);
          if (y === 0) ctx.moveTo(x, baseY - y);
          else ctx.lineTo(x, baseY - y);
        }
        for (let y = height; y >= 0; y -= 8) {
          const sway = Math.sin(this.time * 0.02 + phase + y * 0.04) * 10;
          const x = baseX + sway - width * (1 - y / height);
          ctx.lineTo(x, baseY - y);
        }
        ctx.closePath();
        ctx.fill();
      };

      drawKelp(22, this.h + 4, 280, 18, this.kelpPhases[0]);
      drawKelp(55, this.h + 4, 200, 12, this.kelpPhases[1]);
      drawKelp(this.w - 25, this.h + 4, 310, 20, this.kelpPhases[2]);
      drawKelp(this.w - 62, this.h + 4, 220, 14, this.kelpPhases[3]);
      ctx.restore();

      // Kleine Koralle unten mittig
      ctx.save();
      ctx.fillStyle = 'rgba(160, 60, 90, 0.45)';
      const cY = this.h - 8;
      const cX = this.w / 2;
      for (let i = -2; i <= 2; i++) {
        ctx.beginPath();
        ctx.ellipse(cX + i * 14, cY - Math.abs(i) * 4, 6, 14 - Math.abs(i) * 2, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    _drawBubbles(ctx) {
      for (const b of this.bubbles) {
        const x = b.x + Math.sin(b.sway) * b.swayAmp * 6;
        ctx.beginPath();
        ctx.arc(x, b.y, b.r, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(180, 220, 255, 0.16)';
        ctx.fill();
        ctx.beginPath();
        ctx.arc(x - b.r * 0.35, b.y - b.r * 0.35, b.r * 0.35, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
        ctx.fill();
        ctx.beginPath();
        ctx.arc(x, b.y, b.r, 0, Math.PI * 2);
        ctx.strokeStyle = 'rgba(200, 230, 255, 0.4)';
        ctx.lineWidth = 0.8;
        ctx.stroke();
      }
    }

    _drawVignette(ctx) {
      const grad = ctx.createRadialGradient(
        this.w / 2, this.h / 2, this.w * 0.28,
        this.w / 2, this.h / 2, this.w * 0.95
      );
      grad.addColorStop(0, 'rgba(0, 0, 0, 0)');
      grad.addColorStop(1, 'rgba(0, 0, 0, 0.6)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, this.w, this.h);
    }

    // ==================== Portrait-Medaillon ====================

    _drawPortraitMedallion(ctx, charId, cx, cy, r) {
      const char = Story.getCharacter(charId);
      const pulse = Math.sin(this.portraitPulse) * 1.5;

      // Weiter Glow
      ctx.save();
      const glow = ctx.createRadialGradient(cx, cy, r * 0.6, cx, cy, r * 1.7);
      glow.addColorStop(0, this._hexA(char.accent || '#ffd58a', 0.55));
      glow.addColorStop(1, this._hexA(char.accent || '#ffd58a', 0));
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(cx, cy, r * 1.7, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Kirakira-Sparkles (Manga)
      for (const s of this.sparkles) {
        const a = s.angle + this.time * s.speed;
        const sx = cx + Math.cos(a) * s.dist;
        const sy = cy + Math.sin(a) * s.dist;
        const pop = (Math.sin(s.phase) + 1) / 2;
        this._drawSparkle(ctx, sx, sy, s.size * (0.55 + pop * 0.9));
      }

      // Äußerer welliger Rahmen (Seashell-Effekt)
      ctx.save();
      ctx.strokeStyle = char.accent || '#fff';
      ctx.lineWidth = 3;
      ctx.beginPath();
      this._wavyCircle(ctx, cx, cy, r + 7, 14, 2.2);
      ctx.stroke();

      ctx.strokeStyle = 'rgba(255, 255, 255, 0.35)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      this._wavyCircle(ctx, cx, cy, r + 3, 14, 1.4);
      ctx.stroke();
      ctx.restore();

      // Hintergrund-Kreis (sanfter Gradient)
      ctx.save();
      const bg = ctx.createRadialGradient(cx - r * 0.4, cy - r * 0.6, r * 0.1, cx, cy, r);
      bg.addColorStop(0, '#ffffff');
      bg.addColorStop(0.55, this._lighten(char.color || '#88c', 0.25));
      bg.addColorStop(1, this._darken(char.color || '#445', 0.6));
      ctx.fillStyle = bg;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Charakter
      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.clip();
      ctx.translate(cx, cy + pulse);
      ctx.scale(1.9, 1.9);
      switch (charId) {
        case 'arthur':    this._portraitArthur(ctx); break;
        case 'sara':      this._portraitSara(ctx); break;
        case 'juri':      this._portraitJuri(ctx); break;
        case 'kay':       this._portraitKay(ctx); break;
        case 'alina':     this._portraitKraken(ctx, '#26c6da', '#00796b'); break;
        case 'leon':      this._portraitKraken(ctx, '#ff9f43', '#c77a0a'); break;
        case 'jellyfish': this._portraitJellyfish(ctx); break;
        default:          this._portraitGeneric(ctx, char);
      }
      ctx.restore();

      // Glanz-Highlight oben links
      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.clip();
      const gloss = ctx.createRadialGradient(
        cx - r * 0.45, cy - r * 0.55, 2,
        cx - r * 0.45, cy - r * 0.55, r * 0.8
      );
      gloss.addColorStop(0, 'rgba(255, 255, 255, 0.55)');
      gloss.addColorStop(0.6, 'rgba(255, 255, 255, 0)');
      ctx.fillStyle = gloss;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    _drawNameTag(ctx, char, cx, cy) {
      const name = char.name;
      ctx.save();
      ctx.font = 'bold 15px -apple-system, "Segoe UI", sans-serif';
      const tw = ctx.measureText(name).width;
      const padX = 16;
      const w = tw + padX * 2;
      const h = 26;
      const x = cx - w / 2;
      const y = cy;

      ctx.shadowColor = 'rgba(0,0,0,0.4)';
      ctx.shadowBlur = 6;
      ctx.shadowOffsetY = 2;

      const grad = ctx.createLinearGradient(x, y, x, y + h);
      grad.addColorStop(0, char.accent || '#fff');
      grad.addColorStop(1, this._darken(char.accent || '#fff', 0.65));
      ctx.fillStyle = grad;
      this._ribbon(ctx, x, y, w, h);
      ctx.fill();

      ctx.shadowBlur = 0;
      ctx.shadowOffsetY = 0;

      ctx.strokeStyle = 'rgba(255,255,255,0.8)';
      ctx.lineWidth = 1.5;
      this._ribbon(ctx, x, y, w, h);
      ctx.stroke();

      // Innenlinie
      ctx.strokeStyle = 'rgba(255,255,255,0.4)';
      ctx.lineWidth = 0.8;
      this._ribbon(ctx, x + 3, y + 3, w - 6, h - 6);
      ctx.stroke();

      ctx.fillStyle = '#fff';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.shadowColor = 'rgba(0,0,0,0.6)';
      ctx.shadowBlur = 3;
      ctx.fillText(name, cx, y + h / 2);
      ctx.restore();
    }

    _drawNarratorTitle(ctx, cx, cy) {
      ctx.save();
      ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
      ctx.font = 'italic 700 18px -apple-system, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.shadowColor = 'rgba(0,0,0,0.7)';
      ctx.shadowBlur = 6;
      ctx.fillText('~ Erzähler ~', cx, cy);
      ctx.restore();
    }

    // ==================== Sprechblase ====================

    _drawSpeechBubble(ctx, x, y, w, h, tailX, accentColor) {
      ctx.save();
      ctx.shadowColor = 'rgba(0, 0, 0, 0.4)';
      ctx.shadowBlur = 14;
      ctx.shadowOffsetY = 4;

      const r = 22;
      ctx.beginPath();
      ctx.moveTo(x + r, y);

      if (tailX !== null && tailX !== undefined &&
          tailX > x + r + 20 && tailX < x + w - r - 20) {
        ctx.lineTo(tailX - 16, y);
        ctx.quadraticCurveTo(tailX - 10, y - 20, tailX - 2, y - 24);
        ctx.quadraticCurveTo(tailX + 10, y - 14, tailX + 16, y);
        ctx.lineTo(x + w - r, y);
      } else {
        ctx.lineTo(x + w - r, y);
      }

      ctx.quadraticCurveTo(x + w, y, x + w, y + r);
      ctx.lineTo(x + w, y + h - r);
      ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
      ctx.lineTo(x + r, y + h);
      ctx.quadraticCurveTo(x, y + h, x, y + h - r);
      ctx.lineTo(x, y + r);
      ctx.quadraticCurveTo(x, y, x + r, y);
      ctx.closePath();

      const grad = ctx.createLinearGradient(x, y, x, y + h);
      grad.addColorStop(0, '#fbfdff');
      grad.addColorStop(1, '#dce9f6');
      ctx.fillStyle = grad;
      ctx.fill();

      ctx.shadowBlur = 0;
      ctx.shadowOffsetY = 0;

      ctx.lineWidth = 3;
      ctx.strokeStyle = accentColor || '#2b3e66';
      ctx.stroke();

      // Innere Zierlinie
      ctx.lineWidth = 1;
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.9)';
      ctx.beginPath();
      this._roundedRect(ctx, x + 5, y + 5, w - 10, h - 10, r - 6);
      ctx.stroke();

      // Dezente Pünktchen-Screentone oben links (typisch Manga)
      ctx.save();
      ctx.globalAlpha = 0.08;
      ctx.fillStyle = accentColor || '#2b3e66';
      for (let dy = 10; dy < 40; dy += 5) {
        for (let dx = 10; dx < 40; dx += 5) {
          if ((dx + dy) % 10 === 0) {
            ctx.beginPath();
            ctx.arc(x + dx, y + dy, 1.2, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }
      ctx.restore();

      ctx.restore();
    }

    _drawContinuePrompt(ctx, x, y, isLast) {
      const pulse = (Math.sin(this.time * 0.12) + 1) / 2;
      ctx.save();
      ctx.globalAlpha = 0.65 + pulse * 0.35;

      // Kleine Bubble
      ctx.fillStyle = '#0e2c44';
      ctx.beginPath();
      ctx.arc(x, y, 10 + pulse * 2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255, 255, 255, 0.25)';
      ctx.beginPath();
      ctx.arc(x - 3, y - 3, 3, 0, Math.PI * 2);
      ctx.fill();

      // Symbol: ▶ oder ★ (für letzte Zeile)
      ctx.fillStyle = '#fff';
      if (isLast) {
        this._drawSparkle(ctx, x, y, 4.5);
      } else {
        ctx.beginPath();
        ctx.moveTo(x - 3, y - 4);
        ctx.lineTo(x + 5, y);
        ctx.lineTo(x - 3, y + 4);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
    }

    // ==================== Utilities ====================

    _drawSparkle(ctx, x, y, size) {
      ctx.save();
      ctx.translate(x, y);
      ctx.fillStyle = 'rgba(255, 248, 190, 0.95)';
      ctx.shadowColor = '#ffec8a';
      ctx.shadowBlur = 8;
      ctx.beginPath();
      ctx.moveTo(0, -size * 1.6);
      ctx.quadraticCurveTo(size * 0.18, 0, size * 1.6, 0);
      ctx.quadraticCurveTo(size * 0.18, 0, 0, size * 1.6);
      ctx.quadraticCurveTo(-size * 0.18, 0, -size * 1.6, 0);
      ctx.quadraticCurveTo(-size * 0.18, 0, 0, -size * 1.6);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    _wavyCircle(ctx, cx, cy, r, bumps, amp) {
      const steps = 120;
      for (let i = 0; i <= steps; i++) {
        const a = (i / steps) * Math.PI * 2;
        const rad = r + Math.sin(a * bumps + this.time * 0.02) * amp;
        const xx = cx + Math.cos(a) * rad;
        const yy = cy + Math.sin(a) * rad;
        if (i === 0) ctx.moveTo(xx, yy);
        else ctx.lineTo(xx, yy);
      }
    }

    _ribbon(ctx, x, y, w, h) {
      const notch = 9;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + w, y);
      ctx.lineTo(x + w - notch, y + h / 2);
      ctx.lineTo(x + w, y + h);
      ctx.lineTo(x, y + h);
      ctx.lineTo(x + notch, y + h / 2);
      ctx.closePath();
    }

    _roundedRect(ctx, x, y, w, h, r) {
      ctx.moveTo(x + r, y);
      ctx.lineTo(x + w - r, y);
      ctx.quadraticCurveTo(x + w, y, x + w, y + r);
      ctx.lineTo(x + w, y + h - r);
      ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
      ctx.lineTo(x + r, y + h);
      ctx.quadraticCurveTo(x, y + h, x, y + h - r);
      ctx.lineTo(x, y + r);
      ctx.quadraticCurveTo(x, y, x + r, y);
      ctx.closePath();
    }

    _wrapText(ctx, text, x, y, maxWidth, lineHeight) {
      const words = text.split(' ');
      let line = '';
      let yy = y;
      for (let n = 0; n < words.length; n++) {
        const test = line + words[n] + ' ';
        const w = ctx.measureText(test).width;
        if (w > maxWidth && n > 0) {
          ctx.fillText(line, x, yy);
          line = words[n] + ' ';
          yy += lineHeight;
        } else {
          line = test;
        }
      }
      ctx.fillText(line, x, yy);
    }

    _hexA(hex, a) {
      if (!hex) return `rgba(255,255,255,${a})`;
      if (hex.startsWith('rgb')) return hex;
      let h = hex.replace('#', '');
      if (h.length === 3) h = h.split('').map(c => c + c).join('');
      const r = parseInt(h.substring(0, 2), 16);
      const g = parseInt(h.substring(2, 4), 16);
      const b = parseInt(h.substring(4, 6), 16);
      return `rgba(${r}, ${g}, ${b}, ${a})`;
    }

    _darken(hex, f) {
      if (!hex) return '#222';
      let h = hex.replace('#', '');
      if (h.length === 3) h = h.split('').map(c => c + c).join('');
      const r = Math.floor(parseInt(h.substring(0, 2), 16) * f);
      const g = Math.floor(parseInt(h.substring(2, 4), 16) * f);
      const b = Math.floor(parseInt(h.substring(4, 6), 16) * f);
      return `rgb(${r}, ${g}, ${b})`;
    }

    _lighten(hex, f) {
      if (!hex) return '#fff';
      let h = hex.replace('#', '');
      if (h.length === 3) h = h.split('').map(c => c + c).join('');
      const r = Math.min(255, parseInt(h.substring(0, 2), 16) + Math.floor(255 * f));
      const g = Math.min(255, parseInt(h.substring(2, 4), 16) + Math.floor(255 * f));
      const b = Math.min(255, parseInt(h.substring(4, 6), 16) + Math.floor(255 * f));
      return `rgb(${r}, ${g}, ${b})`;
    }

    _drawHeart(ctx, x, y, s) {
      ctx.beginPath();
      ctx.moveTo(x, y + s * 0.7);
      ctx.bezierCurveTo(x + s * 1.3, y - s * 0.2, x + s * 0.8, y - s * 1.2, x, y - s * 0.3);
      ctx.bezierCurveTo(x - s * 0.8, y - s * 1.2, x - s * 1.3, y - s * 0.2, x, y + s * 0.7);
      ctx.closePath();
      ctx.fill();
    }

    _mangaEye(ctx, cx, cy, r, irisColor) {
      // weisses Auge
      ctx.fillStyle = '#fff';
      ctx.strokeStyle = '#101820';
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Iris
      ctx.fillStyle = irisColor;
      ctx.beginPath();
      ctx.arc(cx + 0.4, cy + 0.4, r * 0.7, 0, Math.PI * 2);
      ctx.fill();
      // Dunklere Iris-Tiefe
      ctx.fillStyle = this._darken(irisColor, 0.55);
      ctx.beginPath();
      ctx.arc(cx + 0.4, cy + 0.8, r * 0.45, 0, Math.PI * 2);
      ctx.fill();
      // Pupille
      ctx.fillStyle = '#000';
      ctx.beginPath();
      ctx.arc(cx + 0.4, cy + 0.4, r * 0.3, 0, Math.PI * 2);
      ctx.fill();
      // Manga-Highlights
      ctx.fillStyle = '#fff';
      ctx.beginPath();
      ctx.arc(cx - r * 0.38, cy - r * 0.42, r * 0.28, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(cx + r * 0.18, cy + r * 0.3, r * 0.12, 0, Math.PI * 2);
      ctx.fill();
    }

    // ==================== Portraits ====================

    _portraitArthur(ctx) {
      // Glow
      ctx.shadowColor = '#aee6ff';
      ctx.shadowBlur = 10;

      // Schwanz
      ctx.fillStyle = '#6cc9ff';
      ctx.strokeStyle = '#1a5f8f';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(-15, 0);
      ctx.quadraticCurveTo(-24, -10, -26, 0);
      ctx.quadraticCurveTo(-24, 10, -15, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Rücken-Flosse
      ctx.fillStyle = '#6cc9ff';
      ctx.beginPath();
      ctx.moveTo(-4, -11);
      ctx.quadraticCurveTo(0, -20, 6, -10);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Körper
      ctx.fillStyle = '#5bb8e8';
      ctx.beginPath();
      ctx.ellipse(0, 0, 17, 13, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.stroke();

      // Bauch-Highlight
      ctx.fillStyle = 'rgba(255, 255, 255, 0.35)';
      ctx.beginPath();
      ctx.ellipse(-2, 5, 10, 3, 0, 0, Math.PI * 2);
      ctx.fill();

      // Streifen
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.5)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(-10, -2);
      ctx.quadraticCurveTo(-2, 1, 8, -2);
      ctx.stroke();

      // Großes Manga-Auge
      this._mangaEye(ctx, 6, -3, 5.5, '#1a4e6e');

      // Blush
      ctx.fillStyle = 'rgba(255, 140, 170, 0.55)';
      ctx.beginPath();
      ctx.ellipse(-2, 4, 3, 1.5, 0, 0, Math.PI * 2);
      ctx.fill();

      // Kleiner Mund - entschlossenes Lächeln
      ctx.strokeStyle = '#1a4e6e';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(11, 2, 2.5, 0, Math.PI * 0.9);
      ctx.stroke();

      // Mini-Leuchtpunkt an Flosse (Leuchtfisch)
      ctx.fillStyle = '#fff6c4';
      ctx.shadowColor = '#fffab0';
      ctx.shadowBlur = 4;
      ctx.beginPath();
      ctx.arc(2, -13, 1.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;
    }

    _portraitSara(ctx) {
      ctx.shadowColor = '#ffc0dc';
      ctx.shadowBlur = 10;

      // Schwanz (Herz-ähnlich)
      ctx.fillStyle = '#ffb3d6';
      ctx.strokeStyle = '#b8357a';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(-15, 0);
      ctx.quadraticCurveTo(-26, -12, -24, -2);
      ctx.quadraticCurveTo(-22, 0, -24, 2);
      ctx.quadraticCurveTo(-26, 12, -15, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Rücken-Flosse (mit kleiner Doppel-Welle)
      ctx.fillStyle = '#ffc2dc';
      ctx.beginPath();
      ctx.moveTo(-4, -11);
      ctx.quadraticCurveTo(-2, -18, 1, -14);
      ctx.quadraticCurveTo(4, -20, 7, -10);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Körper
      ctx.fillStyle = '#ff9ec7';
      ctx.beginPath();
      ctx.ellipse(0, 0, 17, 13, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.stroke();

      // Bauch-Highlight
      ctx.fillStyle = 'rgba(255, 255, 255, 0.4)';
      ctx.beginPath();
      ctx.ellipse(-2, 5, 10, 3, 0, 0, Math.PI * 2);
      ctx.fill();

      // Herzen-Deko auf Körper
      ctx.fillStyle = 'rgba(255, 100, 160, 0.6)';
      this._drawHeart(ctx, -4, -1, 1.4);
      this._drawHeart(ctx, 2, 2, 1.1);

      // Großes Manga-Auge mit Wimpern
      this._mangaEye(ctx, 6, -3, 5.5, '#6b2a52');
      // Wimpern
      ctx.strokeStyle = '#3a1028';
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      ctx.moveTo(10, -6); ctx.lineTo(12, -8);
      ctx.moveTo(8, -7); ctx.lineTo(9, -9);
      ctx.stroke();

      // Blush
      ctx.fillStyle = 'rgba(255, 100, 150, 0.6)';
      ctx.beginPath();
      ctx.ellipse(-2, 4, 3, 1.5, 0, 0, Math.PI * 2);
      ctx.fill();

      // Mund
      ctx.strokeStyle = '#6b2a52';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(11, 2, 2, 0, Math.PI * 0.8);
      ctx.stroke();

      // Schwebendes Herz neben ihr
      ctx.fillStyle = 'rgba(255, 120, 170, 0.85)';
      this._drawHeart(ctx, 14, -10, 2.2);
    }

    _portraitJuri(ctx) {
      ctx.shadowColor = '#ff3020';
      ctx.shadowBlur = 10;

      // Schwanz (gezackt)
      ctx.fillStyle = '#1f1010';
      ctx.strokeStyle = '#5a0000';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(-16, 0);
      ctx.lineTo(-26, -9);
      ctx.lineTo(-22, -3);
      ctx.lineTo(-28, 0);
      ctx.lineTo(-22, 3);
      ctx.lineTo(-26, 9);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Rücken-Stachel
      ctx.fillStyle = '#5a0000';
      for (let i = 0; i < 3; i++) {
        ctx.beginPath();
        ctx.moveTo(-8 + i * 7, -12);
        ctx.lineTo(-5 + i * 7, -18);
        ctx.lineTo(-3 + i * 7, -12);
        ctx.closePath();
        ctx.fill();
      }

      // Körper
      ctx.fillStyle = '#1f1010';
      ctx.beginPath();
      ctx.ellipse(0, 0, 20, 14, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.stroke();

      // Panzer-Platten
      ctx.strokeStyle = '#8b0000';
      ctx.lineWidth = 1;
      for (let i = -1; i <= 1; i++) {
        ctx.beginPath();
        ctx.moveTo(i * 6, -11);
        ctx.lineTo(i * 6, 11);
        ctx.stroke();
      }

      // Böse Augen (manga schmal + glühend)
      ctx.fillStyle = '#ff2020';
      ctx.shadowColor = '#ff0000';
      ctx.shadowBlur = 8;
      ctx.beginPath();
      ctx.moveTo(2, -4); ctx.lineTo(9, -6); ctx.lineTo(9, -3); ctx.lineTo(2, -2); ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(11, -5); ctx.lineTo(17, -6); ctx.lineTo(17, -3); ctx.lineTo(11, -3); ctx.closePath();
      ctx.fill();
      ctx.shadowBlur = 0;

      // Augenbrauen (böse)
      ctx.strokeStyle = '#8b0000';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(1, -8); ctx.lineTo(9, -6);
      ctx.moveTo(11, -7); ctx.lineTo(19, -8);
      ctx.stroke();

      // Grinser + Zähne
      ctx.strokeStyle = '#8b0000';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(3, 6); ctx.lineTo(17, 5);
      ctx.stroke();
      ctx.fillStyle = '#fff';
      for (let i = 0; i < 3; i++) {
        ctx.beginPath();
        ctx.moveTo(5 + i * 5, 5);
        ctx.lineTo(7 + i * 5, 10);
        ctx.lineTo(9 + i * 5, 5);
        ctx.closePath();
        ctx.fill();
      }
    }

    _portraitKay(ctx) {
      ctx.shadowColor = '#9c4dff';
      ctx.shadowBlur = 8;

      // Kopf
      ctx.fillStyle = '#4a148c';
      ctx.strokeStyle = '#1a0340';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(0, -3, 16, Math.PI, 0);
      ctx.lineTo(16, 4);
      ctx.lineTo(-16, 4);
      ctx.closePath();
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.stroke();

      // Tentakel
      ctx.strokeStyle = '#6a1b9a';
      ctx.lineWidth = 3;
      ctx.lineCap = 'round';
      for (let i = -2; i <= 2; i++) {
        ctx.beginPath();
        ctx.moveTo(i * 6, 4);
        ctx.quadraticCurveTo(i * 6 + 3 * Math.sin(this.time * 0.03 + i), 12, i * 7, 22);
        ctx.stroke();
      }

      // Mechanische Armringe
      ctx.strokeStyle = '#b0b0b0';
      ctx.lineWidth = 1;
      for (let i = -2; i <= 2; i++) {
        ctx.beginPath();
        ctx.moveTo(i * 6 - 2, 8);
        ctx.lineTo(i * 6 + 2, 8);
        ctx.stroke();
      }

      // Zahnrad auf Kopf
      ctx.fillStyle = '#c0c0c0';
      ctx.beginPath();
      ctx.arc(0, -14, 2.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#4a148c';
      ctx.beginPath();
      ctx.arc(0, -14, 1, 0, Math.PI * 2);
      ctx.fill();

      // Augen - elektro-grün, Manga-Leuchten
      ctx.fillStyle = '#00e676';
      ctx.shadowColor = '#00e676';
      ctx.shadowBlur = 8;
      ctx.beginPath();
      ctx.arc(-6, -6, 4, 0, Math.PI * 2);
      ctx.arc(6, -6, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;

      // Pupille
      ctx.fillStyle = '#004d1a';
      ctx.beginPath();
      ctx.arc(-5, -6, 1.5, 0, Math.PI * 2);
      ctx.arc(7, -6, 1.5, 0, Math.PI * 2);
      ctx.fill();

      // Highlight
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(-7, -7, 1.2, 0, Math.PI * 2);
      ctx.arc(5, -7, 1.2, 0, Math.PI * 2);
      ctx.fill();

      // Kleiner schräger Mund
      ctx.strokeStyle = '#1a0340';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(-3, 1);
      ctx.lineTo(3, 2);
      ctx.stroke();
    }

    _portraitKraken(ctx, col, accent) {
      ctx.shadowColor = col;
      ctx.shadowBlur = 6;

      // Kopf
      ctx.fillStyle = col;
      ctx.strokeStyle = accent;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(0, -5, 15, Math.PI, 0);
      ctx.lineTo(15, 3);
      ctx.lineTo(-15, 3);
      ctx.closePath();
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.stroke();

      // Flügel-Tentakel (animiert)
      ctx.strokeStyle = col;
      ctx.lineWidth = 4;
      ctx.lineCap = 'round';
      const wave = Math.sin(this.time * 0.04) * 3;
      ctx.beginPath();
      ctx.moveTo(-15, -2);
      ctx.quadraticCurveTo(-30, -10 + wave, -26, -22);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(15, -2);
      ctx.quadraticCurveTo(30, -10 - wave, 26, -22);
      ctx.stroke();

      // Untere Tentakel
      ctx.lineWidth = 2.5;
      for (let i = -2; i <= 2; i++) {
        ctx.beginPath();
        ctx.moveTo(i * 5, 3);
        ctx.quadraticCurveTo(i * 5 + 2 * Math.sin(this.time * 0.03 + i), 12, i * 6, 22);
        ctx.stroke();
      }

      // Kopf-Highlight
      ctx.fillStyle = 'rgba(255, 255, 255, 0.3)';
      ctx.beginPath();
      ctx.ellipse(-5, -10, 6, 3, 0, 0, Math.PI * 2);
      ctx.fill();

      // Freundliche Manga-Augen
      this._mangaEye(ctx, -6, -6, 4, '#232');
      this._mangaEye(ctx, 6, -6, 4, '#232');

      // Blush
      ctx.fillStyle = 'rgba(255, 100, 140, 0.5)';
      ctx.beginPath();
      ctx.ellipse(-10, -1, 2.5, 1.2, 0, 0, Math.PI * 2);
      ctx.ellipse(10, -1, 2.5, 1.2, 0, 0, Math.PI * 2);
      ctx.fill();

      // Lächeln
      ctx.strokeStyle = accent;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(0, 0, 4, 0, Math.PI);
      ctx.stroke();
    }

    _portraitJellyfish(ctx) {
      ctx.shadowColor = '#d1c4e9';
      ctx.shadowBlur = 10;

      // Glocke
      ctx.fillStyle = 'rgba(209, 196, 233, 0.92)';
      ctx.strokeStyle = '#7e57c2';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(0, -3, 16, Math.PI, 0);
      ctx.lineTo(16, 3);
      ctx.lineTo(-16, 3);
      ctx.closePath();
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.stroke();

      // Muster auf Glocke
      ctx.strokeStyle = 'rgba(126, 87, 194, 0.5)';
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      ctx.arc(0, -3, 11, Math.PI, 0);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, -3, 6, Math.PI, 0);
      ctx.stroke();

      // Tentakel (wellig)
      ctx.strokeStyle = '#7e57c2';
      ctx.lineWidth = 1.2;
      ctx.lineCap = 'round';
      for (let i = -3; i <= 3; i++) {
        ctx.beginPath();
        ctx.moveTo(i * 4, 3);
        const waveA = Math.sin(this.time * 0.03 + i) * 2;
        ctx.quadraticCurveTo(i * 4 + 2 + waveA, 14, i * 4 + waveA, 26);
        ctx.stroke();
      }

      // Manga-Augen
      this._mangaEye(ctx, -5, -6, 3.2, '#4a2d87');
      this._mangaEye(ctx, 5, -6, 3.2, '#4a2d87');

      // Blush
      ctx.fillStyle = 'rgba(180, 120, 200, 0.5)';
      ctx.beginPath();
      ctx.ellipse(-8, -2, 2, 1, 0, 0, Math.PI * 2);
      ctx.ellipse(8, -2, 2, 1, 0, 0, Math.PI * 2);
      ctx.fill();

      // Kleiner besorgter Mund
      ctx.strokeStyle = '#4a2d87';
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      ctx.moveTo(-2, 0);
      ctx.quadraticCurveTo(0, -2, 2, 0);
      ctx.stroke();
    }

    _portraitGeneric(ctx, char) {
      ctx.fillStyle = char.accent;
      ctx.beginPath();
      ctx.arc(0, 0, 16, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.font = 'bold 20px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('?', 0, 0);
    }
  }

  global.Cutscene = Cutscene;
})(window);
