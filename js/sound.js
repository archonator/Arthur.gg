/**
 * sound.js
 * --------
 * Erzeugt Sound-Effekte programmatisch via Web Audio API.
 * Keine externen Audio-Dateien notwendig - die Sounds werden als
 * kurze Oszillator-Töne synthetisiert.
 *
 * AudioContext wird erst nach der ersten User-Interaktion erzeugt,
 * um Browser-Autoplay-Restriktionen zu respektieren.
 */
(function (global) {
  'use strict';

  let ctx = null;
  let muted = false;

  function getCtx() {
    if (ctx) return ctx;
    try {
      const Ctor = window.AudioContext || window.webkitAudioContext;
      if (!Ctor) return null;
      ctx = new Ctor();
    } catch (e) {
      return null;
    }
    return ctx;
  }

  /**
   * Spielt einen kurzen Ton.
   * @param {number} freq    Frequenz in Hz
   * @param {number} duration Dauer in Sekunden
   * @param {string} type    Wellenform ('sine', 'square', 'sawtooth', 'triangle')
   * @param {number} volume  0..1
   */
  function tone(freq, duration, type = 'sine', volume = 0.15) {
    if (muted) return;
    const c = getCtx();
    if (!c) return;

    // Resume, falls suspended (Autoplay-Policy)
    if (c.state === 'suspended') {
      c.resume().catch(() => {});
    }

    const osc = c.createOscillator();
    const gain = c.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, c.currentTime);

    // Attack-Release-Hüllkurve, damit es nicht klickt
    gain.gain.setValueAtTime(0, c.currentTime);
    gain.gain.linearRampToValueAtTime(volume, c.currentTime + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + duration);

    osc.connect(gain);
    gain.connect(c.destination);

    osc.start(c.currentTime);
    osc.stop(c.currentTime + duration + 0.05);
  }

  /**
   * Flap-Sound - kurzer aufsteigender Piep
   */
  function flap() {
    if (muted) return;
    const c = getCtx();
    if (!c) return;

    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(400, c.currentTime);
    osc.frequency.exponentialRampToValueAtTime(700, c.currentTime + 0.08);

    gain.gain.setValueAtTime(0.0001, c.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.08, c.currentTime + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + 0.12);

    osc.connect(gain);
    gain.connect(c.destination);
    osc.start();
    osc.stop(c.currentTime + 0.15);
  }

  /**
   * Score-Sound - kurzer hoher Blip
   */
  function score() {
    tone(880, 0.08, 'triangle', 0.12);
    setTimeout(() => tone(1320, 0.08, 'triangle', 0.12), 60);
  }

  /**
   * Crash-Sound - absteigender Noise-artiger Ton
   */
  function crash() {
    if (muted) return;
    const c = getCtx();
    if (!c) return;

    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(220, c.currentTime);
    osc.frequency.exponentialRampToValueAtTime(55, c.currentTime + 0.4);

    gain.gain.setValueAtTime(0.0001, c.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.2, c.currentTime + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + 0.5);

    osc.connect(gain);
    gain.connect(c.destination);
    osc.start();
    osc.stop(c.currentTime + 0.55);
  }

  /**
   * Hit-Sound - kurzer Thud
   */
  function hit() {
    tone(160, 0.1, 'square', 0.2);
  }

  function setMuted(m) { muted = !!m; }
  function isMuted() { return muted; }

  global.Sound = {
    flap,
    score,
    crash,
    hit,
    setMuted,
    isMuted,
  };
})(window);
