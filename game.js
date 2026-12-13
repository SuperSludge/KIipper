
"use strict";

const COLORS = [
  { name: "Pink", color: "#f26cff", shadow: "rgba(242,108,255,.28)" },
  { name: "Türkis", color: "#62ddff", shadow: "rgba(98,221,255,.28)" },
  { name: "Gelb", color: "#ffe75b", shadow: "rgba(255,231,91,.25)" },
  { name: "Grün", color: "#67efa9", shadow: "rgba(103,239,169,.25)" },
  { name: "Blau", color: "#7085ff", shadow: "rgba(112,133,255,.28)" },
  { name: "Lila", color: "#aa72ff", shadow: "rgba(170,114,255,.28)" }
];

const board = document.getElementById("board");
const levelEl = document.getElementById("level");
const movesEl = document.getElementById("moves");
const levelTitle = document.getElementById("level-title");
const message = document.getElementById("message");
const pauseButton = document.getElementById("pause");
const restartButton = document.getElementById("restart");

import { LEVELS } from "./levels.js";


let level = 1;
let moves = 0;
let tiles = [];
let solved = false;
let gameCompleted = false;
let paused = false;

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
    Math.random() * levelSettings().colors
  );
}

function updateTile(tile) {
  const color = COLORS[tile.colorIndex];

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

function makeBoard() {
  // Alten automatischen Timer sicher beenden.
  window.clearTimeout(autoChangeTimeout);
  autoChangeTimeout = null;
  autoChangeRemaining = 0;

  const settings = levelSettings();
  const count = settings.rows * settings.columns;

  board.replaceChildren();
  board.style.setProperty("--columns", settings.columns);

  board.setAttribute(
    "aria-label",
    `Level ${level}, ${settings.rows} mal ${settings.columns} Felder`
  );

  tiles = [];
  solved = false;
  gameCompleted = false;

  message.textContent = "";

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

  // Genau eine automatische Timer-Kette starten.
  scheduleAutoChange();
}

function advanceTile(tile) {
  if (paused || solved || gameCompleted || !tile) return;

  tile.colorIndex =
    (tile.colorIndex + 1) % levelSettings().colors;

  updateTile(tile);

  moves++;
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

  levelEl.textContent = "1";
  movesEl.textContent = "0";
  levelTitle.textContent = "Level 1";

  updatePauseButton();
  makeBoard();
}

pauseButton.addEventListener("click", togglePause);
restartButton.addEventListener("click", restart);

restart();
