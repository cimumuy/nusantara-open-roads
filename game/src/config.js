// Nusantara Open Roads — world constants, landmarks and the quest chain.
// One archipelago in world units: a big western island, an eastern island
// joined by a bridge, and a small northern isle reached by boat.

export const WORLD = { w: 3600, h: 2400 };

// Land blobs are unions of circles; a point is land when inside any circle
// of any island. The sand rim is drawn by stroking the same union wider.
export const ISLANDS = [
  { name: "Main Isle", circles: [
    [820, 1180, 640], [1180, 900, 520], [620, 720, 430], [1330, 1400, 470],
    [900, 1620, 480], [1500, 1080, 380], [420, 1280, 380],
  ]},
  { name: "East Isle", circles: [
    [2620, 1150, 560], [2980, 900, 430], [2850, 1500, 460], [2320, 1420, 360],
    [3220, 1250, 360],
  ]},
  { name: "North Isle", circles: [
    [1750, 330, 300], [1980, 430, 230], [1520, 450, 220],
  ]},
];

export const LANDMARKS = [
  { id: "market",   name: "Pasar Pagi Market", icon: "🏮", x: 860,  y: 1240, kind: "market" },
  { id: "volcano",  name: "Mount Api Volcano", icon: "🌋", x: 640,  y: 620,  kind: "volcano" },
  { id: "terraces", name: "Rice Terraces",     icon: "🌾", x: 1240, y: 1580, kind: "terraces" },
  { id: "temple",   name: "Candi Gate Temple", icon: "🛕", x: 1420, y: 860,  kind: "temple" },
  { id: "harbor",   name: "Pelabuhan Harbor",  icon: "⚓", x: 1560, y: 1330, kind: "harbor" },
  { id: "lighthouse", name: "Mercusuar Lighthouse", icon: "🗼", x: 3050, y: 820, kind: "lighthouse" },
  { id: "village",  name: "Kampung Nelayan",   icon: "🏠", x: 2700, y: 1520, kind: "village" },
  { id: "shrine",   name: "North Isle Shrine", icon: "⛩️", x: 1760, y: 340,  kind: "shrine" },
];

// Roads are polylines the jeep and the route line follow. The bridge road
// crosses the strait between the two big islands on wooden planks.
export const ROADS = [
  { pts: [[860, 1240], [1080, 1180], [1330, 1240], [1560, 1330]], bridge: false },
  { pts: [[860, 1240], [800, 980], [700, 760], [640, 620]], bridge: false },
  { pts: [[860, 1240], [1020, 1420], [1240, 1580]], bridge: false },
  { pts: [[1080, 1180], [1260, 1020], [1420, 860]], bridge: false },
  { pts: [[1560, 1330], [1850, 1280], [2150, 1240], [2400, 1220], [2620, 1240]], bridge: true },
  { pts: [[2620, 1240], [2820, 1080], [3050, 820]], bridge: false },
  { pts: [[2620, 1240], [2660, 1400], [2700, 1520]], bridge: false },
];

// Five chained deliveries. Each names where the parcel is picked up and
// where it goes, so the tracker always shows a route across the world.
export const QUESTS = [
  { from: "market", to: "terraces", parcel: "🌶️ a crate of chillies", pay: 40, par: 75 },
  { from: "terraces", to: "temple", parcel: "🌾 a sack of rice", pay: 55, par: 90 },
  { from: "temple", to: "harbor", parcel: "🪔 temple lanterns", pay: 60, par: 80 },
  { from: "harbor", to: "lighthouse", parcel: "💡 a lighthouse lamp", pay: 120, par: 150 },
  { from: "lighthouse", to: "shrine", parcel: "🐚 a conch shell offering", pay: 160, par: 180 },
];

export const SPAWN = { x: 860, y: 1320 };
export const JEEP_HOME = { x: 960, y: 1210, angle: 0.15 };
export const BOAT_HOME = { x: 1680, y: 1420, angle: -0.4 };

export const COLORS = {
  deepWater: "#0d4d66", water: "#17708f", shallow: "#2fa3b8",
  sand: "#f2d492", grass: "#58a34c", grassDark: "#478a3e", jungle: "#2f6b35",
  road: "#c9a86a", roadEdge: "#a9854e", bridge: "#8a5a33",
  ink: "#17301f", gold: "#ffd166",
};

export function landmarkById(id) {
  return LANDMARKS.find((l) => l.id === id);
}

export function isLand(x, y, shrink = 0) {
  for (const island of ISLANDS) {
    for (const [cx, cy, r] of island.circles) {
      const dx = x - cx, dy = y - cy;
      if (dx * dx + dy * dy < (r - shrink) * (r - shrink)) return true;
    }
  }
  return false;
}

export function dist(ax, ay, bx, by) {
  return Math.hypot(bx - ax, by - ay);
}

// Deterministic pseudo-random so the world is identical on every load.
export function seededRandom(seed) {
  let s = seed >>> 0;
  return function next() {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}
