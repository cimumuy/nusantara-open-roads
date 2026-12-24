// Everyone and everything that moves: the courier character, the jeep,
// the boat, market villagers strolling between landmarks, and an AI
// jeep that drives the bridge road so the world feels lived in.

import { ROADS, LANDMARKS, seededRandom } from "./config.js";
import { pointAlong } from "./world.js";

function shadow(ctx, x, y, rx, ry) {
  ctx.fillStyle = "rgba(0,0,0,0.22)";
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
}

// A chunky readable courier: teal shirt, straw hat, parcel on the back
// while a delivery is in hand. walkPhase swings arms and legs.
export function drawCharacter(ctx, x, y, facing, walkPhase, carrying, shirt = "#128091") {
  shadow(ctx, x, y + 26, 20, 7);
  const swing = Math.sin(walkPhase) * 9;
  ctx.lineCap = "round";
  // Legs.
  ctx.strokeStyle = "#37474f";
  ctx.lineWidth = 9;
  ctx.beginPath();
  ctx.moveTo(x - 6, y + 8);
  ctx.lineTo(x - 6 + swing * facing, y + 27);
  ctx.moveTo(x + 6, y + 8);
  ctx.lineTo(x + 6 - swing * facing, y + 27);
  ctx.stroke();
  // Parcel backpack.
  if (carrying) {
    ctx.fillStyle = "#c98f4e";
    ctx.fillRect(x - 17, y - 26, 34, 30);
    ctx.strokeStyle = "#8a5a33";
    ctx.lineWidth = 3;
    ctx.strokeRect(x - 17, y - 26, 34, 30);
    ctx.beginPath();
    ctx.moveTo(x - 17, y - 11);
    ctx.lineTo(x + 17, y - 11);
    ctx.moveTo(x, y - 26);
    ctx.lineTo(x, y + 4);
    ctx.stroke();
  }
  // Body.
  ctx.fillStyle = shirt;
  ctx.beginPath();
  ctx.ellipse(x, y - 6, 16, 19, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#ffd166";
  ctx.fillRect(x - 16, y + 4, 32, 6);
  // Arms.
  ctx.strokeStyle = "#b97a4e";
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.moveTo(x - 14, y - 14);
  ctx.lineTo(x - 21, y + 4 - swing * facing);
  ctx.moveTo(x + 14, y - 14);
  ctx.lineTo(x + 21, y + 4 + swing * facing);
  ctx.stroke();
  // Head and straw hat.
  ctx.fillStyle = "#c98a5a";
  ctx.beginPath();
  ctx.arc(x, y - 32, 12, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#e8c96a";
  ctx.beginPath();
  ctx.ellipse(x, y - 40, 24, 8, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(x, y - 45, 13, 8, 0, Math.PI, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#d64533";
  ctx.fillRect(x - 13, y - 43, 26, 4);
}

export function drawJeep(ctx, x, y, angle, color = "#e07a2f", driver = false) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  shadow(ctx, 4, 10, 52, 24);
  // Wheels.
  ctx.fillStyle = "#263238";
  for (const [wx, wy] of [[-34, -24], [34, -24], [-34, 24], [34, 24]]) {
    ctx.beginPath();
    ctx.ellipse(wx, wy, 13, 9, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#90a4ae";
    ctx.beginPath();
    ctx.arc(wx, wy, 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#263238";
  }
  // Body.
  ctx.fillStyle = color;
  roundRect(ctx, -52, -26, 104, 52, 12);
  ctx.fill();
  ctx.fillStyle = "rgba(255,255,255,0.25)";
  roundRect(ctx, -52, -26, 104, 16, 8);
  ctx.fill();
  // Open cab and windshield.
  ctx.fillStyle = "#37474f";
  roundRect(ctx, -22, -21, 44, 42, 7);
  ctx.fill();
  ctx.fillStyle = "rgba(174,226,245,0.9)";
  roundRect(ctx, 16, -20, 10, 40, 4);
  ctx.fill();
  // Cargo crates in the back.
  ctx.fillStyle = "#c98f4e";
  ctx.fillRect(-48, -18, 20, 16);
  ctx.fillRect(-48, 2, 20, 16);
  ctx.strokeStyle = "#8a5a33";
  ctx.lineWidth = 2;
  ctx.strokeRect(-48, -18, 20, 16);
  ctx.strokeRect(-48, 2, 20, 16);
  if (driver) {
    ctx.fillStyle = "#e8c96a";
    ctx.beginPath();
    ctx.ellipse(-2, 0, 13, 13, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#128091";
    ctx.beginPath();
    ctx.arc(-2, 0, 7.5, 0, Math.PI * 2);
    ctx.fill();
  }
  // Headlights and spare wheel.
  ctx.fillStyle = "#fff3b0";
  ctx.beginPath();
  ctx.arc(50, -16, 5, 0, Math.PI * 2);
  ctx.arc(50, 16, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#263238";
  ctx.beginPath();
  ctx.arc(-54, 0, 10, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function drawBoat(ctx, x, y, angle, t, driver = false) {
  ctx.save();
  ctx.translate(x, y);
  // Wake.
  ctx.strokeStyle = "rgba(255,255,255,0.5)";
  ctx.lineWidth = 4;
  ctx.lineCap = "round";
  for (let i = 0; i < 3; i++) {
    ctx.beginPath();
    ctx.ellipse(0, 0, 66 + i * 22 + Math.sin(t * 2 + i) * 4,
      30 + i * 12, angle, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.rotate(angle);
  shadow(ctx, 3, 8, 58, 24);
  // Hull, a painted outrigger canoe.
  ctx.fillStyle = "#b5522f";
  ctx.beginPath();
  ctx.moveTo(-58, 0);
  ctx.quadraticCurveTo(-20, -26, 34, -18);
  ctx.quadraticCurveTo(66, -8, 74, 0);
  ctx.quadraticCurveTo(66, 8, 34, 18);
  ctx.quadraticCurveTo(-20, 26, -58, 0);
  ctx.fill();
  ctx.fillStyle = "#e8c96a";
  ctx.beginPath();
  ctx.moveTo(-50, 0);
  ctx.quadraticCurveTo(-16, -18, 30, -12);
  ctx.quadraticCurveTo(56, -5, 62, 0);
  ctx.quadraticCurveTo(56, 5, 30, 12);
  ctx.quadraticCurveTo(-16, 18, -50, 0);
  ctx.fill();
  // Outrigger floats.
  ctx.strokeStyle = "#8a5a33";
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(-16, -14);
  ctx.lineTo(-16, -44);
  ctx.moveTo(22, -14);
  ctx.lineTo(22, -44);
  ctx.moveTo(-16, 14);
  ctx.lineTo(-16, 44);
  ctx.moveTo(22, 14);
  ctx.lineTo(22, 44);
  ctx.stroke();
  ctx.fillStyle = "#2a9d8f";
  roundRect(ctx, -44, -50, 92, 11, 5);
  ctx.fill();
  roundRect(ctx, -44, 39, 92, 11, 5);
  ctx.fill();
  // Sail.
  ctx.strokeStyle = "#6e4525";
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(6, 0);
  ctx.lineTo(6, -64);
  ctx.stroke();
  ctx.fillStyle = "#fff8e7";
  ctx.beginPath();
  ctx.moveTo(9, -62);
  ctx.quadraticCurveTo(44, -34, 12, -4);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "#e63946";
  ctx.beginPath();
  ctx.moveTo(9, -62);
  ctx.quadraticCurveTo(30, -44, 11, -26);
  ctx.quadraticCurveTo(24, -40, 9, -62);
  ctx.fill();
  if (driver) {
    ctx.fillStyle = "#e8c96a";
    ctx.beginPath();
    ctx.ellipse(-26, 0, 12, 12, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

// Villagers wander a small loop around their home landmark.
export class Villager {
  constructor(home, rand) {
    this.home = home;
    this.x = home.x + (rand() - 0.5) * 260;
    this.y = home.y + (rand() - 0.5) * 200;
    this.tx = this.x;
    this.ty = this.y;
    this.phase = rand() * 10;
    this.wait = rand() * 3;
    this.shirt = ["#e63946", "#2a9d8f", "#f4842c", "#7b5ea7", "#ef6f9c", "#4361ee"][
      Math.floor(rand() * 6)];
    this.rand = rand;
  }

  update(dt) {
    if (this.wait > 0) {
      this.wait -= dt;
      return;
    }
    const dx = this.tx - this.x, dy = this.ty - this.y;
    const d = Math.hypot(dx, dy);
    if (d < 8) {
      this.tx = this.home.x + (this.rand() - 0.5) * 340;
      this.ty = this.home.y + (this.rand() - 0.5) * 260;
      this.wait = 1 + this.rand() * 3.5;
      return;
    }
    const speed = 52;
    this.x += (dx / d) * speed * dt;
    this.y += (dy / d) * speed * dt;
    this.phase += dt * 9;
    this.facing = dx >= 0 ? 1 : -1;
  }

  draw(ctx) {
    drawCharacter(ctx, this.x, this.y, this.facing || 1,
      this.wait > 0 ? 0 : this.phase, false, this.shirt);
  }
}

export function makeVillagers() {
  const rand = seededRandom(777);
  const villagers = [];
  for (const lm of LANDMARKS) {
    const count = lm.id === "market" ? 7 : lm.id === "village" ? 5 : 3;
    for (let i = 0; i < count; i++) villagers.push(new Villager(lm, rand));
  }
  return villagers;
}

// An AI jeep loops market -> harbor -> bridge -> village and back,
// so the roads and bridge always carry traffic.
export class TrafficJeep {
  constructor() {
    this.route = [
      ...ROADS[0].pts,
      ...ROADS[4].pts.slice(1),
      ...ROADS[6].pts.slice(1),
    ];
    this.t = 0.15;
    this.dir = 1;
    this.speed = 0.011; // route fraction per second
    const p = pointAlong(this.route, this.t);
    this.x = p.x;
    this.y = p.y;
    this.angle = 0;
  }

  update(dt) {
    this.t += this.dir * this.speed * dt;
    if (this.t > 0.995) { this.t = 0.995; this.dir = -1; }
    if (this.t < 0.005) { this.t = 0.005; this.dir = 1; }
    const p = pointAlong(this.route, this.t);
    const q = pointAlong(this.route, Math.min(1, Math.max(0, this.t + this.dir * 0.004)));
    this.angle = Math.atan2(q.y - p.y, q.x - p.x);
    this.x = p.x;
    this.y = p.y;
  }

  draw(ctx) {
    drawJeep(ctx, this.x, this.y, this.angle, "#2a9d8f", true);
  }
}
