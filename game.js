"use strict";

const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
const scoreEl = document.getElementById("score");
const ballsEl = document.getElementById("balls");
const overlay = document.getElementById("overlay");
const overlayTitle = document.getElementById("overlay-title");
const overlayText = document.getElementById("overlay-text");
const startButton = document.getElementById("start-button");

const W = 720;
const H = 1040;
const leftButton = document.getElementById("left-flipper");
const rightButton = document.getElementById("right-flipper");
const launchButton = document.getElementById("launch");

let score = 0;
let balls = 3;
let gameRunning = false;
let ballInPlay = false;
let lastTime = 0;
let combo = 0;

const ball = { x: 635, y: 920, vx: 0, vy: 0, r: 13, trail: [] };
const flippers = {
  left: { x: 245, y: 895, length: 178, angle: 0.43, rest: 0.43, active: -0.34 },
  right: { x: 475, y: 895, length: 178, angle: 2.71, rest: 2.71, active: 3.48 }
};

const bumpers = [
  { x: 360, y: 270, r: 58, value: 500 },
  { x: 230, y: 390, r: 48, value: 250 },
  { x: 490, y: 390, r: 48, value: 250 }
];

const targets = [
  { x: 145, y: 570, w: 28, h: 90, hit: false, value: 300 },
  { x: 547, y: 570, w: 28, h: 90, hit: false, value: 300 }
];

function resetBall() {
  ball.x = 635;
  ball.y = 920;
  ball.vx = 0;
  ball.vy = 0;
  ball.trail = [];
  ballInPlay = false;
}

function resetTargets() {
  targets.forEach(target => target.hit = false);
}

function startGame() {
  score = 0;
  balls = 3;
  combo = 0;
  resetBall();
  resetTargets();
  updateHud();
  gameRunning = true;
  overlay.classList.add("hidden");
}

function endGame() {
  gameRunning = false;
  overlayTitle.textContent = "GAME OVER";
  overlayText.textContent = `Endstand: ${score.toLocaleString("de-DE")} Punkte`;
  startButton.textContent = "NOCHMAL SPIELEN";
  overlay.classList.remove("hidden");
}

function updateHud() {
  scoreEl.textContent = String(score).padStart(6, "0");
  ballsEl.textContent = String(balls);
}

function launchBall() {
  if (!gameRunning || ballInPlay) return;
  ballInPlay = true;
  ball.vx = -85 - Math.random() * 30;
  ball.vy = -920 - Math.random() * 120;
}

function addScore(value) {
  combo = Math.min(combo + 1, 9);
  score += value * (1 + Math.floor(combo / 3));
  updateHud();
}

function setFlipper(side, pressed) {
  const button = side === "left" ? leftButton : rightButton;
  button.classList.toggle("active", pressed);
  flippers[side].angle = pressed ? flippers[side].active : flippers[side].rest;
}

function bindHold(button, side) {
  const press = event => {
    event.preventEvent?.();
    event.preventDefault();
    setFlipper(side, true);
  };
  const release = event => {
    event.preventDefault();
    setFlipper(side, false);
  };
  button.addEventListener("pointerdown", press);
  button.addEventListener("pointerup", release);
  button.addEventListener("pointerleave", release);
  button.addEventListener("pointercancel", release);
}

bindHold(leftButton, "left");
bindHold(rightButton, "right");
launchButton.addEventListener("pointerdown", launchBall);

window.addEventListener("keydown", event => {
  if (event.code === "ArrowLeft" || event.code === "KeyA") setFlipper("left", true);
  if (event.code === "ArrowRight" || event.code === "KeyD") setFlipper("right", true);
  if (event.code === "Space" || event.code === "ArrowUp") {
    event.preventDefault();
    launchBall();
  }
});

window.addEventListener("keyup", event => {
  if (event.code === "ArrowLeft" || event.code === "KeyA") setFlipper("left", false);
  if (event.code === "ArrowRight" || event.code === "KeyD") setFlipper("right", false);
});

startButton.addEventListener("click", startGame);

function collideCircle(cx, cy, radius) {
  const dx = ball.x - cx;
  const dy = ball.y - cy;
  const dist = Math.hypot(dx, dy);
  if (dist >= ball.r + radius) return false;
  const nx = dist ? dx / dist : 1;
  const ny = dist ? dy / dist : 0;
  const overlap = ball.r + radius - dist;
  ball.x += nx * overlap;
  ball.y += ny * overlap;
  const dot = ball.vx * nx + ball.vy * ny;
  if (dot < 0) {
    ball.vx -= 1.9 * dot * nx;
    ball.vy -= 1.9 * dot * ny;
  }
  return true;
}

function closestPointOnSegment(px, py, ax, ay, bx, by) {
  const dx = bx - ax;
  const dy = by - ay;
  const lengthSq = dx * dx + dy * dy;
  if (!lengthSq) return { x: ax, y: ay };
  const t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / lengthSq));
  return { x: ax + t * dx, y: ay + t * dy };
}

function collideFlipper(flipper, direction) {
  const ex = flipper.x + Math.cos(flipper.angle) * flipper.length;
  const ey = flipper.y + Math.sin(flipper.angle) * flipper.length;
  const point = closestPointOnSegment(ball.x, ball.y, flipper.x, flipper.y, ex, ey);
  let dx = ball.x - point.x;
  let dy = ball.y - point.y;
  let dist = Math.hypot(dx, dy);
  if (dist >= ball.r + 15) return;
  if (!dist) { dx = 1; dy = 0; dist = 1; }
  const nx = dx / dist;
  const ny = dy / dist;
  const overlap = ball.r + 15 - dist;
  ball.x += nx * overlap;
  ball.y += ny * overlap;
  const dot = ball.vx * nx + ball.vy * ny;
  if (dot < 300) {
    ball.vx -= 1.8 * dot * nx;
    ball.vy -= 1.8 * dot * ny;
    ball.vy -= 520;
    ball.vx += direction * 110;
  }
}

function update(dt) {
  if (!gameRunning) return;

  if (!ballInPlay) {
    ball.y = 920;
    ball.x = 635;
  }

  if (!ballInPlay) return;
  dt = Math.min(dt, 0.025);
  ball.vy += 620 * dt;
  ball.vx *= 0.999;
  ball.x += ball.vx * dt;
  ball.y += ball.vy * dt;

  ball.trail.unshift({ x: ball.x, y: ball.y });
  if (ball.trail.length > 8) ball.trail.pop();

  if (ball.x - ball.r < 58) {
    ball.x = 58 + ball.r;
    ball.vx = Math.abs(ball.vx) * 0.78;
  }
  if (ball.x + ball.r > 662) {
    ball.x = 662 - ball.r;
    ball.vx = -Math.abs(ball.vx) * 0.78;
  }
  if (ball.y - ball.r < 40) {
    ball.y = 40 + ball.r;
    ball.vy = Math.abs(ball.vy) * 0.75;
  }

  bumpers.forEach(bumper => {
    if (collideCircle(bumper.x, bumper.y, bumper.r)) {
      addScore(bumper.value);
      bumper.flash = 1;
    }
  });

  targets.forEach(target => {
    if (!target.hit &&
        ball.x + ball.r > target.x &&
        ball.x - ball.r < target.x + target.w &&
        ball.y + ball.r > target.y &&
        ball.y - ball.r < target.y + target.h) {
      target.hit = true;
      ball.vx *= -1.15;
      addScore(target.value);
      if (targets.every(item => item.hit)) {
        addScore(2000);
        setTimeout(resetTargets, 600);
      }
    }
  });

  bumpers.forEach(bumper => bumper.flash = Math.max(0, (bumper.flash || 0) - dt * 4));
  collideFlipper(flippers.left, -1);
  collideFlipper(flippers.right, 1);

  if (ball.y > H + 60) {
    ballInPlay = false;
    balls -= 1;
    combo = 0;
    updateHud();
    if (balls <= 0) {
      endGame();
    } else {
      resetBall();
    }
  }
}

function drawTable() {
  ctx.clearRect(0, 0, W, H);

  const gradient = ctx.createLinearGradient(0, 0, 0, H);
  gradient.addColorStop(0, "#17104a");
  gradient.addColorStop(.5, "#0d0730");
  gradient.addColorStop(1, "#08051e");
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, W, H);

  ctx.strokeStyle = "#8b63ff";
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.moveTo(58, 40);
  ctx.lineTo(58, 790);
  ctx.quadraticCurveTo(58, 965, 175, 1010);
  ctx.moveTo(662, 40);
  ctx.lineTo(662, 790);
  ctx.quadraticCurveTo(662, 965, 545, 1010);
  ctx.stroke();

  ctx.strokeStyle = "rgba(100, 220, 255, .45)";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(105, 60);
  ctx.lineTo(105, 690);
  ctx.quadraticCurveTo(105, 820, 220, 860);
  ctx.moveTo(615, 60);
  ctx.lineTo(615, 690);
  ctx.quadraticCurveTo(615, 820, 500, 860);
  ctx.stroke();

  ctx.save();
  ctx.translate(360, 112);
  ctx.rotate(-0.08);
  ctx.fillStyle = "#ffe75b";
  ctx.font = '900 42px Impact, "Arial Black", sans-serif';
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("HYPER SPACE", 0, 0);
  ctx.restore();

  ctx.save();
  ctx.strokeStyle = "rgba(242,108,255,.22)";
  ctx.lineWidth = 2;
  for (let i = 0; i < 5; i++) {
    ctx.beginPath();
    ctx.arc(360, 270, 105 + i * 18, 0.12, Math.PI - 0.12);
    ctx.stroke();
  }
  ctx.restore();
}

function drawBumpers() {
  bumpers.forEach((bumper, index) => {
    const pulse = bumper.flash ? bumper.flash : 0;
    ctx.save();
    ctx.shadowBlur = 18 + pulse * 28;
    ctx.shadowColor = index === 0 ? "#ffe75b" : "#6deaff";
    ctx.fillStyle = pulse ? "#ffffff" : (index === 0 ? "#ffcf43" : "#54c9ef");
    ctx.beginPath();
    ctx.arc(bumper.x, bumper.y, bumper.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.lineWidth = 7;
    ctx.strokeStyle = index === 0 ? "#b04bff" : "#a75cff";
    ctx.stroke();
    ctx.fillStyle = "#17104a";
    ctx.beginPath();
    ctx.arc(bumper.x, bumper.y, bumper.r * 0.58, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  });
}

function drawTargets() {
  targets.forEach(target => {
    ctx.save();
    ctx.shadowBlur = target.hit ? 4 : 18;
    ctx.shadowColor = target.hit ? "#5b5b78" : "#f26cff";
    ctx.fillStyle = target.hit ? "#40395f" : "#f26cff";
    ctx.fillRect(target.x, target.y, target.w, target.h);
    ctx.fillStyle = target.hit ? "#77728c" : "#ffe75b";
    ctx.fillRect(target.x + 7, target.y + 8, target.w - 14, target.h - 16);
    ctx.restore();
  });
}

function drawFlipper(flipper, side) {
  const ex = flipper.x + Math.cos(flipper.angle) * flipper.length;
  const ey = flipper.y + Math.sin(flipper.angle) * flipper.length;
  ctx.save();
  ctx.lineCap = "round";
  ctx.shadowBlur = 22;
  ctx.shadowColor = "#69efff";
  ctx.strokeStyle = "#69efff";
  ctx.lineWidth = 28;
  ctx.beginPath();
  ctx.moveTo(flipper.x, flipper.y);
  ctx.lineTo(ex, ey);
  ctx.stroke();
  ctx.strokeStyle = "#ffffff";
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.moveTo(flipper.x, flipper.y);
  ctx.lineTo(ex, ey);
  ctx.stroke();
  ctx.restore();
}

function drawBall() {
  ball.trail.forEach((point, index) => {
    ctx.globalAlpha = (1 - index / ball.trail.length) * 0.16;
    ctx.fillStyle = "#73e7ff";
    ctx.beginPath();
    ctx.arc(point.x, point.y, Math.max(3, ball.r - index), 0, Math.PI * 2);
    ctx.fill();
  });
  ctx.globalAlpha = 1;
  ctx.save();
  ctx.shadowBlur = 20;
  ctx.shadowColor = "#fff";
  const gradient = ctx.createRadialGradient(ball.x - 5, ball.y - 7, 2, ball.x, ball.y, ball.r);
  gradient.addColorStop(0, "#ffffff");
  gradient.addColorStop(.35, "#d8fbff");
  gradient.addColorStop(1, "#6b83a7");
  ctx.fillStyle = gradient;
  ctx.beginPath();
  ctx.arc(ball.x, ball.y, ball.r, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function draw() {
  drawTable();
  drawBumpers();
  drawTargets();
  drawFlipper(flippers.left, "left");
  drawFlipper(flippers.right, "right");
  drawBall();

  ctx.fillStyle = "rgba(255,231,91,.9)";
  ctx.font = "900 14px ui-sans-serif, system-ui";
  ctx.textAlign = "right";
  ctx.fillText(ballInPlay ? "BALL IN PLAY" : "BEREIT", 640, 970);
}

function frame(time) {
  const dt = lastTime ? (time - lastTime) / 1000 : 0;
  lastTime = time;
  update(dt);
  draw();
  requestAnimationFrame(frame);
}

resetBall();
updateHud();
draw();
requestAnimationFrame(frame);
