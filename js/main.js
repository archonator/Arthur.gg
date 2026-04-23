/**
 * main.js
 * -------
 * Einstiegspunkt. Verbindet Game und UI, registriert Input-Events.
 */
(function () {
  'use strict';

  window.addEventListener('DOMContentLoaded', () => {
    const canvas = document.getElementById('game-canvas');
    const game = new Game(canvas);
    const ui = new UI();

    ui.init();
    game.setDifficulty('easy');
    ui.showStart();

    // -- Musik: Menue-MP3 (Morning) + In-Game-MP3 (Space Jazz) ---
    const musicBtn = document.getElementById('btn-music');
    const menuAudio = document.getElementById('menu-audio');
    const gameAudio = document.getElementById('game-audio');
    if (menuAudio) menuAudio.volume = 0.45;
    if (gameAudio) gameAudio.volume = 0.10;

    // Vorher gespeicherten Mute-Status laden
    let musicMuted = false;
    try {
      musicMuted = localStorage.getItem('arthurs-music-muted') === '1';
    } catch (e) { /* ignore */ }
    if (menuAudio) menuAudio.muted = musicMuted;
    if (gameAudio) gameAudio.muted = musicMuted;
    if (musicBtn) {
      musicBtn.classList.toggle('muted', musicMuted);
      musicBtn.innerHTML = musicMuted ? '&#9834;' : '&#9835;';
    }

    // Kontext: laeuft gerade aktives Gameplay (HUD sichtbar)?
    function isGameplay() {
      const hud = document.getElementById('hud');
      return hud && !hud.classList.contains('hidden');
    }

    function tryPlay(el) {
      if (!el || musicMuted) return;
      const p = el.play();
      if (p && typeof p.catch === 'function') p.catch(() => { /* Autoplay blockiert */ });
    }

    function applyMusicState() {
      if (musicMuted) {
        if (menuAudio) menuAudio.pause();
        if (gameAudio) gameAudio.pause();
        return;
      }
      if (isGameplay()) {
        // Im Spiel: keine Musik, nur SFX
        if (menuAudio) menuAudio.pause();
        if (gameAudio) gameAudio.pause();
      } else {
        // Menue/Cutscene/Game-Over: Menue-Musik laeuft durch
        if (gameAudio) gameAudio.pause();
        tryPlay(menuAudio);
      }
    }

    // Sofort versuchen, bevor auf Interaktion gewartet wird
    tryPlay(menuAudio);

    // Beobachte HUD & Overlays -> schalte Musik passend
    const observer = new MutationObserver(() => {
      applyMusicState();
    });
    ['menu-start', 'menu-gameover', 'menu-highscores', 'hud'].forEach((id) => {
      const el = document.getElementById(id);
      if (el) observer.observe(el, { attributes: true, attributeFilter: ['class'] });
    });

    // Erste User-Interaktion: Autoplay ist dann garantiert erlaubt
    function kickMusic() {
      applyMusicState();
    }
    window.addEventListener('pointerdown', kickMusic, { once: false });
    window.addEventListener('keydown', kickMusic, { once: false });
    window.addEventListener('touchstart', kickMusic, { once: false, passive: true });

    if (musicBtn) {
      musicBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        musicMuted = !musicMuted;
        if (menuAudio) menuAudio.muted = musicMuted;
        if (gameAudio) gameAudio.muted = musicMuted;
        musicBtn.classList.toggle('muted', musicMuted);
        musicBtn.innerHTML = musicMuted ? '&#9834;' : '&#9835;';
        try {
          localStorage.setItem('arthurs-music-muted', musicMuted ? '1' : '0');
        } catch (err) { /* ignore */ }

        applyMusicState();
      });
    }

    game.onScoreChange = (score) => ui.updateScore(score);

    game.onGameOver = (data) => {
      if (data.victory) {
        ui.showStart();
      } else {
        ui.showGameOver(data);
      }
    };

    game.onStateChange = (state) => {
      // HUD ein/ausblenden je nach State
      if (state === game.STATES.PLAYING || state === game.STATES.BOSS) {
        ui.showHud();
      } else if (state === game.STATES.MENU) {
        ui.showStart();
      } else if (state === game.STATES.CUTSCENE || state === game.STATES.VICTORY) {
        ui.hideHud();
        ui.hideAll();
      }
    };

    ui.on('difficultyChanged', (d) => {
      game.setDifficulty(d);
    });

    ui.on('startEndless', (d) => {
      game.setDifficulty(d);
      ui.showHud();
      ui.updateScore(0);
      game.startEndlessRun();
    });

    ui.on('startStory', () => {
      ui.hideAll();
      ui.updateScore(0);
      game.startStoryMode();
    });

    ui.on('retry', () => {
      ui.hideAll();
      ui.updateScore(0);
      game.retryCurrentLevel();
    });

    ui.on('pause', () => {
      if (game.state === game.STATES.PLAYING || game.state === game.STATES.BOSS) {
        game.pause();
        ui.showPause();
      }
    });

    ui.on('resume', () => {
      if (game.state === game.STATES.PAUSED) {
        game.resume();
        ui.hidePause();
      }
    });

    ui.on('quit', () => {
      game.returnToMenu();
      ui.showStart();
    });

    // Tastatur
    document.addEventListener('keydown', (e) => {
      if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'Enter') {
        if (game.state === game.STATES.PLAYING ||
            game.state === game.STATES.BOSS ||
            game.state === game.STATES.CUTSCENE ||
            game.state === game.STATES.VICTORY) {
          e.preventDefault();
          game.onFlap();
        }
      } else if (e.code === 'KeyP') {
        if (game.state === game.STATES.PLAYING || game.state === game.STATES.BOSS) {
          game.pause();
          ui.showPause();
        } else if (game.state === game.STATES.PAUSED) {
          game.resume();
          ui.hidePause();
        }
      }
    });

    // Klick/Tap auf Canvas
    function canvasInput(e) {
      const s = game.state;
      if (s === game.STATES.PLAYING || s === game.STATES.BOSS ||
          s === game.STATES.CUTSCENE || s === game.STATES.VICTORY) {
        e.preventDefault();
        game.onFlap();
      }
    }

    canvas.addEventListener('mousedown', canvasInput);
    canvas.addEventListener('touchstart', canvasInput, { passive: false });

    game.start();
  });
})();
