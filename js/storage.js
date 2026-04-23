/**
 * storage.js
 * -----------
 * Persistente Speicherung von Highscores pro Schwierigkeit via localStorage.
 * Fällt auf In-Memory-Storage zurück, falls localStorage nicht verfügbar ist
 * (z.B. Privater Modus, file:// in manchen Browsern).
 */
(function (global) {
  'use strict';

  const STORAGE_KEY = 'flappy-clone-highscores-v1';
  const MAX_SCORES = 5;

  // Fallback-Speicher, falls localStorage gesperrt ist
  let memoryStore = null;

  function canUseLocalStorage() {
    try {
      const testKey = '__flappy_test__';
      localStorage.setItem(testKey, '1');
      localStorage.removeItem(testKey);
      return true;
    } catch (e) {
      return false;
    }
  }

  const useLS = canUseLocalStorage();

  function loadAll() {
    if (!useLS) {
      return memoryStore || createEmpty();
    }
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return createEmpty();
      const parsed = JSON.parse(raw);
      // Stelle sicher, dass alle Keys existieren
      return Object.assign(createEmpty(), parsed);
    } catch (e) {
      console.warn('Highscore konnte nicht geladen werden:', e);
      return createEmpty();
    }
  }

  function saveAll(data) {
    if (!useLS) {
      memoryStore = data;
      return;
    }
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch (e) {
      console.warn('Highscore konnte nicht gespeichert werden:', e);
      memoryStore = data;
    }
  }

  function createEmpty() {
    return { easy: [], normal: [], hard: [] };
  }

  /**
   * Gibt die Top-5 Scores für eine Schwierigkeit zurück.
   */
  function getHighscores(difficulty) {
    const all = loadAll();
    return (all[difficulty] || []).slice(0, MAX_SCORES);
  }

  /**
   * Gibt den höchsten Score für eine Schwierigkeit zurück (oder 0).
   */
  function getBestScore(difficulty) {
    const scores = getHighscores(difficulty);
    return scores.length > 0 ? scores[0].score : 0;
  }

  /**
   * Fügt einen Score hinzu und schneidet auf Top-5 ab.
   * Gibt { isNewRecord, rank } zurück. rank ist 1-basiert, -1 wenn nicht in Top-5.
   */
  function addScore(difficulty, score) {
    if (typeof score !== 'number' || score < 0) {
      return { isNewRecord: false, rank: -1 };
    }

    const all = loadAll();
    const list = all[difficulty] || [];

    const previousBest = list.length > 0 ? list[0].score : 0;
    const isNewRecord = score > previousBest;

    list.push({ score, date: new Date().toISOString() });
    list.sort((a, b) => b.score - a.score);
    all[difficulty] = list.slice(0, MAX_SCORES);

    saveAll(all);

    // Finde Rang des gerade hinzugefügten Scores
    const rank = all[difficulty].findIndex(
      (s) => s.score === score
    ) + 1;

    return { isNewRecord, rank: rank > 0 ? rank : -1 };
  }

  /**
   * Setzt alle Highscores zurück (für Tests/Reset-Button).
   */
  function clearAll() {
    if (useLS) {
      try { localStorage.removeItem(STORAGE_KEY); } catch (e) {}
    }
    memoryStore = null;
  }

  global.Storage = {
    getHighscores,
    getBestScore,
    addScore,
    clearAll,
    MAX_SCORES,
  };
})(window);
