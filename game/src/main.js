// Nusantara Open Roads — main loop, camera, movement and rendering.
// Cross the archipelago on foot, by jeep over the great bridge, or by
// boat between the isles, delivering parcels landmark to landmark.

import {
  WORLD, LANDMARKS, ROADS, SPAWN, JEEP_HOME, BOAT_HOME,
  isLand, dist, landmarkById,
} from "./config.js";
import { buildTerrain, drawTerrain, pointAlong } from "./world.js";
import { drawCharacter, drawJeep, drawBoat, makeVillagers, TrafficJeep } from "./actors.js";
import { QuestChain } from "./quests.js";
import { drawMap, drawFullMap } from "./hud.js";
import { Input } from "./input.js";
import { SoundBox } from "./audio.js";

const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
const minimap = document.getElementById("minimap");
const minimapCtx = minimap.getContext("2d");
const el = (id) => document.getElementById(id);

const VIEW_W = 1280, VIEW_H = 720;
canvas.width = VIEW_W;
canvas.height = VIEW_H;

const terrain = buildTerrain();
const input = new Input(canvas);
const sound = new SoundBox();
const quests = new QuestChain();
const villagers = makeVillagers();
const traffic = new TrafficJeep();

const state = {
  started: false,
  paused: false,
  mapOpen: false,
  time: 0,
  dayT: 0.32, // 0 dawn .. 1 dusk, then wraps
  mode: "foot", // foot | jeep | boat
  player: { x: SPAWN.x, y: SPAWN.y, angle: -Math.PI / 2, walkPhase: 0, moving: false },
  jeep: { ...JEEP_HOME, speed: 0 },
  boat: { ...BOAT_HOME, speed: 0 },
  marker: null,
  bannerUntil: 0,
  get target() { return quests.target; },
};

const camera = { x: 0, y: 0 };

function clampCamera() {
  camera.x = Math.max(0, Math.min(WORLD.w - VIEW_W, state.player.x - VIEW_W / 2));
  camera.y = Math.max(0, Math.min(WORLD.h - VIEW_H, state.player.y - VIEW_H / 2));
}

// Distance from a point to the bridge deck, so feet and wheels may cross.
function bridgeDistance(x, y) {
  const pts = ROADS.find((r) => r.bridge).pts;
  let best = Infinity;
  for (let t = 0; t <= 1; t += 0.01) {
    const p = pointAlong(pts, t);
    best = Math.min(best, dist(x, y, p.x, p.y));
  }
  return best;
}

function canStand(x, y) {
  return isLand(x, y, 6) || bridgeDistance(x, y) < 34;
}

function canFloat(x, y) {
  return !isLand(x, y, 46);
}

function tryMove(entity, nx, ny, allowed) {
  if (allowed(nx, ny)) { entity.x = nx; entity.y = ny; return; }
  if (allowed(nx, entity.y)) { entity.x = nx; return; }
  if (allowed(entity.x, ny)) { entity.y = ny; }
}

function showBanner(big, small, seconds = 3.2) {
  el("bannerBig").textContent = big;
  el("bannerSmall").textContent = small;
  el("banner").style.display = "block";
  state.bannerUntil = state.time + seconds;
}

function nearestVehicle() {
  const p = state.player;
  const dj = dist(p.x, p.y, state.jeep.x, state.jeep.y);
  const db = dist(p.x, p.y, state.boat.x, state.boat.y);
  if (dj < 95 && dj <= db) return "jeep";
  if (db < 120) return "boat";
  return null;
}

function toggleVehicle() {
  if (state.mode !== "foot") {
    // Step out beside the vehicle, onto land if there is any.
    const v = state[state.mode];
    for (const [ox, oy] of [[0, 64], [0, -64], [70, 0], [-70, 0]]) {
      if (canStand(v.x + ox, v.y + oy)) {
        state.player.x = v.x + ox;
        state.player.y = v.y + oy;
        break;
      }
    }
    state.mode = "foot";
    sound.setEngine(false);
    sound.thud();
    return;
  }
  const which = nearestVehicle();
  if (!which) return;
  state.mode = which;
  const v = state[which];
  state.player.x = v.x;
  state.player.y = v.y;
  state.player.angle = v.angle;
  sound.unlock();
  sound.pluck(which === "jeep" ? 392 : 329.63, 0, 0.4);
}

function updateFoot(dt) {
  const axis = input.axis();
  const run = input.down("shift");
  const speed = run ? 330 : 205;
  state.player.moving = axis.x !== 0 || axis.y !== 0;
  if (state.player.moving) {
    state.player.angle = Math.atan2(axis.y, axis.x);
    state.player.walkPhase += dt * (run ? 15 : 10.5);
    tryMove(state.player,
      state.player.x + axis.x * speed * dt,
      state.player.y + axis.y * speed * dt,
      canStand);
  }
}

function updateVehicle(dt, kind) {
  const v = state[kind];
  const axis = input.axis();
  const maxSpeed = kind === "jeep" ? 560 : 430;
  const accel = kind === "jeep" ? 620 : 380;
  if (axis.y < 0) v.speed += accel * dt;
  else if (axis.y > 0) v.speed -= accel * 0.75 * dt;
  else v.speed -= v.speed * 1.6 * dt;
  v.speed = Math.max(-maxSpeed * 0.38, Math.min(maxSpeed, v.speed));
  if (Math.abs(v.speed) > 4) {
    const turn = (kind === "jeep" ? 2.5 : 1.7) * dt *
      Math.sign(v.speed) * Math.min(1, Math.abs(v.speed) / 160);
    if (axis.x < 0) v.angle -= turn;
    if (axis.x > 0) v.angle += turn;
  }
  const nx = v.x + Math.cos(v.angle) * v.speed * dt;
  const ny = v.y + Math.sin(v.angle) * v.speed * dt;
  const before = { x: v.x, y: v.y };
  tryMove(v, nx, ny, kind === "jeep" ? canStand : canFloat);
  if (v.x === before.x && v.y === before.y && Math.abs(v.speed) > 60) {
    v.speed *= 0.35;
    sound.thud();
  }
  state.player.x = v.x;
  state.player.y = v.y;
  state.player.angle = v.angle;
  state.player.moving = Math.abs(v.speed) > 8;
  sound.setEngine(true, Math.abs(v.speed) / maxSpeed);
}

function handleQuestEvent(event) {
  if (!event) return;
  if (event.type === "pickup") {
    sound.pickup();
    const to = landmarkById(event.quest.to);
    showBanner(`📦 Picked up ${event.quest.parcel}`,
      `Now deliver it to ${to.icon} ${to.name} — follow the golden route!`);
  } else if (event.type === "deliver") {
    sound.deliver();
    showBanner(`✅ Delivered! +🪙 ${event.earned}`,
      event.bonus > 0
        ? `Fast work — 🪙 ${event.bonus} speed bonus included.`
        : "Parcel safe and sound. Next one is waiting.");
  } else if (event.type === "finish") {
    sound.fanfare();
    showBanner("🏆 ALL PARCELS DELIVERED!",
      `The archipelago thanks you, courier. Total 🪙 ${event.coins}. Press R to run it again.`, 6);
  }
}

function update(dt) {
  state.time += dt;
  state.dayT = (state.dayT + dt / 240) % 1;
  for (const v of villagers) v.update(dt);
  traffic.update(dt);
  if (!state.started || state.paused) return;

  if (input.tapped("m")) state.mapOpen = !state.mapOpen;
  if (input.tapped("p")) state.paused = !state.paused;
  if (input.tapped("e")) toggleVehicle();
  if (input.tapped("r") && !quests.quest) {
    quests.restart();
    showBanner("📦 A new delivery chain begins", "First parcel waits at the market.");
  }

  const click = input.takeClick();
  if (click && !state.mapOpen) {
    state.marker = { x: camera.x + click.x, y: camera.y + click.y };
    sound.pluck(880, 0, 0.25, 0.12);
  }

  if (state.mode === "foot") updateFoot(dt);
  else updateVehicle(dt, state.mode);

  if (state.marker && dist(state.player.x, state.player.y,
      state.marker.x, state.marker.y) < 46) {
    state.marker = null;
    sound.pluck(1174.66, 0, 0.35, 0.16);
  }

  handleQuestEvent(quests.update(dt, state.player.x, state.player.y));
  clampCamera();
}

function dayTint() {
  // Warm wash at dawn and dusk, clear at midday.
  const t = state.dayT;
  const warm = Math.max(0, 1 - Math.abs(t - 0.5) * 2.6);
  const dusk = t > 0.78 ? (t - 0.78) / 0.22 : 0;
  return { warm: warm * 0.10, dusk: dusk * 0.34 };
}

function dayLabel() {
  const t = state.dayT;
  if (t < 0.18) return "🌅 Dawn";
  if (t < 0.42) return "☀ Morning";
  if (t < 0.62) return "🌤️ Midday";
  if (t < 0.82) return "🌇 Golden hour";
  return "🌆 Dusk";
}

function drawRouteInWorld() {
  const target = quests.target;
  const p = state.player;
  ctx.save();
  ctx.translate(-camera.x, -camera.y);
  if (target) {
    ctx.strokeStyle = "rgba(255,209,102,0.95)";
    ctx.lineWidth = 6;
    ctx.setLineDash([20, 16]);
    ctx.lineDashOffset = -state.time * 90;
    ctx.beginPath();
    ctx.moveTo(p.x, p.y);
    const mx = (p.x + target.x) / 2;
    const my = Math.min(p.y, target.y) - 170;
    ctx.quadraticCurveTo(mx, my, target.x, target.y);
    ctx.stroke();
    ctx.setLineDash([]);
    // Bouncing destination pin.
    const bob = Math.sin(state.time * 4) * 10;
    ctx.fillStyle = "#ffd166";
    ctx.strokeStyle = "#17301f";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(target.x, target.y - 58 + bob);
    ctx.lineTo(target.x - 20, target.y - 104 + bob);
    ctx.lineTo(target.x + 20, target.y - 104 + bob);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(target.x, target.y - 112 + bob, 21, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.font = "24px sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(target.icon, target.x, target.y - 111 + bob);
    ctx.strokeStyle = "rgba(255,209,102,0.8)";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.ellipse(target.x, target.y + 16, 86 + Math.sin(state.time * 4) * 9, 30, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  if (state.marker) {
    const m = state.marker;
    ctx.strokeStyle = "rgba(239,71,111,0.9)";
    ctx.lineWidth = 5;
    ctx.setLineDash([14, 12]);
    ctx.lineDashOffset = -state.time * 70;
    ctx.beginPath();
    ctx.moveTo(p.x, p.y);
    ctx.lineTo(m.x, m.y);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = "#ef476f";
    ctx.beginPath();
    ctx.moveTo(m.x, m.y - 6);
    ctx.lineTo(m.x - 15, m.y - 44);
    ctx.lineTo(m.x + 15, m.y - 44);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

function drawLandmarkLabels() {
  ctx.save();
  ctx.translate(-camera.x, -camera.y);
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  for (const lm of LANDMARKS) {
    if (lm.x < camera.x - 260 || lm.x > camera.x + VIEW_W + 260 ||
        lm.y < camera.y - 200 || lm.y > camera.y + VIEW_H + 200) continue;
    const label = `${lm.icon} ${lm.name}`;
    ctx.font = "800 21px 'Trebuchet MS', sans-serif";
    const w = ctx.measureText(label).width + 26;
    const y = lm.y - 168;
    ctx.fillStyle = "rgba(10,38,48,0.85)";
    ctx.beginPath();
    ctx.roundRect(lm.x - w / 2, y - 19, w, 38, 12);
    ctx.fill();
    ctx.strokeStyle = "rgba(255,209,102,0.9)";
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = "#fff8e7";
    ctx.fillText(label, lm.x, y + 1);
  }
  ctx.restore();
}

function drawActors() {
  ctx.save();
  ctx.translate(-camera.x, -camera.y);
  const drawables = [];
  for (const v of villagers) drawables.push({ y: v.y, draw: () => v.draw(ctx) });
  drawables.push({ y: traffic.y, draw: () => traffic.draw(ctx) });
  if (state.mode !== "jeep") {
    drawables.push({ y: state.jeep.y, draw: () =>
      drawJeep(ctx, state.jeep.x, state.jeep.y, state.jeep.angle) });
  }
  if (state.mode !== "boat") {
    drawables.push({ y: state.boat.y, draw: () =>
      drawBoat(ctx, state.boat.x, state.boat.y, state.boat.angle, state.time) });
  }
  const p = state.player;
  drawables.push({ y: p.y + 30, draw: () => {
    if (state.mode === "jeep") {
      drawJeep(ctx, state.jeep.x, state.jeep.y, state.jeep.angle, "#e07a2f", true);
    } else if (state.mode === "boat") {
      drawBoat(ctx, state.boat.x, state.boat.y, state.boat.angle, state.time, true);
    } else {
      drawCharacter(ctx, p.x, p.y, Math.cos(p.angle) >= 0 ? 1 : -1,
        p.moving ? p.walkPhase : 0, quests.carrying);
    }
    // Name plate so the character reads at a glance.
    ctx.font = "800 16px 'Trebuchet MS', sans-serif";
    ctx.textAlign = "center";
    const label = state.mode === "foot" ? "🧑 YOU · courier"
      : state.mode === "jeep" ? "🚙 YOU · jeep" : "⛵ YOU · boat";
    const w = ctx.measureText(label).width + 20;
    ctx.fillStyle = "rgba(10,38,48,0.85)";
    ctx.beginPath();
    ctx.roundRect(p.x - w / 2, p.y - 92, w, 30, 10);
    ctx.fill();
    ctx.fillStyle = "#ffd166";
    ctx.textBaseline = "middle";
    ctx.fillText(label, p.x, p.y - 76);
  }});
  drawables.sort((a, b) => a.y - b.y);
  for (const d of drawables) d.draw();
  ctx.restore();
}

function drawVehiclePrompt() {
  if (!state.started || state.mode !== "foot") return;
  const which = nearestVehicle();
  if (!which) return;
  const v = state[which];
  const label = which === "jeep" ? "Press E — drive the jeep 🚙" : "Press E — sail the boat ⛵";
  ctx.save();
  ctx.translate(-camera.x, -camera.y);
  ctx.font = "800 19px 'Trebuchet MS', sans-serif";
  ctx.textAlign = "center";
  const w = ctx.measureText(label).width + 28;
  ctx.fillStyle = "rgba(255,209,102,0.95)";
  ctx.beginPath();
  ctx.roundRect(v.x - w / 2, v.y - 96, w, 38, 12);
  ctx.fill();
  ctx.fillStyle = "#17301f";
  ctx.textBaseline = "middle";
  ctx.fillText(label, v.x, v.y - 76);
  ctx.restore();
}

function render() {
  drawTerrain(ctx, terrain, camera, VIEW_W, VIEW_H);
  drawRouteInWorld();
  drawActors();
  drawLandmarkLabels();
  drawVehiclePrompt();

  const tint = dayTint();
  if (tint.warm > 0.01) {
    ctx.fillStyle = `rgba(255,170,60,${tint.warm})`;
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  }
  if (tint.dusk > 0.01) {
    ctx.fillStyle = `rgba(38,32,86,${tint.dusk})`;
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  }
  if (state.paused && state.started) {
    ctx.fillStyle = "rgba(4,24,34,0.55)";
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    ctx.fillStyle = "#fff8e7";
    ctx.font = "900 54px 'Trebuchet MS', sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("⏸ PAUSED — press P", VIEW_W / 2, VIEW_H / 2);
  }
  if (state.mapOpen) drawFullMap(ctx, VIEW_W, VIEW_H, state);

  // DOM HUD (hidden under the full map so its title stays readable).
  for (const id of ["quest", "stats", "hint", "minimapBox"]) {
    el(id).style.display = state.mapOpen ? "none" : "";
  }
  el("questTitle").textContent = quests.title();
  el("questSub").textContent = quests.subtitle(state.player.x, state.player.y);
  el("coins").textContent = `🪙 ${quests.coins}`;
  const modeLabel = state.mode === "foot" ? "on foot 🧑"
    : state.mode === "jeep" ? "driving 🚙" : "sailing ⛵";
  el("clock").textContent = `${dayLabel()} · ${modeLabel}`;
  if (state.time > state.bannerUntil) el("banner").style.display = "none";

  drawMap(minimapCtx, 0, 0, minimap.width, minimap.height, state, false);
}

let last = performance.now();
let accumulator = 0;
const STEP = 1 / 60;
function frame(now) {
  requestAnimationFrame(frame);
  let dt = (now - last) / 1000;
  last = now;
  dt = Math.min(dt, 0.25);
  accumulator += dt;
  while (accumulator >= STEP) {
    update(STEP);
    accumulator -= STEP;
  }
  input.endFrame();
  render();
}

function startGame() {
  if (state.started) return;
  state.started = true;
  el("start").style.display = "none";
  sound.unlock();
  sound.pickup();
  showBanner("🌴 Welcome to the archipelago!",
    "Pick up the first parcel at Pasar Pagi Market, right here.");
}

el("playBtn").addEventListener("click", startGame);
window.addEventListener("keydown", (e) => {
  if (!state.started && (e.key === "Enter" || e.key === " ")) startGame();
});

clampCamera();
requestAnimationFrame(frame);

// ---- Playtest hooks (never needed by a human player) ----
window.advanceTime = (ms) => {
  const steps = Math.round(ms / (STEP * 1000));
  for (let i = 0; i < steps; i++) update(STEP);
  render();
};

window.render_game_to_text = () => JSON.stringify({
  started: state.started,
  mode: state.mode,
  player: { x: Math.round(state.player.x), y: Math.round(state.player.y) },
  questIndex: quests.index,
  questStage: quests.stage,
  coins: quests.coins,
  completed: quests.completed,
  target: quests.target ? quests.target.id : null,
  mapOpen: state.mapOpen,
});

// Pose the game for a screenshot: exact quest, place, vehicle and light.
window.__pose = (name) => {
  startGame();
  state.mapOpen = false;
  state.paused = false;
  state.marker = null;
  if (name === "market") {
    quests.index = 0;
    quests.stage = "deliver";
    quests.coins = 0;
    state.mode = "foot";
    state.player.x = 900; state.player.y = 1300;
    state.dayT = 0.36;
    showBanner("📦 Picked up 🌶️ a crate of chillies",
      "Now deliver it to 🌾 Rice Terraces — follow the golden route!", 30);
  } else if (name === "bridge") {
    quests.index = 3;
    quests.stage = "deliver";
    quests.coins = 215;
    state.mode = "jeep";
    state.jeep.x = 1980; state.jeep.y = 1268; state.jeep.angle = -0.06;
    state.jeep.speed = 0;
    state.player.x = state.jeep.x; state.player.y = state.jeep.y;
    state.dayT = 0.52;
    showBanner("🌉 Crossing the Great Bridge",
      "Carrying 💡 a lighthouse lamp to Mercusuar Lighthouse", 30);
  } else if (name === "map") {
    quests.index = 3;
    quests.stage = "deliver";
    quests.coins = 215;
    state.mode = "jeep";
    state.jeep.x = 1980; state.jeep.y = 1268; state.jeep.angle = -0.06;
    state.player.x = state.jeep.x; state.player.y = state.jeep.y;
    state.dayT = 0.52;
    state.mapOpen = true;
    el("banner").style.display = "none";
    state.bannerUntil = 0;
  } else if (name === "harbor-dusk") {
    quests.index = 3;
    quests.stage = "pickup";
    quests.coins = 215;
    state.mode = "boat";
    state.boat.x = 2010; state.boat.y = 1600; state.boat.angle = -2.85;
    state.boat.speed = 0;
    state.player.x = state.boat.x; state.player.y = state.boat.y;
    state.dayT = 0.92;
    showBanner("✅ Delivered! +🪙 90",
      "Fast work — 🪙 30 speed bonus included. Next: the lighthouse lamp.", 30);
  }
  clampCamera();
  render();
};
