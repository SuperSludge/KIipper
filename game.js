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

const LEVELS = [
  { rows: 2, columns: 3, colors: 3, interval: 7000 },
  { rows: 2, columns: 4, colors: 3, interval: 6500 },
  { rows: 3, columns: 3, colors: 3, interval: 6000 },
  { rows: 3, columns: 4, colors: 4, interval: 5500 },
  { rows: 4, columns: 4, colors: 5, interval: 5000 },
  { rows: 4, columns: 5, colors: 6, interval: 4600 }
];

let level = 1;
let moves = 0;
let tiles = [];
let lastFrame = 0;
let solved = false;
let nextLevelTimeout = 0;
let autoTimer = 0;
let nextAutoTile = 0;

function levelSettings() {
  const settings = LEVELS[Math.min(level - 1, LEVELS.length - 1)];
  return {
    ...settings,
    interval: Math.max(4000, settings.interval - Math.max(0, level - LEVELS.length) * 250)
  };
}

function tileColorIndex() {
  const { colors } = levelSettings();
  return Math.floor(Math.random() * colors);
}

function updateTile(tile) {
  const color = COLORS[tile.colorIndex];
  tile.element.style.setProperty("--tile-color", color.color);
  tile.element.style.setProperty("--tile-shadow", color.shadow);
  tile.element.setAttribute("aria-label", `Feld ${tile.index + 1}: ${color.name}`);
}

function makeBoard() {
  const settings = levelSettings();
  const count = settings.rows * settings.columns;
  board.replaceChildren();
  board.style.setProperty("--columns", settings.columns);
  board.setAttribute("aria-label", `Level ${level}, ${settings.rows} mal ${settings.columns} Felder`);
  tiles = [];
  solved = false;
  message.textContent = "";

  for (let index = 0; index < count; index++) {
    const element = document.createElement("button");
    element.className = "tile";
    element.type = "button";
    element.addEventListener("click", () => advanceTile(tiles[index]));
    const tile = {
      index,
      element,
      colorIndex: tileColorIndex(),
    };
    tiles.push(tile);
    updateTile(tile);
    board.append(element);
  }

  if (tiles.every(tile => tile.colorIndex === tiles[0].colorIndex)) {
    tiles[0].colorIndex = (tiles[0].colorIndex + 1) % settings.colors;
    updateTile(tiles[0]);
  }
  autoTimer = settings.interval;
  nextAutoTile = Math.floor(Math.random() * tiles.length);
}

function advanceTile(tile) {
  if (solved) return;
  tile.colorIndex = (tile.colorIndex + 1) % levelSettings().colors;
  updateTile(tile);
  moves++;
  movesEl.textContent = String(moves);
  checkSolved();
}

function checkSolved() {
  if (!tiles.length || !tiles.every(tile => tile.colorIndex === tiles[0].colorIndex)) return;
  solved = true;
  tiles.forEach(tile => tile.element.classList.add("solved"));
  message.textContent = "Geschafft! Weiter zum nächsten Level …";
  nextLevelTimeout = window.setTimeout(() => {
    level++;
    levelEl.textContent = String(level);
    levelTitle.textContent = `Level ${level}`;
    makeBoard();
  }, 1100);
}

function tick(time) {
  const elapsed = lastFrame ? Math.min(time - lastFrame, 100) : 0;
  lastFrame = time;

  if (!solved) {
    autoTimer -= elapsed;
    if (autoTimer <= 0) {
      const tile = tiles[nextAutoTile];
      tile.colorIndex = (tile.colorIndex + 1) % levelSettings().colors;
      updateTile(tile);
      nextAutoTile = (nextAutoTile + 1) % tiles.length;
      autoTimer = levelSettings().interval;
    }
    checkSolved();
  }

  window.requestAnimationFrame(tick);
}

function restart() {
  window.clearTimeout(nextLevelTimeout);
  level = 1;
  moves = 0;
  levelEl.textContent = "1";
  movesEl.textContent = "0";
  levelTitle.textContent = "Level 1";
  makeBoard();
}

restartButton.addEventListener("click", restart);

restart();
window.requestAnimationFrame(tick);
