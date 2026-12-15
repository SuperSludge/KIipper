
"use strict";

const COLORS = [
  { name: "Pink", color: "#f26cff", shadow: "rgba(242,108,255,.28)" },
  { name: "Türkis", color: "#62ddff", shadow: "rgba(98,221,255,.28)" },
  { name: "Gelb", color: "#ffe75b", shadow: "rgba(255,231,91,.25)" },
  { name: "Grün", color: "#67efa9", shadow: "rgba(103,239,169,.25)" },
  { name: "Blau", color: "#7085ff", shadow: "rgba(112,133,255,.28)" },
  { name: "Lila", color: "#aa72ff", shadow: "rgba(170,114,255,.28)" },
  { name: "Orange", color: "#ff963f", shadow: "rgba(255,150,63,.28)" },
  { name: "Rot", color: "#ff5364", shadow: "rgba(255,83,100,.28)" },
  { name: "Mint", color: "#48e0b0", shadow: "rgba(72,224,176,.28)" },
  { name: "Violett", color: "#d15bff", shadow: "rgba(209,91,255,.28)" },
  { name: "Limette", color: "#b5ed43", shadow: "rgba(181,237,67,.28)" },
  { name: "Koralle", color: "#ff756f", shadow: "rgba(255,117,111,.28)" },
  { name: "Himmelblau", color: "#45b7ff", shadow: "rgba(69,183,255,.28)" },
  { name: "Magenta", color: "#ed4fa8", shadow: "rgba(237,79,168,.28)" },
  { name: "Petrol", color: "#20b9a6", shadow: "rgba(32,185,166,.28)" },
  { name: "Bernstein", color: "#e7a928", shadow: "rgba(231,169,40,.28)" },
  { name: "Indigo", color: "#5558d9", shadow: "rgba(85,88,217,.28)" },
  { name: "Pfirsich", color: "#ffad91", shadow: "rgba(255,173,145,.28)" },
  { name: "Chartreuse", color: "#d3e83f", shadow: "rgba(211,232,63,.28)" },
  { name: "Lavendel", color: "#bd9bff", shadow: "rgba(189,155,255,.28)" }
];

const board = document.getElementById("board");
const levelEl = document.getElementById("level");
const movesEl = document.getElementById("moves");
const levelTitle = document.getElementById("level-title");
const message = document.getElementById("message");
const pauseButton = document.getElementById("pause");
const restartButton = document.getElementById("restart");
const levelTimeEl = document.getElementById("level-time");
const totalTimeEl = document.getElementById("total-time");
const results = document.getElementById("results");
const resultsBody = document.getElementById("results-body");
const finalTotalTimeEl = document.getElementById("final-total-time");

import { LEVELS } from "./levels.js";


let level = 1;
let moves = 0;
let levelMoves = 0;
let tiles = [];
let levelColors = [];
let solved = false;
let gameCompleted = false;
let paused = false;
let levelTimeMs = 0;
let totalTimeMs = 0;
let clockStartedAt = 0;
let clockInterval = null;
let levelResults = [];

let autoChangeTimeout = null;
let nextLevelTimeout = null;
let autoChangeRemaining = 0;
let autoChangeDeadline = 0;
let nextLevelRemaining = 0;
let nextLevelDeadline = 0;

function levelSettings() {
  return LEVELS[level - 1];
}

function randomInterval() {
  const { minInterval, maxInterval } = levelSettings();

  return Math.floor(
    Math.random() * (maxInterval - minInterval + 1)
  ) + minInterval;
}

function tileColorIndex() {
  return Math.floor(
    Math.random() * levelColors.length
  );
}

function chooseLevelColors(count) {
  const shuffledColors = [...COLORS];

  for (let index = shuffledColors.length - 1; index > 0; index--) {
    const swapIndex = Math.floor(Math.random() * (index + 1));
    [shuffledColors[index], shuffledColors[swapIndex]] =
      [shuffledColors[swapIndex], shuffledColors[index]];
  }

  return shuffledColors.slice(0, count);
}

function updateTile(tile) {
  const color = levelColors[tile.colorIndex];

  tile.element.style.setProperty("--tile-color", color.color);
  tile.element.style.setProperty("--tile-shadow", color.shadow);

  tile.element.setAttribute(
    "aria-label",
    `Feld ${tile.index + 1}: ${color.name}`
  );
}

function updateBoardState() {
  const disabled = paused || solved || gameCompleted;

  board.classList.toggle("is-paused", paused);
  board.setAttribute("aria-disabled", String(disabled));
  tiles.forEach(tile => {
    tile.element.disabled = disabled;
  });
}

function updatePauseButton() {
  pauseButton.textContent = paused ? "WEITER" : "PAUSE";
  pauseButton.setAttribute("aria-pressed", String(paused));
  pauseButton.setAttribute(
    "aria-label",
    paused ? "Spiel fortsetzen" : "Spiel pausieren"
  );
  pauseButton.disabled = gameCompleted;
}

function formatTime(milliseconds) {
  const totalSeconds = Math.floor(milliseconds / 1000);
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  if (hours > 0) {
    return `${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
  }

  return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}

function renderClocks() {
  const currentRunMs = clockStartedAt ? Date.now() - clockStartedAt : 0;
  levelTimeEl.textContent = formatTime(levelTimeMs + currentRunMs);
  totalTimeEl.textContent = formatTime(totalTimeMs + currentRunMs);
}

function startClock() {
  if (clockStartedAt || paused || solved || gameCompleted) return;

  clockStartedAt = Date.now();
  renderClocks();
  clockInterval = window.setInterval(renderClocks, 250);
}

function stopClock() {
  if (!clockStartedAt) return;

  const elapsed = Date.now() - clockStartedAt;
  levelTimeMs += elapsed;
  totalTimeMs += elapsed;
  clockStartedAt = 0;
  window.clearInterval(clockInterval);
  clockInterval = null;
  renderClocks();
}

function renderResults() {
  resultsBody.replaceChildren();

  levelResults.forEach(result => {
    const row = document.createElement("tr");
    const levelCell = document.createElement("td");
    const timeCell = document.createElement("td");
    const movesCell = document.createElement("td");

    levelCell.textContent = String(result.level);
    timeCell.textContent = formatTime(result.timeMs);
    movesCell.textContent = String(result.moves);

    row.append(levelCell, timeCell, movesCell);
    resultsBody.append(row);
  });

  finalTotalTimeEl.textContent = formatTime(totalTimeMs);
  results.hidden = false;
}

function makeBoard() {
  // Alten automatischen Timer sicher beenden.
  window.clearTimeout(autoChangeTimeout);
  autoChangeTimeout = null;
  autoChangeRemaining = 0;

  const settings = levelSettings();
  const count = settings.rows * settings.columns;
  levelColors = chooseLevelColors(settings.colors);

  board.replaceChildren();
  board.style.setProperty("--columns", settings.columns);

  board.setAttribute(
    "aria-label",
    `Level ${level}, ${settings.rows} mal ${settings.columns} Felder`
  );

  tiles = [];
  solved = false;
  gameCompleted = false;
  levelMoves = 0;
  levelTimeMs = 0;

  message.textContent = "";
  results.hidden = true;
  renderClocks();

  for (let index = 0; index < count; index++) {
    const element = document.createElement("button");

    element.className = "tile";
    element.type = "button";

    const tile = {
      index,
      element,
      colorIndex: tileColorIndex()
    };

    element.addEventListener("click", () => advanceTile(tile));

    tiles.push(tile);

    updateTile(tile);
    board.append(element);
  }

  // Verhindert ein bereits gelöstes Startfeld.
  if (tiles.every(
    tile => tile.colorIndex === tiles[0].colorIndex
  )) {
    tiles[0].colorIndex =
      (tiles[0].colorIndex + 1) % settings.colors;

    updateTile(tiles[0]);
  }

  updateBoardState();
  startClock();

  // Genau eine automatische Timer-Kette starten.
  scheduleAutoChange();
}

function advanceTile(tile) {
  if (paused || solved || gameCompleted || !tile) return;

  tile.colorIndex =
    (tile.colorIndex + 1) % levelSettings().colors;

  updateTile(tile);

  moves++;
  levelMoves++;
  movesEl.textContent = String(moves);

  checkSolved();
}

function checkSolved() {
  if (
    !tiles.length ||
    !tiles.every(
      tile => tile.colorIndex === tiles[0].colorIndex
    )
  ) {
    return;
  }

  solved = true;
  stopClock();
  levelResults.push({
    level,
    timeMs: levelTimeMs,
    moves: levelMoves
  });

  window.clearTimeout(autoChangeTimeout);
  autoChangeTimeout = null;
  autoChangeRemaining = 0;

  tiles.forEach(tile => {
    tile.element.classList.add("solved");
  });
  updateBoardState();

  // Letztes Level geschafft.
  if (level === LEVELS.length) {
    gameCompleted = true;

    levelTitle.textContent = "Geschafft!";
    message.textContent =
      `Glückwunsch! Du hast alle ${LEVELS.length} Level geschafft!`;
    updateBoardState();
    updatePauseButton();
    renderResults();

    return;
  }

  message.textContent =
    "Geschafft! Weiter zum nächsten Level …";

  scheduleNextLevel();
}

function scheduleNextLevel(delay = 1100) {
  window.clearTimeout(nextLevelTimeout);
  nextLevelRemaining = delay;
  nextLevelDeadline = Date.now() + delay;

  nextLevelTimeout = window.setTimeout(() => {
    nextLevelTimeout = null;
    nextLevelRemaining = 0;

    level++;

    levelEl.textContent = String(level);
    levelTitle.textContent = `Level ${level}`;

    makeBoard();
  }, delay);
}

function scheduleAutoChange(delay = randomInterval()) {
  window.clearTimeout(autoChangeTimeout);

  if (paused || solved || gameCompleted || tiles.length === 0) {
    return;
  }

  autoChangeRemaining = delay;
  autoChangeDeadline = Date.now() + delay;

  autoChangeTimeout = window.setTimeout(() => {
    autoChangeTimeout = null;
    autoChangeRemaining = 0;

    if (paused || solved || gameCompleted || tiles.length === 0) {
      return;
    }

    // Bei jedem Ereignis genau eine zufällige Kachel auswählen.
    const randomIndex = Math.floor(
      Math.random() * tiles.length
    );

    const tile = tiles[randomIndex];

    tile.colorIndex =
      (tile.colorIndex + 1) % levelSettings().colors;

    updateTile(tile);

    checkSolved();

    // Erst danach den nächsten Wechsel planen.
    if (!solved && !gameCompleted) {
      scheduleAutoChange();
    }

  }, delay);
}

function pauseGame() {
  if (paused || gameCompleted) return;

  stopClock();
  paused = true;

  if (autoChangeTimeout !== null) {
    window.clearTimeout(autoChangeTimeout);
    autoChangeTimeout = null;
    autoChangeRemaining = Math.max(
      1,
      autoChangeDeadline - Date.now()
    );
  }

  if (nextLevelTimeout !== null) {
    window.clearTimeout(nextLevelTimeout);
    nextLevelTimeout = null;
    nextLevelRemaining = Math.max(
      1,
      nextLevelDeadline - Date.now()
    );
  }

  updateBoardState();
  updatePauseButton();
}

function resumeGame() {
  if (!paused) return;

  paused = false;
  updateBoardState();
  updatePauseButton();

  if (nextLevelRemaining > 0) {
    scheduleNextLevel(nextLevelRemaining);
  } else if (!solved && !gameCompleted) {
    startClock();
    scheduleAutoChange(autoChangeRemaining || randomInterval());
  }
}

function togglePause() {
  if (paused) {
    resumeGame();
  } else {
    pauseGame();
  }
}

function restart() {
  stopClock();
  window.clearTimeout(autoChangeTimeout);
  window.clearTimeout(nextLevelTimeout);

  autoChangeTimeout = null;
  nextLevelTimeout = null;
  autoChangeRemaining = 0;
  nextLevelRemaining = 0;

  level = 1;
  moves = 0;
  solved = false;
  gameCompleted = false;
  paused = false;
  levelMoves = 0;
  levelTimeMs = 0;
  totalTimeMs = 0;
  levelResults = [];
  resultsBody.replaceChildren();
  results.hidden = true;
  renderClocks();

  levelEl.textContent = "1";
  movesEl.textContent = "0";
  levelTitle.textContent = "Level 1";

  updatePauseButton();
  makeBoard();
}

pauseButton.addEventListener("click", togglePause);
restartButton.addEventListener("click", restart);

restart();
