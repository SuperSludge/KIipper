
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
const restartButton = document.getElementById("restart");

// 15 vordefinierte Levels
const LEVELS = [
  { rows: 2, columns: 3, colors: 3, minInterval: 6000, maxInterval: 10000 },
  { rows: 2, columns: 4, colors: 3, minInterval: 5500, maxInterval: 9500 },
  { rows: 3, columns: 3, colors: 3, minInterval: 5000, maxInterval: 9000 },
  { rows: 3, columns: 4, colors: 4, minInterval: 4500, maxInterval: 8500 },
  { rows: 4, columns: 4, colors: 5, minInterval: 4000, maxInterval: 8000 },
  { rows: 4, columns: 5, colors: 6, minInterval: 3500, maxInterval: 7500 },
  { rows: 5, columns: 5, colors: 6, minInterval: 3200, maxInterval: 7000 },
  { rows: 5, columns: 6, colors: 6, minInterval: 3000, maxInterval: 6500 },
  { rows: 5, columns: 7, colors: 6, minInterval: 2700, maxInterval: 6000 },
  { rows: 6, columns: 6, colors: 6, minInterval: 2500, maxInterval: 5500 },
  { rows: 6, columns: 7, colors: 6, minInterval: 2200, maxInterval: 5000 },
  { rows: 7, columns: 7, colors: 6, minInterval: 2000, maxInterval: 4500 },
  { rows: 7, columns: 7, colors: 6, minInterval: 1700, maxInterval: 3800 },
  { rows: 7, columns: 7, colors: 6, minInterval: 1300, maxInterval: 3000 },
  { rows: 7, columns: 7, colors: 6, minInterval: 1000, maxInterval: 2000 }
];

let level = 1;
let moves = 0;
let tiles = [];
let solved = false;
let gameCompleted = false;

let autoChangeTimeout = null;
let nextLevelTimeout = null;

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

function makeBoard() {
  // Alten automatischen Timer sicher beenden.
  window.clearTimeout(autoChangeTimeout);
  autoChangeTimeout = null;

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

  // Genau eine automatische Timer-Kette starten.
  scheduleAutoChange();
}

function advanceTile(tile) {
  if (solved || gameCompleted || !tile) return;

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

  tiles.forEach(tile => {
    tile.element.classList.add("solved");
  });

  // Letztes Level geschafft.
  if (level === LEVELS.length) {
    gameCompleted = true;

    levelTitle.textContent = "Geschafft!";
    message.textContent =
      "Glückwunsch! Du hast alle 15 Level geschafft!";

    return;
  }

  message.textContent =
    "Geschafft! Weiter zum nächsten Level …";

  nextLevelTimeout = window.setTimeout(() => {
    nextLevelTimeout = null;

    level++;

    levelEl.textContent = String(level);
    levelTitle.textContent = `Level ${level}`;

    makeBoard();
  }, 1100);
}

function scheduleAutoChange() {
  window.clearTimeout(autoChangeTimeout);

  if (solved || gameCompleted || tiles.length === 0) {
    return;
  }

  autoChangeTimeout = window.setTimeout(() => {
    autoChangeTimeout = null;

    if (solved || gameCompleted || tiles.length === 0) {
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

  }, randomInterval());
}

function restart() {
  window.clearTimeout(autoChangeTimeout);
  window.clearTimeout(nextLevelTimeout);

  autoChangeTimeout = null;
  nextLevelTimeout = null;

  level = 1;
  moves = 0;
  solved = false;
  gameCompleted = false;

  levelEl.textContent = "1";
  movesEl.textContent = "0";
  levelTitle.textContent = "Level 1";

  makeBoard();
}

restartButton.addEventListener("click", restart);

restart();
