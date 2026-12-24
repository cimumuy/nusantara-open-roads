// The archipelago itself: terrain is pre-rendered once to an offscreen
// canvas (water, sand, grass, jungle, roads, the bridge, buildings and
// landmark structures), then blitted each frame under the actors.

import { WORLD, ISLANDS, ROADS, LANDMARKS, COLORS, isLand, seededRandom } from "./config.js";

const SCALE = 0.5; // terrain canvas is half world resolution

function islandPath(ctx, grow) {
  ctx.beginPath();
  for (const island of ISLANDS) {
    for (const [cx, cy, r] of island.circles) {
      ctx.moveTo(cx + r + grow, cy);
      ctx.arc(cx, cy, r + grow, 0, Math.PI * 2);
    }
  }
}

function drawWater(ctx, rand) {
  const grad = ctx.createLinearGradient(0, 0, WORLD.w, WORLD.h);
  grad.addColorStop(0, COLORS.shallow);
  grad.addColorStop(0.45, COLORS.water);
  grad.addColorStop(1, COLORS.deepWater);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, WORLD.w, WORLD.h);
  // Shallow halo around every island.
  islandPath(ctx, 90);
  ctx.fillStyle = "rgba(127, 219, 202, 0.35)";
  ctx.fill();
  islandPath(ctx, 42);
  ctx.fillStyle = "rgba(168, 230, 207, 0.45)";
  ctx.fill();
  // Wave sparkles.
  ctx.strokeStyle = "rgba(255,255,255,0.35)";
  ctx.lineWidth = 3;
  ctx.lineCap = "round";
  for (let i = 0; i < 900; i++) {
    const x = rand() * WORLD.w, y = rand() * WORLD.h;
    if (isLand(x, y, -30)) continue;
    const w = 14 + rand() * 26;
    ctx.beginPath();
    ctx.moveTo(x - w / 2, y);
    ctx.quadraticCurveTo(x, y - 5, x + w / 2, y);
    ctx.stroke();
  }
}

function drawLand(ctx, rand) {
  islandPath(ctx, 26);
  ctx.fillStyle = COLORS.sand;
  ctx.fill();
  islandPath(ctx, 0);
  ctx.fillStyle = COLORS.grass;
  ctx.fill();
  // Mown patches and jungle blobs, clipped to land.
  ctx.save();
  islandPath(ctx, -6);
  ctx.clip();
  for (let i = 0; i < 260; i++) {
    const x = rand() * WORLD.w, y = rand() * WORLD.h;
    if (!isLand(x, y, 40)) continue;
    const r = 40 + rand() * 130;
    ctx.fillStyle = rand() < 0.5 ? "rgba(71,138,62,0.55)" : "rgba(120,190,90,0.45)";
    ctx.beginPath();
    ctx.ellipse(x, y, r, r * 0.62, rand() * Math.PI, 0, Math.PI * 2);
    ctx.fill();
  }
  for (let i = 0; i < 90; i++) {
    const x = rand() * WORLD.w, y = rand() * WORLD.h;
    if (!isLand(x, y, 90)) continue;
    const r = 34 + rand() * 70;
    ctx.fillStyle = "rgba(47,107,53,0.75)";
    ctx.beginPath();
    ctx.ellipse(x, y, r, r * 0.7, rand() * Math.PI, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function strokeRoad(ctx, pts, width, style, dash) {
  ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length - 1; i++) {
    const mx = (pts[i][0] + pts[i + 1][0]) / 2;
    const my = (pts[i][1] + pts[i + 1][1]) / 2;
    ctx.quadraticCurveTo(pts[i][0], pts[i][1], mx, my);
  }
  const last = pts[pts.length - 1];
  ctx.lineTo(last[0], last[1]);
  ctx.strokeStyle = style;
  ctx.lineWidth = width;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.setLineDash(dash || []);
  ctx.stroke();
  ctx.setLineDash([]);
}

function drawRoads(ctx) {
  for (const road of ROADS) {
    if (!road.bridge) {
      strokeRoad(ctx, road.pts, 46, COLORS.roadEdge);
      strokeRoad(ctx, road.pts, 38, COLORS.road);
      strokeRoad(ctx, road.pts, 4, "rgba(255,248,231,0.85)", [26, 22]);
    }
  }
  // The great bridge: deck, planks and posts over the strait.
  const bridge = ROADS.find((r) => r.bridge);
  strokeRoad(ctx, bridge.pts, 58, "#6e4525");
  strokeRoad(ctx, bridge.pts, 48, COLORS.bridge);
  ctx.strokeStyle = "rgba(60,36,18,0.55)";
  ctx.lineWidth = 5;
  for (let t = 0; t <= 1.001; t += 0.022) {
    const p = pointAlong(bridge.pts, t);
    const q = pointAlong(bridge.pts, Math.min(1, t + 0.01));
    const ang = Math.atan2(q.y - p.y, q.x - p.x) + Math.PI / 2;
    ctx.beginPath();
    ctx.moveTo(p.x - Math.cos(ang) * 26, p.y - Math.sin(ang) * 26);
    ctx.lineTo(p.x + Math.cos(ang) * 26, p.y + Math.sin(ang) * 26);
    ctx.stroke();
  }
  strokeRoad(ctx, bridge.pts, 4, "rgba(255,248,231,0.8)", [26, 22]);
}

export function pointAlong(pts, t) {
  let total = 0;
  const segs = [];
  for (let i = 1; i < pts.length; i++) {
    const len = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
    segs.push(len);
    total += len;
  }
  let want = t * total;
  for (let i = 0; i < segs.length; i++) {
    if (want <= segs[i] || i === segs.length - 1) {
      const f = segs[i] === 0 ? 0 : want / segs[i];
      return {
        x: pts[i][0] + (pts[i + 1][0] - pts[i][0]) * f,
        y: pts[i][1] + (pts[i + 1][1] - pts[i][1]) * f,
      };
    }
    want -= segs[i];
  }
  return { x: pts[pts.length - 1][0], y: pts[pts.length - 1][1] };
}

function house(ctx, x, y, w, h, roof, wall) {
  ctx.fillStyle = "rgba(0,0,0,0.18)";
  ctx.fillRect(x - w / 2 + 5, y - h / 2 + 7, w, h);
  ctx.fillStyle = wall;
  ctx.fillRect(x - w / 2, y - h / 2, w, h);
  ctx.fillStyle = roof;
  ctx.beginPath();
  ctx.moveTo(x - w / 2 - 7, y - h / 2 + 4);
  ctx.lineTo(x, y - h / 2 - h * 0.52);
  ctx.lineTo(x + w / 2 + 7, y - h / 2 + 4);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "#5b3a22";
  ctx.fillRect(x - 7, y + h / 2 - 24, 14, 24);
  ctx.fillStyle = "#ffe9a8";
  ctx.fillRect(x - w / 2 + 10, y - 6, 13, 13);
  ctx.fillRect(x + w / 2 - 23, y - 6, 13, 13);
}

function palm(ctx, x, y, s, rand) {
  ctx.strokeStyle = "#7a5230";
  ctx.lineWidth = 6 * s;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.quadraticCurveTo(x + 8 * s, y - 26 * s, x + 16 * s, y - 44 * s);
  ctx.stroke();
  const tx = x + 16 * s, ty = y - 44 * s;
  ctx.strokeStyle = "#2e7d46";
  ctx.lineWidth = 5 * s;
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2 + rand() * 0.4;
    ctx.beginPath();
    ctx.moveTo(tx, ty);
    ctx.quadraticCurveTo(
      tx + Math.cos(a) * 26 * s, ty + Math.sin(a) * 14 * s - 10 * s,
      tx + Math.cos(a) * 44 * s, ty + Math.sin(a) * 22 * s + 8 * s);
    ctx.stroke();
  }
  ctx.fillStyle = "#8a5a33";
  ctx.beginPath();
  ctx.arc(tx - 5 * s, ty + 4 * s, 5 * s, 0, Math.PI * 2);
  ctx.arc(tx + 6 * s, ty + 5 * s, 5 * s, 0, Math.PI * 2);
  ctx.fill();
}

function roundTree(ctx, x, y, s) {
  ctx.fillStyle = "rgba(0,0,0,0.15)";
  ctx.beginPath();
  ctx.ellipse(x + 6, y + 8, 30 * s, 12 * s, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#6e4525";
  ctx.fillRect(x - 4 * s, y - 16 * s, 8 * s, 20 * s);
  const greens = ["#2f6b35", "#3c8547", "#4da357"];
  for (let i = 0; i < 5; i++) {
    ctx.fillStyle = greens[i % greens.length];
    ctx.beginPath();
    const a = (i / 5) * Math.PI * 2;
    ctx.arc(x + Math.cos(a) * 16 * s, y - 30 * s + Math.sin(a) * 10 * s,
      (24 - i * 2) * s, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawVolcano(ctx, x, y) {
  const grad = ctx.createRadialGradient(x, y - 60, 30, x, y, 300);
  grad.addColorStop(0, "#8d7d72");
  grad.addColorStop(0.55, "#6b5a4e");
  grad.addColorStop(1, "rgba(107,90,78,0)");
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(x, y, 300, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#7d6a5c";
  ctx.beginPath();
  ctx.moveTo(x - 190, y + 120);
  ctx.lineTo(x - 40, y - 150);
  ctx.lineTo(x + 55, y - 150);
  ctx.lineTo(x + 200, y + 120);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "#5d4c40";
  ctx.beginPath();
  ctx.moveTo(x + 8, y - 150);
  ctx.lineTo(x + 55, y - 150);
  ctx.lineTo(x + 200, y + 120);
  ctx.lineTo(x + 60, y + 120);
  ctx.closePath();
  ctx.fill();
  // Crater and lava.
  ctx.fillStyle = "#3d2f28";
  ctx.beginPath();
  ctx.ellipse(x + 8, y - 150, 52, 17, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#ff7b2e";
  ctx.beginPath();
  ctx.ellipse(x + 8, y - 151, 38, 11, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#ffc53d";
  ctx.beginPath();
  ctx.ellipse(x + 2, y - 152, 18, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#ff7b2e";
  ctx.lineWidth = 9;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(x - 18, y - 140);
  ctx.quadraticCurveTo(x - 55, y - 40, x - 38, y + 70);
  ctx.stroke();
  ctx.strokeStyle = "rgba(255,255,255,0.75)";
  ctx.lineWidth = 13;
  for (let i = 0; i < 4; i++) {
    ctx.beginPath();
    ctx.arc(x + 14 + i * 17, y - 185 - i * 26, 17 + i * 6, 0, Math.PI * 2);
    ctx.stroke();
  }
}

function drawTerraces(ctx, x, y) {
  const bands = ["#7ec850", "#5fb84e", "#93d95e", "#4da357", "#a8e063", "#66bb4a"];
  for (let i = 6; i >= 1; i--) {
    ctx.fillStyle = bands[i % bands.length];
    ctx.beginPath();
    ctx.ellipse(x, y + i * 9, i * 52, i * 30, -0.12, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "rgba(255,248,231,0.65)";
    ctx.lineWidth = 3;
    ctx.stroke();
  }
  ctx.fillStyle = "#bfe8a8";
  ctx.beginPath();
  ctx.ellipse(x, y + 4, 46, 24, -0.12, 0, Math.PI * 2);
  ctx.fill();
}

function drawMarket(ctx, x, y, rand) {
  const awnings = ["#e63946", "#f4842c", "#2a9d8f", "#e9c46a", "#7b5ea7", "#ef6f9c"];
  for (let row = 0; row < 2; row++) {
    for (let i = 0; i < 5; i++) {
      const sx = x - 210 + i * 105 + (row ? 40 : 0);
      const sy = y - 95 + row * 175;
      if (Math.abs(sx - x) < 60 && row === 0) continue;
      ctx.fillStyle = "rgba(0,0,0,0.18)";
      ctx.fillRect(sx - 42, sy - 26, 92, 62);
      ctx.fillStyle = "#8a5a33";
      ctx.fillRect(sx - 44, sy - 30, 92, 60);
      ctx.fillStyle = awnings[(i + row * 3) % awnings.length];
      for (let s = 0; s < 6; s++) {
        if (s % 2) continue;
        ctx.fillRect(sx - 48 + s * 16, sy - 52, 16, 30);
      }
      ctx.fillStyle = "#fff8e7";
      for (let s = 1; s < 6; s += 2) ctx.fillRect(sx - 48 + s * 16, sy - 52, 16, 30);
      // Crates of produce.
      const fruits = ["#ffb703", "#e63946", "#7ec850", "#f4842c"];
      for (let c = 0; c < 8; c++) {
        ctx.fillStyle = fruits[Math.floor(rand() * fruits.length)];
        ctx.beginPath();
        ctx.arc(sx - 34 + rand() * 72, sy + 2 + rand() * 20, 6, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
  // Lantern strings over the square.
  ctx.strokeStyle = "rgba(90,60,30,0.7)";
  ctx.lineWidth = 2.5;
  for (const dy of [-150, 95]) {
    ctx.beginPath();
    ctx.moveTo(x - 260, y + dy);
    ctx.quadraticCurveTo(x, y + dy + 55, x + 260, y + dy);
    ctx.stroke();
    for (let i = 0; i <= 10; i++) {
      const t = i / 10;
      const lx = x - 260 + t * 520;
      const ly = y + dy + Math.sin(t * Math.PI) * 42 + 8;
      ctx.fillStyle = ["#ff5964", "#ffd166", "#6ee7b7"][i % 3];
      ctx.beginPath();
      ctx.ellipse(lx, ly, 9, 12, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawTemple(ctx, x, y) {
  // Split gate (candi bentar): two stepped towers.
  for (const side of [-1, 1]) {
    const gx = x + side * 62;
    for (let i = 0; i < 6; i++) {
      const w = 96 - i * 12;
      ctx.fillStyle = i % 2 ? "#9b8b7a" : "#b3a18c";
      ctx.fillRect(gx - w / 2, y + 60 - i * 34, w, 34);
    }
    ctx.fillStyle = "#7d6a58";
    ctx.beginPath();
    ctx.moveTo(gx - 16, y - 144);
    ctx.lineTo(gx, y - 196);
    ctx.lineTo(gx + 16, y - 144);
    ctx.closePath();
    ctx.fill();
  }
  // Shrine behind the gate.
  ctx.fillStyle = "#8a5a33";
  ctx.fillRect(x - 55, y - 60, 110, 74);
  ctx.fillStyle = "#3d2f28";
  for (let i = 0; i < 3; i++) {
    const w = 150 - i * 34;
    ctx.beginPath();
    ctx.moveTo(x - w / 2, y - 58 - i * 34);
    ctx.lineTo(x, y - 108 - i * 34);
    ctx.lineTo(x + w / 2, y - 58 - i * 34);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillStyle = "#ffd166";
  ctx.beginPath();
  ctx.arc(x, y - 24, 12, 0, Math.PI * 2);
  ctx.fill();
}

function drawHarbor(ctx, x, y, rand) {
  // Piers reaching into the strait.
  ctx.fillStyle = "#8a5a33";
  for (const dy of [-80, 10, 100]) {
    ctx.fillRect(x + 40, y + dy, 300, 30);
    ctx.fillStyle = "#6e4525";
    for (let i = 0; i < 8; i++) ctx.fillRect(x + 60 + i * 38, y + dy - 6, 9, 42);
    ctx.fillStyle = "#8a5a33";
  }
  // Moored fishing boats.
  for (let i = 0; i < 6; i++) {
    const bx = x + 150 + rand() * 210;
    const by = y - 130 + i * 52 + rand() * 18;
    ctx.save();
    ctx.translate(bx, by);
    ctx.rotate(rand() * 0.7 - 0.35);
    ctx.fillStyle = ["#e63946", "#2a9d8f", "#f4842c", "#4361ee"][i % 4];
    ctx.beginPath();
    ctx.moveTo(-42, 0);
    ctx.quadraticCurveTo(0, -20, 48, 0);
    ctx.quadraticCurveTo(0, 20, -42, 0);
    ctx.fill();
    ctx.fillStyle = "#fff8e7";
    ctx.fillRect(-14, -11, 30, 22);
    ctx.restore();
  }
  // Warehouses and crates.
  house(ctx, x - 120, y - 110, 120, 84, "#b5522f", "#f3e2c2");
  house(ctx, x - 150, y + 40, 104, 76, "#7d4a2d", "#e8d5b0");
  house(ctx, x - 60, y + 150, 96, 70, "#b5522f", "#f3e2c2");
  for (let i = 0; i < 14; i++) {
    ctx.fillStyle = ["#c98f4e", "#a9713a", "#e0aa63"][i % 3];
    const cx = x - 30 + rand() * 130, cy = y - 90 + rand() * 240;
    ctx.fillRect(cx, cy, 30, 30);
    ctx.strokeStyle = "rgba(90,55,25,0.8)";
    ctx.lineWidth = 2.5;
    ctx.strokeRect(cx, cy, 30, 30);
  }
  // Crane.
  ctx.strokeStyle = "#5b4a3a";
  ctx.lineWidth = 11;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(x + 30, y - 40);
  ctx.lineTo(x + 30, y - 230);
  ctx.lineTo(x + 240, y - 230);
  ctx.stroke();
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(x + 205, y - 230);
  ctx.lineTo(x + 205, y - 150);
  ctx.stroke();
  ctx.fillStyle = "#e63946";
  ctx.fillRect(x + 178, y - 150, 54, 40);
}

function drawLighthouse(ctx, x, y) {
  // Rocky point, striped tower, keeper's cottage.
  ctx.fillStyle = "#8d99a6";
  ctx.beginPath();
  ctx.ellipse(x, y + 70, 150, 62, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#74828f";
  ctx.beginPath();
  ctx.ellipse(x - 40, y + 60, 90, 42, 0.3, 0, Math.PI * 2);
  ctx.fill();
  for (let i = 0; i < 6; i++) {
    const w = 74 - i * 6;
    ctx.fillStyle = i % 2 ? "#e63946" : "#fff8e7";
    ctx.fillRect(x - w / 2, y + 56 - (i + 1) * 44, w, 44);
  }
  ctx.fillStyle = "#3d2f28";
  ctx.fillRect(x - 34, y - 236, 68, 30);
  ctx.fillStyle = "#ffd166";
  ctx.fillRect(x - 22, y - 230, 44, 19);
  ctx.fillStyle = "#e63946";
  ctx.beginPath();
  ctx.moveTo(x - 42, y - 236);
  ctx.lineTo(x, y - 282);
  ctx.lineTo(x + 42, y - 236);
  ctx.closePath();
  ctx.fill();
  house(ctx, x + 150, y + 70, 104, 74, "#b5522f", "#fff3d6");
}

function drawVillage(ctx, x, y, rand) {
  const roofs = ["#b5522f", "#8a5a33", "#c96f3b", "#7d4a2d"];
  for (let i = 0; i < 9; i++) {
    const hx = x - 240 + (i % 3) * 210 + rand() * 50;
    const hy = y - 150 + Math.floor(i / 3) * 150 + rand() * 40;
    house(ctx, hx, hy, 104 + rand() * 26, 76, roofs[i % roofs.length], "#f6ead2");
  }
  // Fish-drying racks and nets by the shore.
  ctx.strokeStyle = "#6e4525";
  ctx.lineWidth = 5;
  for (let i = 0; i < 4; i++) {
    const rx = x - 220 + i * 130, ry = y + 250;
    ctx.beginPath();
    ctx.moveTo(rx, ry);
    ctx.lineTo(rx + 90, ry);
    ctx.moveTo(rx + 6, ry - 34);
    ctx.lineTo(rx + 6, ry + 12);
    ctx.moveTo(rx + 84, ry - 34);
    ctx.lineTo(rx + 84, ry + 12);
    ctx.stroke();
    ctx.fillStyle = "#cfd8dc";
    for (let f = 0; f < 5; f++) {
      ctx.beginPath();
      ctx.ellipse(rx + 14 + f * 17, ry - 16, 5, 11, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawShrine(ctx, x, y) {
  ctx.fillStyle = "#d9c9a3";
  ctx.beginPath();
  ctx.ellipse(x, y + 40, 190, 80, 0, 0, Math.PI * 2);
  ctx.fill();
  // Torii-like gate in vermilion.
  ctx.fillStyle = "#d64533";
  ctx.fillRect(x - 95, y - 120, 190, 20);
  ctx.fillRect(x - 72, y - 78, 144, 15);
  ctx.fillRect(x - 78, y - 120, 20, 190);
  ctx.fillRect(x + 58, y - 120, 20, 190);
  ctx.fillStyle = "#8a5a33";
  ctx.fillRect(x - 52, y - 30, 104, 66);
  ctx.fillStyle = "#3d2f28";
  ctx.beginPath();
  ctx.moveTo(x - 78, y - 28);
  ctx.lineTo(x, y - 88);
  ctx.lineTo(x + 78, y - 28);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "#ffd166";
  ctx.beginPath();
  ctx.arc(x, y + 2, 11, 0, Math.PI * 2);
  ctx.fill();
  // Stone lanterns.
  for (const dx of [-150, 150]) {
    ctx.fillStyle = "#9aa5ad";
    ctx.fillRect(x + dx - 8, y + 6, 16, 52);
    ctx.fillRect(x + dx - 20, y - 22, 40, 30);
    ctx.fillStyle = "#ffe9a8";
    ctx.fillRect(x + dx - 11, y - 15, 22, 16);
  }
}

export function buildTerrain() {
  const canvas = document.createElement("canvas");
  canvas.width = WORLD.w * SCALE;
  canvas.height = WORLD.h * SCALE;
  const ctx = canvas.getContext("2d");
  ctx.scale(SCALE, SCALE);
  const rand = seededRandom(20261224);

  drawWater(ctx, rand);
  drawLand(ctx, rand);

  const at = (id) => LANDMARKS.find((l) => l.id === id);
  drawTerraces(ctx, at("terraces").x, at("terraces").y);
  drawRoads(ctx);
  drawVolcano(ctx, at("volcano").x, at("volcano").y);
  drawMarket(ctx, at("market").x, at("market").y, rand);
  drawTemple(ctx, at("temple").x, at("temple").y);
  drawHarbor(ctx, at("harbor").x, at("harbor").y, rand);
  drawLighthouse(ctx, at("lighthouse").x, at("lighthouse").y);
  drawVillage(ctx, at("village").x, at("village").y, rand);
  drawShrine(ctx, at("shrine").x, at("shrine").y);

  // Scattered palms near shores and round trees inland, avoiding roads'
  // landmark squares so labels and actors stay readable.
  for (let i = 0; i < 520; i++) {
    const x = rand() * WORLD.w, y = rand() * WORLD.h;
    if (!isLand(x, y, 26)) continue;
    if (LANDMARKS.some((l) => Math.hypot(l.x - x, l.y - y) < 235)) continue;
    if (rand() < 0.55) palm(ctx, x, y, 0.8 + rand() * 0.55, rand);
    else roundTree(ctx, x, y, 0.75 + rand() * 0.6);
  }
  return canvas;
}

export function drawTerrain(ctx, terrain, cam, viewW, viewH) {
  ctx.drawImage(
    terrain,
    cam.x * SCALE, cam.y * SCALE, viewW * SCALE, viewH * SCALE,
    0, 0, viewW, viewH);
}
