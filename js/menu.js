/**
 * menu.js
 * -------
 * Verwaltet alle DOM-Overlays: Start, Pause, Game-Over, Highscores.
 * Unterstützt Story- und Endlos-Modus.
 */
(function (global) {
  'use strict';

  class UI {
    constructor() {
      this.el = {
        menuStart: document.getElementById('menu-start'),
        menuPause: document.getElementById('menu-pause'),
        menuGameOver: document.getElementById('menu-gameover'),
        menuHighscores: document.getElementById('menu-highscores'),
        menuCredits: document.getElementById('menu-credits'),

        btnStory: document.getElementById('btn-story'),
        btnEndless: document.getElementById('btn-endless'),
        btnHighscores: document.getElementById('btn-highscores'),
        btnCredits: document.getElementById('btn-credits'),
        btnCreditsBack: document.getElementById('btn-credits-back'),
        btnResume: document.getElementById('btn-resume'),
        btnQuit: document.getElementById('btn-quit'),
        btnRestart: document.getElementById('btn-restart'),
        btnMenu: document.getElementById('btn-menu'),
        btnHsBack: document.getElementById('btn-hs-back'),
        btnPause: document.getElementById('btn-pause'),

        diffButtons: document.querySelectorAll('.diff-btn'),
        hsTabs: document.querySelectorAll('.hs-tab'),

        finalScore: document.getElementById('final-score'),
        bestScore: document.getElementById('best-score'),
        newRecord: document.getElementById('new-record'),
        gameOverTitle: document.querySelector('#menu-gameover h2'),
        scoreDisplay: document.getElementById('score-display'),
        hud: document.getElementById('hud'),
        highscoreList: document.getElementById('highscore-list'),
      };

      this.selectedDifficulty = 'easy';
      this.currentHsDifficulty = 'easy';
      this.callbacks = {};
      this.lastMode = 'endless';
    }

    on(event, handler) { this.callbacks[event] = handler; }
    _emit(event, data) { if (this.callbacks[event]) this.callbacks[event](data); }

    init() {
      this.el.diffButtons.forEach((btn) => {
        btn.addEventListener('click', () => {
          this.el.diffButtons.forEach((b) => b.classList.remove('active'));
          btn.classList.add('active');
          this.selectedDifficulty = btn.dataset.difficulty;
          this._emit('difficultyChanged', this.selectedDifficulty);
        });
      });

      if (this.el.btnStory) {
        this.el.btnStory.addEventListener('click', () => {
          this.lastMode = 'story';
          this._emit('startStory');
        });
      }

      if (this.el.btnEndless) {
        this.el.btnEndless.addEventListener('click', () => {
          this.lastMode = 'endless';
          this._emit('startEndless', this.selectedDifficulty);
        });
      }

      this.el.btnHighscores.addEventListener('click', () => {
        this.currentHsDifficulty = this.selectedDifficulty;
        this._updateHsTabActive();
        this._renderHighscores();
        this.showHighscores();
      });

      this.el.hsTabs.forEach((tab) => {
        tab.addEventListener('click', () => {
          this.currentHsDifficulty = tab.dataset.difficulty;
          this._updateHsTabActive();
          this._renderHighscores();
        });
      });

      this.el.btnHsBack.addEventListener('click', () => { this.showStart(); });

      if (this.el.btnCredits) {
        this.el.btnCredits.addEventListener('click', () => { this.showCredits(); });
      }
      if (this.el.btnCreditsBack) {
        this.el.btnCreditsBack.addEventListener('click', () => { this.showStart(); });
      }

      this.el.btnPause.addEventListener('click', () => { this._emit('pause'); });
      this.el.btnResume.addEventListener('click', () => { this._emit('resume'); });
      this.el.btnQuit.addEventListener('click', () => { this._emit('quit'); });
      this.el.btnRestart.addEventListener('click', () => { this._emit('retry'); });
      this.el.btnMenu.addEventListener('click', () => { this._emit('quit'); });
    }

    hideAll() {
      this.el.menuStart.classList.add('hidden');
      this.el.menuPause.classList.add('hidden');
      this.el.menuGameOver.classList.add('hidden');
      this.el.menuHighscores.classList.add('hidden');
      if (this.el.menuCredits) this.el.menuCredits.classList.add('hidden');
      this.el.hud.classList.add('hidden');
    }

    showCredits() {
      this.hideAll();
      if (this.el.menuCredits) this.el.menuCredits.classList.remove('hidden');
    }

    showStart() {
      this.hideAll();
      this.el.menuStart.classList.remove('hidden');
    }

    showHud() {
      this.hideAll();
      this.el.hud.classList.remove('hidden');
    }

    hideHud() {
      this.el.hud.classList.add('hidden');
    }

    showPause() { this.el.menuPause.classList.remove('hidden'); }
    hidePause() { this.el.menuPause.classList.add('hidden'); }

    showGameOver(data) {
      this.el.hud.classList.add('hidden');

      if (data.victory) {
        // Sollte über Victory-State laufen, nicht hier
        return;
      }

      if (data.mode === 'story' && data.levelFailed) {
        this.el.gameOverTitle.textContent = 'Level gescheitert wegen SAAD';
        this.el.finalScore.textContent = data.score;
        this.el.bestScore.textContent = '-';
        this.el.newRecord.classList.add('hidden');
      } else {
        this.el.gameOverTitle.textContent = 'Game Over wegen SAAD';
        this.el.finalScore.textContent = data.score;
        this.el.bestScore.textContent = data.best;
        this.el.newRecord.classList.toggle('hidden', !data.isNewRecord);
      }
      this.el.menuGameOver.classList.remove('hidden');
    }

    showHighscores() {
      this.hideAll();
      this.el.menuHighscores.classList.remove('hidden');
    }

    updateScore(score) { this.el.scoreDisplay.textContent = score; }

    _updateHsTabActive() {
      this.el.hsTabs.forEach((t) => {
        t.classList.toggle('active', t.dataset.difficulty === this.currentHsDifficulty);
      });
    }

    _renderHighscores() {
      const scores = Storage.getHighscores(this.currentHsDifficulty);
      const list = this.el.highscoreList;
      list.innerHTML = '';

      if (scores.length === 0) {
        const li = document.createElement('li');
        li.className = 'empty';
        li.textContent = 'Noch keine Scores.';
        list.appendChild(li);
        return;
      }

      scores.forEach((entry, i) => {
        const li = document.createElement('li');
        const date = new Date(entry.date);
        const dateStr = isNaN(date) ? '' : date.toLocaleDateString('de-DE', {
          day: '2-digit', month: '2-digit', year: '2-digit'
        });
        li.innerHTML = `
          <span class="rank">#${i + 1}</span>
          <span>${entry.score}</span>
          <span style="opacity:0.6;font-size:0.85em;">${dateStr}</span>
        `;
        list.appendChild(li);
      });
    }
  }

  global.UI = UI;
})(window);
