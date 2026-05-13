// Top-down SVG silhouettes of real naval vessels.
// All ships point RIGHT (bow = right edge). Phaser rotates them per heading.
// Encoded as data URIs so no external file dependency.

const enc = (svg: string) =>
  'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg)

// ─── Guided Missile Frigate (based on FREMM / Oliver Hazard Perry) ───────────
// 96×30 px, green military livery
const FRIGATE_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 30">
  <!-- Hull -->
  <path d="M93,15 L76,5 L10,6 L4,15 L10,24 L76,25 Z" fill="#1c3d1c" stroke="#00ff41" stroke-width="1.2"/>
  <!-- Deck plating lines -->
  <line x1="20" y1="10" x2="70" y2="10" stroke="#2a5a2a" stroke-width="0.6"/>
  <line x1="20" y1="20" x2="70" y2="20" stroke="#2a5a2a" stroke-width="0.6"/>
  <!-- Superstructure block (bridge) -->
  <rect x="36" y="9" width="22" height="12" fill="#2e6030" rx="2"/>
  <!-- Bridge windows -->
  <rect x="44" y="10" width="10" height="3" fill="#4aaa4a" rx="1" opacity="0.7"/>
  <!-- Combat mast (octagonal radar) -->
  <polygon points="47,7 50,7 51,9 50,11 47,11 46,9" fill="#3a8a3a"/>
  <!-- Harpoon missile launcher (amidships) -->
  <rect x="30" y="10" width="6" height="10" fill="#1a4a1a" rx="1"/>
  <rect x="31" y="8" width="4" height="3" fill="#2a6a2a"/>
  <!-- Mk 75 76mm gun (forecastle bow) -->
  <circle cx="81" cy="15" r="5" fill="#1a4a1a" stroke="#00cc33" stroke-width="0.8"/>
  <rect x="81" y="14" width="11" height="2" fill="#2a6a2a"/>
  <!-- Helicopter deck (stern) -->
  <rect x="7" y="10" width="14" height="10" fill="#112411" rx="1" stroke="#00aa22" stroke-width="0.5"/>
  <line x1="7"  y1="15" x2="21" y2="15" stroke="#00ff41" stroke-width="0.5" stroke-dasharray="2,2"/>
  <line x1="14" y1="10" x2="14" y2="20" stroke="#00ff41" stroke-width="0.5" stroke-dasharray="2,2"/>
  <!-- Wake -->
  <line x1="4" y1="15" x2="1" y2="12" stroke="#00ff41" stroke-width="0.4" opacity="0.3"/>
  <line x1="4" y1="15" x2="1" y2="18" stroke="#00ff41" stroke-width="0.4" opacity="0.3"/>
</svg>`

// ─── Nimitz-class Aircraft Carrier ───────────────────────────────────────────
// 140×50 px, large green, island on starboard (bottom of top-down view)
const CARRIER_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 140 50">
  <!-- Main hull -->
  <path d="M136,25 L118,10 L8,12 L4,25 L8,38 L118,40 Z" fill="#1a3a1a" stroke="#00ff41" stroke-width="1.5"/>
  <!-- Flight deck (wider, overhangs hull) -->
  <rect x="10" y="7" width="120" height="36" fill="#22482a" rx="3"/>
  <!-- Angled flight deck (port side, upper) -->
  <polygon points="40,7 100,7 118,16 98,24 40,24" fill="#1c3e24"/>
  <!-- Runway centerline -->
  <line x1="16" y1="14" x2="122" y2="14" stroke="#4aff4a" stroke-width="0.7" stroke-dasharray="8,4" opacity="0.5"/>
  <line x1="16" y1="36" x2="122" y2="36" stroke="#4aff4a" stroke-width="0.7" stroke-dasharray="8,4" opacity="0.5"/>
  <!-- Island superstructure (starboard = bottom in top view) -->
  <rect x="80" y="30" width="36" height="14" fill="#2e6030" rx="2" stroke="#00cc33" stroke-width="0.8"/>
  <!-- Radar mast on island -->
  <circle cx="106" cy="37" r="4" fill="#3a8a3a"/>
  <line x1="106" y1="30" x2="106" y2="26" stroke="#4aaa4a" stroke-width="1"/>
  <line x1="102" y1="27" x2="110" y2="27" stroke="#4aaa4a" stroke-width="1.5"/>
  <!-- Deck elevator outlines -->
  <rect x="20" y="8" width="14" height="10" fill="none" stroke="#3a7a3a" stroke-width="0.6"/>
  <rect x="110" y="10" width="12" height="10" fill="none" stroke="#3a7a3a" stroke-width="0.6"/>
  <!-- Hull outline -->
  <path d="M136,25 L118,10 L8,12 L4,25 L8,38 L118,40 Z" fill="none" stroke="#00ff41" stroke-width="1.5"/>
</svg>`

// ─── VLCC Supertanker ─────────────────────────────────────────────────────────
// 120×32 px, amber/gold livery
const TANKER_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 32">
  <!-- Main hull -->
  <path d="M116,16 L100,5 L8,7 L4,16 L8,25 L100,27 Z" fill="#3d2e00" stroke="#ffd700" stroke-width="1.3"/>
  <!-- Deck plating -->
  <rect x="10" y="9" width="94" height="14" fill="#4a3800" rx="1"/>
  <!-- Cargo tank sections (visible from above) -->
  <rect x="14" y="10" width="18" height="12" fill="#5a4800" rx="1" stroke="#8a7200" stroke-width="0.6"/>
  <rect x="34" y="10" width="18" height="12" fill="#5a4800" rx="1" stroke="#8a7200" stroke-width="0.6"/>
  <rect x="54" y="10" width="18" height="12" fill="#5a4800" rx="1" stroke="#8a7200" stroke-width="0.6"/>
  <rect x="74" y="10" width="16" height="12" fill="#5a4800" rx="1" stroke="#8a7200" stroke-width="0.6"/>
  <!-- Manifold pipeline (central axis) -->
  <line x1="14" y1="16" x2="92" y2="16" stroke="#a08020" stroke-width="2"/>
  <!-- Bridge house (stern left) -->
  <rect x="6" y="8" width="12" height="16" fill="#6a5000" rx="2" stroke="#ffd700" stroke-width="0.8"/>
  <rect x="8" y="6" width="8" height="5" fill="#7a6010" rx="1"/>
  <!-- Bow bulb hint -->
  <ellipse cx="104" cy="16" rx="6" ry="4" fill="#3d3000"/>
</svg>`

// ─── IRGCN Fast Attack Craft (based on Seraj / Peykaap class) ────────────────
// 44×16 px, red enemy livery, very sleek
const SPEEDBOAT_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 44 16">
  <!-- V-shaped planing hull -->
  <path d="M42,8 L32,2 L4,3 L2,8 L4,13 L32,14 Z" fill="#5c0a0a" stroke="#ff3a3a" stroke-width="1.2"/>
  <!-- Deck -->
  <polygon points="38,8 28,4 6,4.5 5,8 6,11.5 28,12 38,8" fill="#6e1010"/>
  <!-- Cockpit/bridge (forward) -->
  <rect x="22" y="5" width="10" height="6" fill="#8a1a1a" rx="1"/>
  <!-- Windscreen -->
  <line x1="22" y1="6" x2="32" y2="6" stroke="#ff6666" stroke-width="0.8" opacity="0.6"/>
  <!-- DShK or ZU-23 gun mount (bow) -->
  <circle cx="37" cy="8" r="3" fill="#4a0000" stroke="#cc2222" stroke-width="0.8"/>
  <rect x="37" y="7.2" width="5.5" height="1.6" fill="#cc2222"/>
  <!-- Outboard engines (stern) -->
  <rect x="3" y="4.5" width="3" height="3" fill="#7a1212" rx="0.5"/>
  <rect x="3" y="8.5" width="3" height="3" fill="#7a1212" rx="0.5"/>
  <!-- Wake -->
  <line x1="2" y1="8" x2="0" y2="5" stroke="#ff3a3a" stroke-width="0.5" opacity="0.4"/>
  <line x1="2" y1="8" x2="0" y2="11" stroke="#ff3a3a" stroke-width="0.5" opacity="0.4"/>
</svg>`

// ─── Moored Contact Mine ──────────────────────────────────────────────────────
// 28×28 px
const MINE_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 28 28">
  <!-- Mine sphere -->
  <circle cx="14" cy="14" r="11" fill="#6b2000" stroke="#ff6600" stroke-width="1.5"/>
  <circle cx="14" cy="14" r="8" fill="#7a2800" stroke="#ff4400" stroke-width="0.8"/>
  <!-- Horns (contact detonators) -->
  <line x1="14" y1="3"  x2="14" y2="0"  stroke="#ff6600" stroke-width="2" stroke-linecap="round"/>
  <line x1="14" y1="25" x2="14" y2="28" stroke="#ff6600" stroke-width="2" stroke-linecap="round"/>
  <line x1="3"  y1="14" x2="0"  y2="14" stroke="#ff6600" stroke-width="2" stroke-linecap="round"/>
  <line x1="25" y1="14" x2="28" y2="14" stroke="#ff6600" stroke-width="2" stroke-linecap="round"/>
  <line x1="6"  y1="6"  x2="4"  y2="4"  stroke="#ff6600" stroke-width="2" stroke-linecap="round"/>
  <line x1="22" y1="6"  x2="24" y2="4"  stroke="#ff6600" stroke-width="2" stroke-linecap="round"/>
  <line x1="6"  y1="22" x2="4"  y2="24" stroke="#ff6600" stroke-width="2" stroke-linecap="round"/>
  <line x1="22" y1="22" x2="24" y2="24" stroke="#ff6600" stroke-width="2" stroke-linecap="round"/>
  <!-- Mooring chain hint -->
  <line x1="14" y1="25" x2="14" y2="28" stroke="#885500" stroke-width="1" stroke-dasharray="2,1"/>
</svg>`

// ─── Anti-ship missile ───────────────────────────────────────────────────────
// 20×8 px
const MISSILE_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 8">
  <!-- Body -->
  <rect x="2" y="3" width="13" height="2" fill="#00cccc"/>
  <!-- Nose cone -->
  <polygon points="15,2 20,4 15,6" fill="#00ffff"/>
  <!-- Tail fins -->
  <polygon points="2,4 0,1 4,3" fill="#0088aa"/>
  <polygon points="2,4 0,7 4,5" fill="#0088aa"/>
  <!-- Engine glow -->
  <ellipse cx="2" cy="4" rx="2" ry="1.5" fill="#00ffff" opacity="0.7"/>
</svg>`

export const SHIP_SVGS = {
  frigate:    enc(FRIGATE_SVG),
  carrier:    enc(CARRIER_SVG),
  tanker:     enc(TANKER_SVG),
  speedboat:  enc(SPEEDBOAT_SVG),
  mine:       enc(MINE_SVG),
  missile:    enc(MISSILE_SVG),
}

// ─── Map tile config (CartoDB Dark — no auth required, CORS enabled) ──────────
// Zoom 9 tiles covering Strait of Hormuz: lon 54.7°E–58.5°E, lat 25.8°N–27.1°N
export const MAP_TILES = {
  zoom: 9,
  xFrom: 334, xTo: 338,   // 5 tiles wide  → 1280px
  yFrom: 216, yTo: 218,   // 3 tiles tall  → 768px
  tileSize: 256,
  // Offset to center the 1280×768 tile grid onto the 1200×700 canvas
  offsetX: 40,             // (1280-1200)/2
  offsetY: 34,             // (768-700)/2
  url: (z: number, x: number, y: number) =>
    `https://a.basemaps.cartocdn.com/dark_nolabels/${z}/${x}/${y}.png`,
}

// Channel (navigable water) in screen pixels after tile rendering.
// Based on actual Hormuz geography: Iran coast ~26.8°N, Oman coast ~25.9°N
export const CHANNEL = { top: 195, bottom: 530 }
