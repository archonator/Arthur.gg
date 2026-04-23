/**
 * story.js
 * --------
 * Zentrale Story-Daten: Charaktere, Levels, Cutscene-Skripte.
 *
 * Titel: "Flappy Bird - Abgrund der Tiefsee"
 *
 * Jedes Level hat:
 *   - theme: Farbschema/Partikel (in Background implementiert)
 *   - scoreToBeat: Anzahl Punkte, um das Level abzuschließen
 *   - hindernisse: Welche Art von Korallen/Hindernisse gespawnt werden
 *   - intro/outro: Cutscene-Dialoge vor und nach dem Level
 *   - boss: optionaler Boss, der am Ende kommt
 */
(function (global) {
  'use strict';

  const CHARACTERS = {
    arthur: {
      name: 'Arthur',
      color: '#6cc9ff',
      accent: '#1a77b8',
      description: 'Mutiger Leuchtfisch',
    },
    sara: {
      name: 'Sara',
      color: '#ff9ec7',
      accent: '#b8357a',
      description: 'Arthurs beste Freundin',
    },
    juri: {
      name: 'Juri',
      color: '#2a1d1d',
      accent: '#e53935',
      description: 'Killerfischhund',
    },
    kay: {
      name: 'Kay',
      color: '#4a148c',
      accent: '#8e24aa',
      description: 'Tintenfisch-Dieb',
    },
    alina: {
      name: 'Alina',
      color: '#26c6da',
      accent: '#00796b',
      description: 'Fliegende Riesenkrake',
    },
    leon: {
      name: 'Leon',
      color: '#ff9f43',
      accent: '#c77a0a',
      description: 'Fliegende Riesenkrake',
    },
    jellyfish: {
      name: 'Qualle',
      color: '#d1c4e9',
      accent: '#7e57c2',
      description: 'Botin',
    },
    narrator: {
      name: '',
      color: '#ffffff',
      accent: '#888888',
      description: '',
    },
  };

  const LEVELS = [
    {
      id: 1,
      name: 'Das verschwundene Leuchten',
      theme: 'reef',
      scoreToBeat: 8,
      pipeConfig: { gapSize: 165, speed: -2.2, spawnInterval: 145, hazardAmp: 10, hazardSpeed: 0.02 },
      collectibles: ['pearl', 'shield'],
      boss: null,
      intro: [
        { char: 'narrator', text: 'Flache Korallenriffe, Sonnenuntergang. Alles leuchtet warm.' },
        { char: 'arthur',   text: 'Sara? Sara, wo leuchtest du denn?' },
        { char: 'jellyfish', text: 'Arthur! Eine schreckliche Nachricht!' },
        { char: 'jellyfish', text: 'Juri hat Sara in die Unterwelt verschleppt!' },
        { char: 'arthur',   text: 'Dann schwimme ich ihr hinterher - koste es, was es wolle!' },
      ],
      outro: [
        { char: 'narrator', text: 'Ein dunkler Riss tut sich im Riff auf...' },
        { char: 'arthur',   text: 'Der Eingang zur Unterwelt. Halte durch, Sara!' },
      ],
    },
    {
      id: 2,
      name: 'Die Fisch-Unterwelt',
      theme: 'underworld',
      scoreToBeat: 10,
      pipeConfig: { gapSize: 150, speed: -2.5, spawnInterval: 135, hazardAmp: 0 },
      enemyConfig: {
        spawnInterval: 280, speed: -3.0, hp: 1, wobble: 6,
        types: ['piranha'],
      },
      collectibles: ['pearl', 'treasure', 'shield'],
      boss: null,
      intro: [
        { char: 'narrator', text: 'Neon-Algen beleuchten Fischskelette und Wracks.' },
        { char: 'arthur',   text: 'So viele Gassen... und Juris Schatten überall.' },
        { char: 'narrator', text: 'Arthur findet eine leuchtende Feder am Boden.' },
        { char: 'arthur',   text: 'Saras Feder! Sie lebt noch!' },
      ],
      outro: [
        { char: 'narrator', text: 'Tief im Viertel sieht Arthur eine Gefängnisblase.' },
        { char: 'juri',     text: 'Keinen Schritt weiter, kleiner Leuchter.' },
        { char: 'arthur',   text: 'Lass. Sie. Gehen!' },
      ],
    },
    {
      id: 3,
      name: 'Kays Angriff!',
      theme: 'ruins',
      scoreToBeat: 12,
      pipeConfig: { gapSize: 145, speed: -2.7, spawnInterval: 130, hazardAmp: 20, hazardSpeed: 0.03 },
      enemyConfig: {
        spawnInterval: 230, speed: -3.4, hp: 1, wobble: 10,
        // Piranhas haeufiger, Hai gelegentlich als grosse Bedrohung
        types: ['piranha', 'piranha', 'piranha', 'shark'],
      },
      collectibles: ['pearl', 'treasure', 'lightflash'],
      boss: { type: 'kay', hp: 3 },
      intro: [
        { char: 'narrator', text: 'Offener Ozean, Tintenfisch-Ruinen, stürmische Strömungen.' },
        { char: 'kay',      text: 'Juri! Her mit dem Amulett!' },
        { char: 'arthur',   text: 'Ein dritter Gegner? Das wird ja immer besser...' },
        { char: 'narrator', text: 'Kay schießt Tintenwolken - Arthur muss ihm ausweichen UND den Weg finden!' },
      ],
      outro: [
        { char: 'kay',      text: 'Das war... nicht geplant...' },
        { char: 'juri',     text: 'Dummer Tintenfisch. Ich nehme die Kleine und verschwinde!' },
        { char: 'arthur',   text: 'Nicht mit mir!' },
      ],
    },
    {
      id: 4,
      name: 'Der Abgrund - Juris Reich',
      theme: 'abyss',
      scoreToBeat: 14,
      pipeConfig: { gapSize: 135, speed: -3.0, spawnInterval: 125, hazardAmp: 35, hazardSpeed: 0.04 },
      enemyConfig: {
        spawnInterval: 200, speed: -3.8, hp: 2, wobble: 14,
        // Aale schiessen zurueck
        types: ['piranha', 'piranha', 'eel', 'eel', 'shark'],
      },
      collectibles: ['pearl', 'magicshell', 'oxygen'],
      boss: null,
      intro: [
        { char: 'narrator', text: 'Schwarze Tiefe. Nur glühende Anglerfische erleuchten den Weg.' },
        { char: 'arthur',   text: 'Ich kann... kaum sehen.' },
        { char: 'sara',     text: '(aus der Ferne) Arthur! Fang!' },
        { char: 'narrator', text: 'Eine glühende Perle segelt durch die Dunkelheit.' },
        { char: 'arthur',   text: 'Ich komme, Sara!' },
      ],
      outro: [
        { char: 'narrator', text: 'Juri springt mit Sara in einen Unterwasser-Vulkan.' },
        { char: 'arthur',   text: 'Er ist verrückt! In die Lava?!' },
      ],
    },
    {
      id: 5,
      name: 'Der letzte Kampf',
      theme: 'volcano',
      scoreToBeat: 14,
      pipeConfig: { gapSize: 130, speed: -3.2, spawnInterval: 120, hazardAmp: 45, hazardSpeed: 0.05 },
      enemyConfig: {
        spawnInterval: 170, speed: -4.2, hp: 2, wobble: 18,
        // Final-Level: alles durcheinander plus Quallen-Schwarm
        types: ['piranha', 'eel', 'shark', 'jellyfish_swarm'],
      },
      collectibles: ['pearl', 'magicshell', 'oxygen', 'lightflash'],
      boss: { type: 'juri', hp: 3 },
      intro: [
        { char: 'narrator', text: 'Vulkan-Krater. Brodelnde Lava, explodierende Blasen.' },
        { char: 'juri',     text: 'Jetzt gehörst du MIR, Leuchter!' },
        { char: 'sara',     text: 'Arthur! Ich glaube an dich!' },
        { char: 'arthur',   text: 'Das endet hier - und jetzt!' },
      ],
      outro: [
        { char: 'narrator', text: 'Juri stürzt in die Lava. Der Vulkan bebt!' },
        { char: 'sara',     text: 'Arthur! Der Vulkan bricht zusammen!' },
        { char: 'arthur',   text: 'Halt dich fest!' },
        { char: 'narrator', text: '...plötzlich: zwei riesige Schatten von oben!' },
        { char: 'alina',    text: 'Keine Sorge! Alina und Leon zur Rettung!' },
        { char: 'leon',     text: 'Festhalten - wir fliegen an die Oberfläche!' },
      ],
    },
  ];

  // Epilog - Happy End nach Level 5
  const EPILOGUE = [
    { char: 'narrator', text: 'Die Gruppe durchbricht die Wasseroberfläche.' },
    { char: 'narrator', text: 'Sonnenlicht. Delfine. Palmen.' },
    { char: 'sara',     text: 'Du hast mich gerettet, Arthur.' },
    { char: 'arthur',   text: 'Wir haben UNS gerettet. Alle zusammen.' },
    { char: 'alina',    text: 'Wie wär\'s mit Urlaub? Ich kenne einen Traumstrand.' },
    { char: 'leon',     text: 'Cocktails gehen auf uns!' },
    { char: 'narrator', text: 'ENDE' },
  ];

  function getLevel(index) {
    return LEVELS[index];
  }

  function getCharacter(id) {
    return CHARACTERS[id] || CHARACTERS.narrator;
  }

  global.Story = {
    CHARACTERS,
    LEVELS,
    EPILOGUE,
    getLevel,
    getCharacter,
    totalLevels: LEVELS.length,
  };
})(window);
