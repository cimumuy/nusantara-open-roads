// Maps: the corner minimap and the full-screen chart (M). Both draw the
// same archipelago — islands, roads, the bridge, landmark icons — plus
// the golden route line to the quest target and the player's arrow, so
// the map always matches the world being crossed.

import { WORLD, ISLANDS, ROADS, LANDMARKS, COLORS } from "./config.js";

function mapTransform(x, y, w, h) {
  const s = Math.min(w / WORLD.w, h / WORLD.h);
  return {
    s,
    ox: x + (w - WORLD.w * s) / 2,
    oy: y + (h - WORLD.h * s) / 2,
    px(wx) { return this.ox + wx * this.s; },
    py(wy) { return this.oy + wy * this.s; },
  };
}

function drawIslands(ctx, tr) {
  for (const grow of [26, 0]) {
    ctx.beginPath();
    for (const island of ISLANDS) {
      for (const [cx, cy, r] of island.circles) {
        ctx.moveTo(tr.px(cx + r + grow), tr.py(cy));
        ctx.arc(tr.px(cx), tr.py(cy), (r + grow) * tr.s, 0, Math.PI * 2);
      }
    }
    ctx.fillStyle = grow ? COLORS.sand : COLORS.grass;
    ctx.fill();
  }
}

function drawRoads(ctx, tr) {
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  for (const road of ROADS) {
    ctx.beginPath();
    road.pts.forEach(([x, y], i) => {
      if (i === 0) ctx.moveTo(tr.px(x), tr.py(y));
      else ctx.lineTo(tr.px(x), tr.py(y));
    });
    ctx.strokeStyle = road.bridge ? "#8a5a33" : "#e8d9ae";
    ctx.lineWidth = Math.max(2, 30 * tr.s);
    ctx.stroke();
  }
}

export function drawMap(ctx, x, y, w, h, state, detailed) {
  const tr = mapTransform(x, y, w, h);
  const sea = ctx.createLinearGradient(x, y, x, y + h);
  sea.addColorStop(0, "#1b7f9e");
  sea.addColorStop(1, "#0d4d66");
  ctx.fillStyle = sea;
  ctx.fillRect(x, y, w, h);
  drawIslands(ctx, tr);
  drawRoads(ctx, tr);

  // Golden route to the quest target.
  if (state.target) {
    ctx.strokeStyle = "#ffd166";
    ctx.lineWidth = detailed ? 5 : 3;
    ctx.setLineDash([10, 8]);
    ctx.lineDashOffset = -state.time * 40;
    ctx.beginPath();
    ctx.moveTo(tr.px(state.player.x), tr.py(state.player.y));
    const mx = (state.player.x + state.target.x) / 2;
    const my = Math.min(state.player.y, state.target.y) - 160;
    ctx.quadraticCurveTo(tr.px(mx), tr.py(my),
      tr.px(state.target.x), tr.py(state.target.y));
    ctx.stroke();
    ctx.setLineDash([]);
  }

  // Landmark icons, named on the full map.
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  for (const lm of LANDMARKS) {
    const lx = tr.px(lm.x), ly = tr.py(lm.y);
    const isTarget = state.target && state.target.id === lm.id;
    if (isTarget) {
      const pulse = 14 + Math.sin(state.time * 5) * 4;
      ctx.strokeStyle = "#ffd166";
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.arc(lx, ly, (detailed ? 26 : 15) + pulse * 0.4, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.font = `${detailed ? 30 : 17}px sans-serif`;
    ctx.fillText(lm.icon, lx, ly);
    if (detailed) {
      ctx.font = "700 17px 'Trebuchet MS', sans-serif";
      const label = lm.name;
      const tw = ctx.measureText(label).width;
      ctx.fillStyle = "rgba(10,38,48,0.82)";
      ctx.fillRect(lx - tw / 2 - 7, ly + 18, tw + 14, 24);
      ctx.fillStyle = "#fff8e7";
      ctx.fillText(label, lx, ly + 31);
    }
  }

  // Clicked route marker.
  if (state.marker) {
    const mx = tr.px(state.marker.x), my = tr.py(state.marker.y);
    ctx.fillStyle = "#ef476f";
    ctx.beginPath();
    ctx.moveTo(mx, my + 12);
    ctx.lineTo(mx - 8, my - 8);
    ctx.lineTo(mx + 8, my - 8);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#fff";
    ctx.beginPath();
    ctx.arc(mx, my - 3, 3.4, 0, Math.PI * 2);
    ctx.fill();
  }

  // Player arrow.
  const px = tr.px(state.player.x), py = tr.py(state.player.y);
  ctx.save();
  ctx.translate(px, py);
  ctx.rotate(state.player.angle + Math.PI / 2);
  ctx.fillStyle = "#ffffff";
  ctx.strokeStyle = "#17301f";
  ctx.lineWidth = 2;
  ctx.beginPath();
  const s = detailed ? 15 : 10;
  ctx.moveTo(0, -s);
  ctx.lineTo(s * 0.72, s * 0.8);
  ctx.lineTo(0, s * 0.35);
  ctx.lineTo(-s * 0.72, s * 0.8);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

export function drawFullMap(ctx, viewW, viewH, state) {
  ctx.fillStyle = "rgba(4, 24, 34, 0.78)";
  ctx.fillRect(0, 0, viewW, viewH);
  const pad = 46;
  const x = pad, y = pad + 34, w = viewW - pad * 2, h = viewH - pad * 2 - 34;
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 18);
  ctx.clip();
  drawMap(ctx, x, y, w, h, state, true);
  ctx.restore();
  ctx.strokeStyle = "#ffd166";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 18);
  ctx.stroke();
  ctx.fillStyle = "#fff8e7";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = "900 34px 'Trebuchet MS', sans-serif";
  ctx.fillText("🗺️  NUSANTARA OPEN ROADS — CHART OF THE ISLES", viewW / 2, 42);
  ctx.font = "700 17px 'Trebuchet MS', sans-serif";
  ctx.fillStyle = "#ffd166";
  const dest = state.target
    ? `Golden route → ${state.target.icon} ${state.target.name} · press M to close`
    : "Press M to close";
  ctx.fillText(dest, viewW / 2, viewH - 24);
}
