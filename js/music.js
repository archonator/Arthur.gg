/**
 * music.js
 * --------
 * Prozedurale Fahrstuhlmusik (Muzak) via Web Audio API.
 * Kein externes MP3 - alles synthetisiert.
 *
 * - Akkordfolge: Dm7 -> G7 -> Cmaj7 -> Am7 (ii-V-I-vi in C)
 * - 80 BPM, 4/4-Takt, 2 Takte pro Akkord
 * - E-Piano-Pad (Sine + Triangle-Mix), Bass (Sine), Melodie (Triangle, Pentatonik)
 * - Weiches Lowpass-Filter auf dem Master fuer Muzak-Charakter
 * - Lookahead-Scheduler: alle 50ms, bis zu 0.5s voraus
 * - Auto-Fade-In beim Start, Fade-Out beim Stop
 */
(function (global) {
  'use strict';

  class Music {
    constructor() {
      this.ctx = null;
      this.master = null;       // GainNode (fade in/out)
      this.filter = null;       // Lowpass fuer Muzak-Weichheit
      this.playing = false;
      this.muted = false;
      this.volume = 0.18;       // Ziel-Lautstaerke (unter SFX)

      this.bpm = 80;
      this.beatDur = 60 / this.bpm;         // Sekunden pro Viertel
      this.barDur = this.beatDur * 4;       // ein Takt
      this.barsPerChord = 2;

      // Akkordfolge: [Wurzel-MIDI, [Akkordtoene als MIDI], [Pentatonik-Pool (MIDI)]]
      // Root-MIDI: C4 = 60
      this.progression = [
        {
          name: 'Dm7',
          root: 38,              // D2
          chord: [62, 65, 69, 72],  // D4, F4, A4, C5
          mel:   [62, 65, 67, 69, 72, 74], // D Dorisch-ish / D-Moll-Pentatonik +2
        },
        {
          name: 'G7',
          root: 43,              // G2
          chord: [59, 62, 65, 67],  // B3, D4, F4, G4
          mel:   [59, 62, 65, 67, 69, 71], // G-Mixolydisch-Ausschnitt
        },
        {
          name: 'Cmaj7',
          root: 36,              // C2
          chord: [60, 64, 67, 71],  // C4, E4, G4, B4
          mel:   [60, 62, 64, 67, 69, 72], // C-Dur-Pentatonik +2
        },
        {
          name: 'Am7',
          root: 33,              // A1
          chord: [57, 60, 64, 67],  // A3, C4, E4, G4
          mel:   [57, 60, 64, 67, 69, 72], // A-Moll-Pentatonik
        },
      ];

      this.chordIdx = 0;
      this.barCount = 0;
      this.nextBarTime = 0;
      this._schedTimer = null;
      this._lookahead = 0.5;   // Sekunden voraus planen
      this._tick = 50;         // ms zwischen Scheduler-Ticks
    }

    _getCtx() {
      if (this.ctx) return this.ctx;
      try {
        const Ctor = window.AudioContext || window.webkitAudioContext;
        if (!Ctor) return null;
        this.ctx = new Ctor();
      } catch (e) {
        return null;
      }
      return this.ctx;
    }

    _mtof(midi) {
      return 440 * Math.pow(2, (midi - 69) / 12);
    }

    _ensureGraph() {
      const c = this._getCtx();
      if (!c) return false;
      if (this.master) return true;

      this.filter = c.createBiquadFilter();
      this.filter.type = 'lowpass';
      this.filter.frequency.value = 2400;
      this.filter.Q.value = 0.3;

      this.master = c.createGain();
      this.master.gain.value = 0;

      this.filter.connect(this.master);
      this.master.connect(c.destination);
      return true;
    }

    start() {
      if (this.playing) return;
      if (!this._ensureGraph()) return;
      const c = this.ctx;

      if (c.state === 'suspended') {
        c.resume().catch(() => {});
      }

      this.playing = true;
      this.chordIdx = 0;
      this.barCount = 0;

      // Fade-In
      const target = this.muted ? 0 : this.volume;
      const now = c.currentTime;
      this.master.gain.cancelScheduledValues(now);
      this.master.gain.setValueAtTime(this.master.gain.value, now);
      this.master.gain.linearRampToValueAtTime(target, now + 2.0);

      // Ersten Takt etwas in die Zukunft setzen
      this.nextBarTime = now + 0.1;
      this._scheduler();
    }

    stop() {
      if (!this.playing) return;
      this.playing = false;
      if (this._schedTimer) {
        clearTimeout(this._schedTimer);
        this._schedTimer = null;
      }
      if (this.master && this.ctx) {
        const now = this.ctx.currentTime;
        this.master.gain.cancelScheduledValues(now);
        this.master.gain.setValueAtTime(this.master.gain.value, now);
        this.master.gain.linearRampToValueAtTime(0, now + 1.0);
      }
    }

    setMuted(m) {
      this.muted = !!m;
      if (!this.master || !this.ctx) return;
      const now = this.ctx.currentTime;
      const target = this.muted ? 0 : (this.playing ? this.volume : 0);
      this.master.gain.cancelScheduledValues(now);
      this.master.gain.setValueAtTime(this.master.gain.value, now);
      this.master.gain.linearRampToValueAtTime(target, now + 0.4);
    }

    isMuted() { return this.muted; }

    toggleMute() {
      this.setMuted(!this.muted);
      return this.muted;
    }

    _scheduler() {
      if (!this.playing) return;
      const c = this.ctx;
      const horizon = c.currentTime + this._lookahead;

      while (this.nextBarTime < horizon) {
        this._scheduleBar(this.nextBarTime);
        this.nextBarTime += this.barDur;
        this.barCount++;
        if (this.barCount % this.barsPerChord === 0) {
          this.chordIdx = (this.chordIdx + 1) % this.progression.length;
        }
      }

      this._schedTimer = setTimeout(() => this._scheduler(), this._tick);
    }

    _scheduleBar(startTime) {
      const chord = this.progression[this.chordIdx];
      this._playPad(chord, startTime, this.barDur);
      this._playBass(chord, startTime);
      this._playHiHat(startTime);
      // Melodie nur jeden zweiten Takt, sparsam
      if (this.barCount % 2 === 0) {
        this._playMelody(chord, startTime);
      }
    }

    // -- Instrumente ---------------------------------------------------

    _playPad(chord, t0, dur) {
      const c = this.ctx;
      const padGain = c.createGain();
      padGain.gain.setValueAtTime(0, t0);
      padGain.gain.linearRampToValueAtTime(0.08, t0 + 0.4);
      padGain.gain.linearRampToValueAtTime(0.07, t0 + dur * 0.8);
      padGain.gain.linearRampToValueAtTime(0, t0 + dur + 0.1);
      padGain.connect(this.filter);

      chord.chord.forEach((midi, i) => {
        const freq = this._mtof(midi);

        // 2 Oszillatoren pro Ton fuer E-Piano-Feeling
        const osc1 = c.createOscillator();
        osc1.type = 'sine';
        osc1.frequency.value = freq;

        const osc2 = c.createOscillator();
        osc2.type = 'triangle';
        osc2.frequency.value = freq * 2.002;  // leichter Detune fuer Schwebung

        const voiceGain = c.createGain();
        voiceGain.gain.value = 0.25 / chord.chord.length;

        // Sine haelt, Triangle klingt an und fadet schneller (Klavieranschlag)
        const hitGain = c.createGain();
        hitGain.gain.setValueAtTime(0, t0);
        hitGain.gain.linearRampToValueAtTime(0.15, t0 + 0.02);
        hitGain.gain.exponentialRampToValueAtTime(0.001, t0 + 1.8);
        osc2.connect(hitGain).connect(voiceGain);

        osc1.connect(voiceGain);
        voiceGain.connect(padGain);

        osc1.start(t0);
        osc2.start(t0);
        osc1.stop(t0 + dur + 0.2);
        osc2.stop(t0 + 2.0);
      });
    }

    _playBass(chord, t0) {
      const c = this.ctx;
      const beatDur = this.beatDur;

      // Walking-artiger Bass: Root auf 1, Quinte auf 3
      const root = this._mtof(chord.root);
      const fifth = this._mtof(chord.root + 7);
      const notes = [
        { f: root,  t: t0,                 d: beatDur * 1.9 },
        { f: fifth, t: t0 + beatDur * 2,   d: beatDur * 1.9 },
      ];

      notes.forEach((n) => {
        const osc = c.createOscillator();
        osc.type = 'sine';
        osc.frequency.value = n.f;

        const g = c.createGain();
        g.gain.setValueAtTime(0, n.t);
        g.gain.linearRampToValueAtTime(0.22, n.t + 0.02);
        g.gain.exponentialRampToValueAtTime(0.001, n.t + n.d);

        osc.connect(g).connect(this.filter);
        osc.start(n.t);
        osc.stop(n.t + n.d + 0.05);
      });
    }

    _playMelody(chord, t0) {
      const c = this.ctx;
      const beatDur = this.beatDur;
      const pool = chord.mel;

      // 4-7 Melodie-Noten verteilt ueber den Takt
      const count = 4 + Math.floor(Math.random() * 4);
      let prev = null;
      for (let i = 0; i < count; i++) {
        // Bevorzuge Schritte statt Spruenge
        let midi;
        if (prev === null) {
          midi = pool[Math.floor(Math.random() * pool.length)];
        } else {
          const pi = pool.indexOf(prev);
          const step = Math.floor(Math.random() * 3) - 1; // -1, 0, +1
          const ni = Math.max(0, Math.min(pool.length - 1, (pi < 0 ? 0 : pi) + step));
          midi = pool[ni];
        }
        prev = midi;

        const tNote = t0 + (i / count) * this.barDur + (Math.random() - 0.5) * 0.03;
        const dur = beatDur * (0.3 + Math.random() * 0.4);
        const freq = this._mtof(midi);

        const osc = c.createOscillator();
        osc.type = 'triangle';
        osc.frequency.value = freq;

        const g = c.createGain();
        g.gain.setValueAtTime(0, tNote);
        g.gain.linearRampToValueAtTime(0.06, tNote + 0.015);
        g.gain.exponentialRampToValueAtTime(0.001, tNote + dur);

        osc.connect(g).connect(this.filter);
        osc.start(tNote);
        osc.stop(tNote + dur + 0.05);
      }
    }

    _playHiHat(t0) {
      const c = this.ctx;
      const beatDur = this.beatDur;

      // Dezent: auf Beats 2 und 4 einen gefilterten Noise-Burst
      for (let b = 1; b < 4; b += 2) {
        const tHit = t0 + b * beatDur;
        const bufferSize = Math.floor(c.sampleRate * 0.04);
        const buffer = c.createBuffer(1, bufferSize, c.sampleRate);
        const data = buffer.getChannelData(0);
        for (let i = 0; i < bufferSize; i++) {
          data[i] = (Math.random() * 2 - 1) * (1 - i / bufferSize);
        }
        const src = c.createBufferSource();
        src.buffer = buffer;

        const hp = c.createBiquadFilter();
        hp.type = 'highpass';
        hp.frequency.value = 7000;

        const g = c.createGain();
        g.gain.setValueAtTime(0.04, tHit);
        g.gain.exponentialRampToValueAtTime(0.001, tHit + 0.05);

        src.connect(hp).connect(g).connect(this.filter);
        src.start(tHit);
        src.stop(tHit + 0.08);
      }
    }
  }

  global.Music = new Music();
})(window);
