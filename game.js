const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");

const ui = {
  menu: document.getElementById("menu"),
  hud: document.getElementById("hud"),
  death: document.getElementById("deathScreen"),
  victory: document.getElementById("victoryScreen"),
  targetCount: document.getElementById("targetCount"),
  stealthBar: document.getElementById("stealthBar"),
  healthBar: document.getElementById("healthBar"),
  alertIndicator: document.getElementById("alertIndicator"),
  toast: document.getElementById("toast"),
  finalTime: document.getElementById("finalTime"),
  finalAlerts: document.getElementById("finalAlerts")
};

const WORLD = { w: 1800, h: 1100 };
let scale = 1;
let view = { x: 0, y: 0 };
let state = "menu";
let lastTime = 0;
let missionStart = 0;
let alertCount = 0;
let toastTimer = 0;

const keys = {};
const mouse = { x: 0, y: 0, down: false };

const player = {
  x: 180,
  y: 540,
  r: 16,
  angle: 0,
  health: 100,
  speed: 175,
  attackCooldown: 0,
  attackTime: 0,
  hidden: false
};

const walls = [
  { x: 340, y: 130, w: 210, h: 42 },
  { x: 340, y: 130, w: 42, h: 260 },
  { x: 340, y: 348, w: 210, h: 42 },
  { x: 720, y: 130, w: 42, h: 210 },
  { x: 720, y: 298, w: 300, h: 42 },
  { x: 980, y: 298, w: 42, h: 230 },
  { x: 720, y: 486, w: 300, h: 42 },
  { x: 420, y: 660, w: 42, h: 260 },
  { x: 420, y: 878, w: 330, h: 42 },
  { x: 708, y: 660, w: 42, h: 260 },
  { x: 940, y: 660, w: 42, h: 210 },
  { x: 940, y: 828, w: 260, h: 42 },
  { x: 1160, y: 660, w: 42, h: 210 },
  { x: 1320, y: 130, w: 42, h: 310 },
  { x: 1320, y: 398, w: 290, h: 42 },
  { x: 1250, y: 610, w: 250, h: 42 },
  { x: 1460, y: 610, w: 42, h: 250 },
  { x: 1240, y: 818, w: 262, h: 42 }
];

const cover = [
  { x: 600, y: 210, w: 78, h: 38 },
  { x: 810, y: 620, w: 80, h: 34 },
  { x: 1080, y: 170, w: 38, h: 80 },
  { x: 1540, y: 520, w: 100, h: 38 },
  { x: 250, y: 760, w: 78, h: 40 },
  { x: 1120, y: 940, w: 100, h: 38 }
];

const hidePoints = [
  { x: 590, y: 530, w: 90, h: 50 },
  { x: 1120, y: 390, w: 110, h: 55 },
  { x: 1550, y: 830, w: 100, h: 55 }
];

const targets = [
  { x: 590, y: 230, r: 14, alive: true, angle: 2.8, alert: 0, shootCooldown: 0 },
  { x: 1360, y: 760, r: 14, alive: true, angle: 4.1, alert: 0, shootCooldown: 0 },
  { x: 1030, y: 925, r: 14, alive: true, angle: 1.2, alert: 0, shootCooldown: 0 }
];

let enemies = [];

const bullets = [];
const particles = [];

function resize() {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.floor(innerWidth * dpr);
  canvas.height = Math.floor(innerHeight * dpr);
  canvas.style.width = innerWidth + "px";
  canvas.style.height = innerHeight + "px";
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  scale = Math.min(innerWidth / 1280, innerHeight / 720);
  scale = Math.max(.72, scale);
}

window.addEventListener("resize", resize);
resize();

function resetGame() {
  Object.assign(player, { x: 180, y: 540, angle: 0, health: 100, attackCooldown: 0, attackTime: 0, hidden: false });
  targets.forEach((t, i) => {
    t.alive = true;
    t.alert = 0;
  });
  enemies = [
    makeEnemy(500, 760, 1.4, [[500,760],[630,760],[630,690],[500,690]]),
    makeEnemy(850, 180, 0.2, [[850,180],[1080,180],[1080,260],[850,260]]),
    makeEnemy(1280, 530, 3.0, [[1280,530],[1510,530],[1510,590],[1280,590]]),
    makeEnemy(1580, 270, 2.4, [[1580,270],[1580,360],[1490,360],[1490,270]]),
    makeEnemy(810, 920, 1.8, [[810,920],[1080,920],[1080,780],[810,780]])
  ];
  bullets.length = 0;
  particles.length = 0;
  alertCount = 0;
  missionStart = performance.now();
  state = "playing";
  ui.menu.classList.add("hidden");
  ui.death.classList.add("hidden");
  ui.victory.classList.add("hidden");
  ui.hud.classList.remove("hidden");
  updateHud();
  showToast("CONTRACT LIVE");
}

function makeEnemy(x, y, angle, route) {
  return { x, y, r: 14, angle, route, routeIndex: 0, alert: 0, alertLatched: false, shootCooldown: 0, speed: 48 };
}

function showToast(text) {
  ui.toast.textContent = text;
  ui.toast.classList.remove("hidden");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => ui.toast.classList.add("hidden"), 1600);
}

function formatTime(ms) {
  const seconds = Math.floor(ms / 1000);
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
}

function updateHud() {
  const remaining = targets.filter(t => t.alive).length;
  ui.targetCount.textContent = remaining;
  ui.healthBar.style.width = player.health + "%";
  const stealth = player.hidden ? 100 : 38;
  ui.stealthBar.style.width = stealth + "%";
}

document.getElementById("startButton").addEventListener("click", resetGame);
document.getElementById("retryButton").addEventListener("click", resetGame);
document.getElementById("continueButton").addEventListener("click", resetGame);

window.addEventListener("keydown", e => {
  keys[e.key.toLowerSpeed ? e.key.toLowerSpeed() : e.key.toLowerCase()] = true;
  if (e.key === "Enter" && state === "menu") resetGame();
  if (e.key.toLowerCase() === "r" && (state === "dead" || state === "won")) resetGame();
});
window.addEventListener("keyup", e => {
  keys[e.key.toLowerCase()] = true;
  delete keys[e.key.toLowerCase()];
});

canvas.addEventListener("mousemove", e => {
  const rect = canvas.getBoundingClientRect();
  mouse.x = e.clientX - rect.left + view.x;
  mouse.y = e.clientY - rect.top + view.y;
});
canvas.addEventListener("mousedown", () => { mouse.down = true; });
window.addEventListener("mouseup", () => { mouse.down = false; });

const movePad = document.getElementById("movePad");
const moveStick = document.getElementById("moveStick");
let touchMove = { x: 0, y: 0 };

movePad.addEventListener("pointerdown", e => {
  movePad.setPointerCapture(e.pointerId);
  updateMoveStick(e);
});
movePad.addEventListener("pointermove", e => {
  if (movePad.hasPointerCapture(e.pointerId)) updateMoveStick(e);
});
movePad.addEventListener("pointerup", e => {
  touchMove = { x: 0, y: 0 };
  moveStick.style.transform = "translate(0, 0)";
});

function updateMoveStick(e) {
  const rect = movePad.getBoundingClientRect();
  let dx = e.clientX - (rect.left + rect.width / 2);
  let dy = e.clientY - (rect.top + rect.height / 2);
  const dist = Math.hypot(dx, dy);
  const max = 38;
  if (dist > max) { dx = dx / dist * max; dy = dy / dist * max; }
  moveStick.style.transform = `translate(${dx}px, ${dy}px)`;
  touchMove = { x: dx / max, y: dy / max };
}

document.getElementById("attackButton").addEventListener("pointerdown", e => {
  e.preventDefault();
  mouse.down = true;
});
document.getElementById("attackButton").addEventListener("pointerup", () => { mouse.down = false; });
document.getElementById("sprintButton").addEventListener("pointerdown", e => {
  e.preventDefault();
  keys.shift = true;
});
document.getElementById("sprintButton").addEventListener("pointerup", () => { delete keys.shift; });

function circleRect(cx, cy, r, rect) {
  const x = Math.max(rect.x, Math.min(cx, rect.x + rect.w));
  const y = Math.max(rect.y, Math.min(cy, rect.y + rect.h));
  return Math.hypot(cx - x, cy - y) < r;
}

function blocked(x, y, r) {
  if (x - r < 0 || y - r < 0 || x + r > WORLD.w || y + r > WORLD.h) return true;
  return [...walls, ...cover].some(rect => circleRect(x, y, r, rect));
}

function lineBlocked(ax, ay, bx, by) {
  const dist = Math.hypot(bx - ax, by - ay);
  const steps = Math.ceil(dist / 12);
  for (let i = 1; i < steps; i++) {
    const t = i / steps;
    const x = ax + (bx - ax) * t;
    const y = ay + (by - ay) * t;
    if ([...walls, ...cover].some(rect => x > rect.x && x < rect.x + rect.w && y > rect.y && y < rect.y + rect.h)) return true;
  }
  return false;
}

function moveEntity(entity, dx, dy) {
  if (!blocked(entity.x + dx, entity.y, entity.r)) entity.x += dx;
  if (!blocked(entity.x, entity.y + dy, entity.r)) entity.y += dy;
}

function attack() {
  if (player.attackCooldown > 0) return;
  player.attackCooldown = 0.38;
  player.attackTime = 0.16;

  const cos = Math.cos(player.angle);
  const sin = Math.sin(player.angle);

  targets.forEach(target => {
    if (!target.alive) return;
    const dx = target.x - player.x;
    const dy = target.y - player.y;
    const dist = Math.hypot(dx, dy);
    const dot = (dx * cos + dy * sin) / (dist || 1);
    if (dist < 72 && dot > 0.25 && !lineBlocked(player.x, player.y, target.x, target.y)) {
      target.alive = false;
      burst(target.x, target.y, "#e94135", 18);
      showToast("TARGET ELIMINATED");
      updateHud();
      if (targets.every(t => !t.alive)) win();
    }
  });

  enemies.forEach(enemy => {
    const dx = enemy.x - player.x;
    const dy = enemy.y - player.y;
    const dist = Math.hypot(dx, dy);
    const dot = (dx * cos + dy * sin) / (dist || 1);
    if (dist < 60 && dot > 0.3 && enemy.alert < 0.55) {
      enemy.alert = 1.5;
    }
  });
}

function shootFrom(enemy) {
  if (enemy.shootCooldown > 0) return;
  enemy.shootCooldown = 1.15;
  const angle = Math.atan2(player.y - enemy.y, player.x - enemy.x);
  bullets.push({ x: enemy.x, y: enemy.y, vx: Math.cos(angle) * 420, vy: Math.sin(angle) * 420, life: 1.8 });
  burst(enemy.x + Math.cos(angle) * 18, enemy.y + Math.sin(angle) * 18, "#f3c95a", 4);
}

function burst(x, y, color, count) {
  for (let i = 0; i < count; i++) {
    const angle = Math.random() * Math.PI * 2;
    const speed = 30 + Math.random() * 140;
    particles.push({
      x, y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      life: .25 + Math.random() * .5,
      color,
      size: 2 + Math.random() * 3
    });
  }
}

function win() {
  state = "won";
  setTimeout(() => {
    ui.hud.classList.add("hidden");
    ui.victory.classList.remove("hidden");
    ui.finalTime.textContent = formatTime(performance.now() - missionStart);
    ui.finalAlerts.textContent = alertCount;
  }, 550);
}

function die(reason) {
  if (state !== "playing") return;
  state = "dead";
  burst(player.x, player.y, "#e94135", 24);
  setTimeout(() => {
    ui.hud.classList.add("hidden");
    ui.death.classList.remove("hidden");
    document.getElementById("deathReason").textContent = reason;
  }, 350);
}

function update(dt) {
  if (state !== "playing") return;

  let dx = 0;
  let dy = 0;
  if (keys.w || keys.arrowup) dy -= 1;
  if (keys.s || keys.arrowdown) dy += 1;
  if (keys.a || keys.arrowleft) dx -= 1;
  if (keys.d || keys.arrowright) dx += 1;
  dx += touchMove.x;
  dy += touchMove.y;
  const len = Math.hypot(dx, dy);
  if (len > 0) {
    dx /= len;
    dy /= len;
  }

  const sprinting = keys.shift && len > 0;
  const speed = player.speed * (sprinting ? 1.55 : 1);
  moveEntity(player, dx * speed * dt, dy * speed * dt);

  player.hidden = hidePoints.some(h => player.x > h.x && player.x < h.x + h.w && player.y > h.y && player.y < h.y + h.h);
  player.angle = Math.atan2(mouse.y - player.y, mouse.x - player.x);
  if (innerWidth < 700) {
    player.angle = len ? Math.atan2(dy, dx) : player.angle;
  }

  player.attackCooldown -= dt;
  player.attackTime -= dt;
  if (mouse.down) attack();

  for (const target of targets) {
    if (!target.alive) continue;
  }

  let anyAlert = false;
  for (const enemy of enemies) {
    enemy.shootCooldown -= dt;
    const distToPlayer = Math.hypot(player.x - enemy.x, player.y - enemy.y);
    const angleToPlayer = Math.atan2(player.y - enemy.y, player.x - enemy.x);
    const facingDiff = Math.abs(normalizeAngle(angleToPlayer - enemy.angle));
    const canSee = distToPlayer < 300 && facingDiff < 1.05 && !lineBlocked(enemy.x, enemy.y, player.x, player.y) && !player.hidden;

    if (canSee) {
      enemy.alert += dt * (sprinting ? 1.15 : .75);
      if (enemy.alert >= 1) {
        anyAlert = true;
        enemy.angle = angleToPlayer;
        if (!enemy.alertLatched) {
          enemy.alertLatched = true;
          alertCount++;
        }
        if (distToPlayer > 150) {
          moveEntity(enemy, Math.cos(enemy.angle) * enemy.speed * 1.6 * dt, Math.sin(enemy.angle) * enemy.speed * 1.6 * dt);
        } else {
          shootFrom(enemy);
        }
      }
    } else if (enemy.alert > 0) {
      enemy.alert -= dt * .22;
      if (enemy.alert < .15) enemy.alertLatched = false;
    }

    if (enemy.alert >= 1.15) die("You were spotted by hostile patrol.");

    if (enemy.alert < .15) {
      const point = enemy.route[enemy.routeIndex];
      const pdx = point[0] - enemy.x;
      const pdy = point[1] - enemy.y;
      const pdist = Math.hypot(pdx, pdy);
      if (pdist < 8) {
        enemy.routeIndex = (enemy.routeIndex + 1) % enemy.route.length;
      } else {
        const pa = Math.atan2(pdy, pdx);
        enemy.angle += normalizeAngle(pa - enemy.angle) * Math.min(1, dt * 2);
        moveEntity(enemy, Math.cos(pa) * enemy.speed * dt, Math.sin(pa) * enemy.speed * dt);
      }
    }
  }

  for (const bullet of bullets) {
    bullet.x += bullet.vx * dt;
    bullet.y += bullet.vy * dt;
    bullet.life -= dt;
    if (blocked(bullet.x, bullet.y, 3)) {
      bullet.life = 0;
      burst(bullet.x, bullet.y, "#f3c95a", 3);
    }
    if (Math.hypot(bullet.x - player.x, bullet.y - player.y) < player.r + 3) {
      bullet.life = 0;
      player.health -= 20;
      burst(player.x, player.y, "#e94135", 8);
      updateHud();
      if (player.health <= 0) die("Hostile fire ended the contract.");
    }
  }
  for (let i = bullets.length - 1; i >= 0; i--) if (bullets[i].life <= 0) bullets.splice(i, 1);

  for (const p of particles) {
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vx *= .96;
    p.vy *= .96;
    p.life -= dt;
  }
  for (let i = particles.length - 1; i >= 0; i--) if (particles[i].life <= 0) particles.splice(i, 1);

  ui.alertIndicator.classList.toggle("danger", anyAlert);
  ui.alertIndicator.querySelector("span").textContent = anyAlert ? "HOSTILES ALERT" : "UNDETECTED";
  updateHud();

  view.x += ((player.x - innerWidth / 2) - view.x) * Math.min(1, dt * 4);
  view.y += ((player.y - innerHeight / 2) - view.y) * Math.min(1, dt * 4);
  view.x = Math.max(0, Math.min(WORLD.w - innerWidth, view.x));
  view.y = Math.max(0, Math.min(WORLD.h - innerHeight, view.y));
}

function normalizeAngle(a) {
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
}

function draw() {
  ctx.clearRect(0, 0, innerWidth, innerHeight);
  ctx.fillStyle = "#101318";
  ctx.fillRect(0, 0, innerWidth, innerHeight);

  ctx.save();
  ctx.translate(-view.x, -view.y);

  drawFloor();

  for (const h of hidePoints) {
    ctx.fillStyle = "#171a1d";
    ctx.fillRect(h.x, h.y, h.w, h.h);
    ctx.strokeStyle = "rgba(233,229,215,.08)";
    ctx.strokeRect(h.x + 5, h.y + 5, h.w - 10, h.h - 10);
  }

  for (const wall of walls) {
    ctx.fillStyle = "#25292b";
    ctx.fillRect(wall.x, wall.y, wall.w, wall.h);
    ctx.fillStyle = "#303537";
    ctx.fillRect(wall.x + 3, wall.y + 3, wall.w - 6, 5);
  }

  for (const c of cover) {
    ctx.fillStyle = "#343937";
    ctx.fillRect(c.x, c.y, c.w, c.h);
    ctx.fillStyle = "#464c48";
    ctx.fillRect(c.x + 4, c.y + 4, c.w - 8, 5);
  }

  for (const target of targets) if (target.alive) drawTarget(target);
  for (const enemy of enemies) drawEnemy(enemy);

  drawPlayer();

  for (const bullet of bullets) {
    ctx.fillStyle = "#f3c95a";
    ctx.beginPath();
    ctx.arc(bullet.x, bullet.y, 3, 0, Math.PI * 2);
    ctx.fill();
  }

  for (const p of particles) {
    ctx.globalAlpha = Math.min(1, p.life * 2);
    ctx.fillStyle = p.color;
    ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
  }
  ctx.globalAlpha = 1;

  ctx.restore();

  const vignette = ctx.createRadialGradient(innerWidth / 2, innerHeight / 2, 120, innerWidth / 2, innerHeight / 2, innerWidth * .72);
  vignette.addColorStop(0, "rgba(0,0,0,0)");
  vignette.addColorStop(1, "rgba(0,0,0,.6)");
  ctx.fillStyle = vignette;
  ctx.fillRect(0, 0, innerWidth, innerHeight);
}

function drawFloor() {
  ctx.fillStyle = "#161a1d";
  ctx.fillRect(0, 0, WORLD.w, WORLD.h);
  ctx.strokeStyle = "rgba(255,255,255,.025)";
  ctx.lineWidth = 1;
  for (let x = 0; x <= WORLD.w; x += 80) {
    ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, WORLD.h); ctx.stroke();
  }
  for (let y = 0; y <= WORLD.h; y += 80) {
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(WORLD.w, y); ctx.stroke();
  }

  ctx.fillStyle = "rgba(233,65,53,.055)";
  ctx.fillRect(1490, 720, 180, 90);
  ctx.strokeStyle = "rgba(233,65,53,.18)";
  ctx.setLineDash([8, 8]);
  ctx.strokeRect(1490, 720, 180, 90);
  ctx.setLineDash([]);
}

function drawPlayer() {
  ctx.save();
  ctx.translate(player.x, player.y);
  ctx.rotate(player.angle);

  ctx.fillStyle = "rgba(0,0,0,.32)";
  ctx.beginPath(); ctx.ellipse(-4, 8, 19, 12, 0, 0, Math.PI * 2); ctx.fill();

  ctx.fillStyle = "#d7d4c7";
  ctx.beginPath(); ctx.arc(0, 0, player.r, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#17191b";
  ctx.beginPath(); ctx.arc(-4, 0, 10, 0, Math.PI * 2); ctx.fill();

  ctx.fillStyle = "#e94135";
  ctx.fillRect(8, -3, 18, 6);
  if (player.attackTime > 0) {
    ctx.strokeStyle = "#e94135";
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(4, 0, 50, -.9, .9);
    ctx.stroke();
  }
  ctx.restore();

  if (player.hidden) {
    ctx.strokeStyle = "rgba(157,199,164,.55)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(player.x, player.y, 22, 0, Math.PI * 2);
    ctx.stroke();
  }
}

function drawEnemy(enemy) {
  ctx.save();
  ctx.translate(enemy.x, enemy.y);
  ctx.rotate(enemy.angle);

  ctx.fillStyle = "rgba(0,0,0,.28)";
  ctx.beginPath(); ctx.ellipse(-3, 7, 17, 10, 0, 0, Math.PI * 2); ctx.fill();

  ctx.fillStyle = enemy.alert > .15 ? "#a84c43" : "#6f7776";
  ctx.beginPath(); ctx.arc(0, 0, enemy.r, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#252829";
  ctx.beginPath(); ctx.arc(-4, 0, 9, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#d1cdbc";
  ctx.fillRect(8, -2, 12, 4);
  ctx.restore();

  if (enemy.alert > .15) {
    ctx.fillStyle = enemy.alert >= 1 ? "#e94135" : "#d8b66a";
    ctx.beginPath();
    ctx.arc(enemy.x, enemy.y - 25, 4 + enemy.alert * 2, 0, Math.PI * 2);
    ctx.fill();
  }

  if (enemy.alert < .15) {
    const range = 300;
    ctx.fillStyle = "rgba(220,210,169,.035)";
    ctx.beginPath();
    ctx.moveTo(enemy.x, enemy.y);
    ctx.arc(enemy.x, enemy.y, range, enemy.angle - .95, enemy.angle + .95);
    ctx.closePath();
    ctx.fill();
  }
}

function drawTarget(target) {
  ctx.save();
  ctx.translate(target.x, target.y);
  ctx.fillStyle = "rgba(233,65,53,.16)";
  ctx.beginPath(); ctx.arc(0, 0, 23, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = "rgba(233,65,53,.75)";
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(0, 0, 19, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = "#bd4a42";
  ctx.beginPath(); ctx.arc(0, 0, 13, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#111315";
  ctx.beginPath(); ctx.arc(-3, 0, 7, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

function loop(time) {
  const dt = Math.min(.033, (time - lastTime) / 1000 || 0);
  lastTime = time;
  update(dt);
  draw();
  requestAnimationFrame(loop);
}

requestAnimationFrame(loop);
