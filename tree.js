(function () {
// 트리 그림 · 오너먼트 그림 · 오너먼트 자리 계산
const ORNAMENTS = [
  { id: "red", label: "빨간 공" },
  { id: "blue", label: "파란 공" },
  { id: "gold", label: "금색 공" },
  { id: "star", label: "별" },
  { id: "bell", label: "종" },
  { id: "gift", label: "선물" },
  { id: "candy", label: "지팡이 사탕" },
  { id: "snowman", label: "눈사람" },
  { id: "letter", label: "편지봉투" },
];

const ball = (c, dark, band) => `
  <rect x="16" y="3" width="8" height="6" rx="1.5" fill="#d8b04a" stroke="#9c7a22" stroke-width=".8"/>
  <circle cx="20" cy="24" r="15" fill="${c}"/>
  <path d="M5.6 21 Q20 27 34.4 21 L34.9 25 Q20 31 5.1 25 Z" fill="${band}" opacity=".85"/>
  <circle cx="20" cy="24" r="15" fill="none" stroke="${dark}" stroke-width="1"/>
  <ellipse cx="14" cy="17" rx="4.5" ry="3" fill="#fff" opacity=".55" transform="rotate(-30 14 17)"/>`;

function starPoints(cx, cy, R, r) {
  const p = [];
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const rad = i % 2 ? r : R;
    p.push(`${(cx + rad * Math.cos(a)).toFixed(1)},${(cy + rad * Math.sin(a)).toFixed(1)}`);
  }
  return p.join(" ");
}

const SHAPES = {
  red: ball("#e0393e", "#8f1a1e", "#ffd36b"),
  blue: ball("#3f7be0", "#1f3f86", "#e8f1ff"),
  gold: ball("#f2c14e", "#a77a12", "#e0393e"),
  star: `<polygon points="${starPoints(20, 22, 17, 7.2)}" fill="#ffd84a" stroke="#c48a00" stroke-width="1.2" stroke-linejoin="round"/>
         <polygon points="${starPoints(20, 22, 8, 3.4)}" fill="#fff4b8"/>`,
  bell: `<path d="M20 7c-7.5 0-10.5 6.5-10.5 14v6l-4 5h29l-4-5v-6C30.5 13.5 27.5 7 20 7z" fill="#f2c14e" stroke="#a77a12" stroke-width="1"/>
         <circle cx="20" cy="34.5" r="3" fill="#a77a12"/>
         <path d="M14 6c-3-3-7-1-5 2 2 2 5 1 6-1M26 6c3-3 7-1 5 2-2 2-5 1-6-1" fill="#e0393e"/>
         <circle cx="20" cy="6" r="2.2" fill="#c42a2f"/>
         <path d="M13 16c1-3 3-5 5-5.5" stroke="#fff" stroke-width="1.6" fill="none" opacity=".6" stroke-linecap="round"/>`,
  gift: `<rect x="7" y="16" width="26" height="21" rx="2" fill="#2fa36b" stroke="#1b6b44" stroke-width="1"/>
         <rect x="5" y="12" width="30" height="6" rx="1.5" fill="#37b97a" stroke="#1b6b44" stroke-width="1"/>
         <rect x="17.5" y="12" width="5" height="25" fill="#e0393e"/>
         <path d="M20 12c-4-7-11-6-9-2 1 2 5 2 9 2zM20 12c4-7 11-6 9-2-1 2-5 2-9 2z" fill="#e0393e" stroke="#8f1a1e" stroke-width=".8"/>`,
  candy: `<path d="M15 37V15a6.5 6.5 0 0 1 13 0v3" stroke="#fff" stroke-width="7" fill="none" stroke-linecap="round"/>
          <path d="M15 37V15a6.5 6.5 0 0 1 13 0v3" stroke="#e0393e" stroke-width="7" fill="none" stroke-linecap="round" stroke-dasharray="3.5 3.5"/>`,
  snowman: `<circle cx="20" cy="28" r="10" fill="#fff" stroke="#b8c7dd" stroke-width="1"/>
            <circle cx="20" cy="14" r="7" fill="#fff" stroke="#b8c7dd" stroke-width="1"/>
            <rect x="14" y="4" width="12" height="2.5" rx="1" fill="#2b2b3a"/><rect x="16" y="-1" width="8" height="6" rx="1" fill="#2b2b3a"/>
            <circle cx="17.5" cy="13" r="1" fill="#2b2b3a"/><circle cx="22.5" cy="13" r="1" fill="#2b2b3a"/>
            <path d="M20 15l5 1.2-5 1z" fill="#f08a24"/>
            <path d="M13 20.5h14" stroke="#e0393e" stroke-width="2.6" stroke-linecap="round"/>
            <circle cx="20" cy="26" r="1" fill="#2b2b3a"/><circle cx="20" cy="30" r="1" fill="#2b2b3a"/>`,
  letter: `<rect x="4" y="11" width="32" height="22" rx="2.5" fill="#fff8e6" stroke="#c9a66b" stroke-width="1.2"/>
           <path d="M5 12.5l15 12 15-12" fill="none" stroke="#c9a66b" stroke-width="1.2"/>
           <path d="M20 27.5c-2.6-2-5-3.6-5-5.6a2.4 2.4 0 0 1 5-1 2.4 2.4 0 0 1 5 1c0 2-2.4 3.6-5 5.6z" fill="#e0393e"/>`,
};

function ornamentSVG(type) {
  const body = SHAPES[type] || SHAPES.red;
  return `<svg viewBox="0 -2 40 42" aria-hidden="true">${body}</svg>`;
}

/* ---------- 트리 ---------- */
// viewBox 0 0 400 500. 세 겹 잎(위가 앞쪽)
const TIERS = [
  { apex: 52, base: 190, hw: 90 },
  { apex: 120, base: 318, hw: 140 },
  { apex: 205, base: 448, hw: 186 },
];
const hwAt = (y) => Math.max(0, ...TIERS.map((t) => (y >= t.apex && y <= t.base ? (t.hw * (y - t.apex)) / (t.base - t.apex) : 0)));

function tierPath({ apex, base, hw }) {
  const L = 200 - hw, R = 200 + hw, n = 5, w = (R - L) / n;
  let d = `M200 ${apex} L${R} ${base}`;
  for (let i = n - 1; i >= 0; i--) {
    const x1 = L + w * i;
    d += ` Q${(x1 + w / 2).toFixed(1)} ${base - 16} ${x1.toFixed(1)} ${base}`;
  }
  return d + " Z";
}

function garland(y0, y1, idx) {
  const hw0 = hwAt(y0) * 0.95, hw1 = hwAt(y1) * 0.95;
  const x0 = 200 - hw0, x1 = 200 + hw1;
  const cx = 200, cy = (y0 + y1) / 2 + 26;
  let lights = "";
  for (let i = 1; i < 8; i++) {
    const t = i / 8;
    const x = (1 - t) * (1 - t) * x0 + 2 * (1 - t) * t * cx + t * t * x1;
    const y = (1 - t) * (1 - t) * y0 + 2 * (1 - t) * t * cy + t * t * y1;
    const col = ["#ffe27a", "#ff8a8a", "#9fd8ff", "#ffe27a"][(i + idx) % 4];
    lights += `<circle class="light" style="animation-delay:${((i * 0.37 + idx) % 2).toFixed(2)}s" cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="3.6" fill="${col}"/>`;
  }
  return `<path d="M${x0.toFixed(1)} ${y0} Q${cx} ${cy} ${x1.toFixed(1)} ${y1}" stroke="#f6e7b0" stroke-width="1.6" fill="none" opacity=".55"/>${lights}`;
}

function treeSVG() {
  const greens = [["#2f9a58", "#1f6e3e"], ["#2a8c50", "#1a6136"], ["#257f48", "#16552f"]];
  const tiers = TIERS.map((t, i) => ({ t, i })).reverse().map(({ t, i }) => `
    <path d="${tierPath(t)}" fill="url(#tg${i})" stroke="#14492a" stroke-width="2" stroke-linejoin="round"/>`).join("");
  const grads = greens.map(([a, b], i) => `
    <linearGradient id="tg${i}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient>`).join("");
  return `<svg class="tree-svg" viewBox="0 0 400 500" aria-hidden="true">
    <defs>${grads}
      <radialGradient id="glow"><stop offset="0" stop-color="#fff6c4" stop-opacity=".9"/><stop offset="1" stop-color="#fff6c4" stop-opacity="0"/></radialGradient>
    </defs>
    <ellipse cx="200" cy="486" rx="190" ry="13" fill="#eaf2ff" opacity=".9"/>
    <rect x="178" y="440" width="44" height="44" rx="4" fill="#7a4a2a"/>
    <rect x="178" y="440" width="44" height="10" fill="#5e3720"/>
    ${tiers}
    ${garland(150, 178, 0)}${garland(250, 296, 1)}${garland(350, 420, 2)}
    <circle cx="200" cy="40" r="34" fill="url(#glow)"/>
    <polygon class="top-star" points="${starPoints(200, 40, 24, 10)}" fill="#ffd84a" stroke="#c48a00" stroke-width="2" stroke-linejoin="round"/>
  </svg>`;
}

/* ---------- 오너먼트 자리 ---------- */
function rng(seed) {
  return () => {
    seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function shuffle(arr, r) {
  for (let i = arr.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [arr[i], arr[j]] = [arr[j], arr[i]]; }
  return arr;
}
function rowSlots(yStart, yEnd, rowGap, colGap, r) {
  const out = [];
  for (let y = yStart; y <= yEnd; y += rowGap) {
    const hw = hwAt(y) * 0.8 - 8;
    if (hw < 0) { out.push({ x: 200, y }); continue; }
    const n = Math.max(1, Math.floor((2 * hw) / colGap) + 1);
    const step = n > 1 ? (2 * hw) / (n - 1) : 0;
    for (let i = 0; i < n; i++) {
      const x = n > 1 ? 200 - hw + step * i : 200;
      out.push({ x: x + (r() - 0.5) * 8, y: y + (r() - 0.5) * 8 });
    }
  }
  return out;
}
let SLOTS = null;
function slots() {
  if (SLOTS) return SLOTS;
  const r = rng(2026);
  const main = shuffle(rowSlots(104, 432, 41, 52, r), r);
  const extra = shuffle(rowSlots(124, 412, 41, 52, r), r);
  SLOTS = [...main, ...extra];
  SLOTS.mainCount = main.length;
  return SLOTS;
}
/** 자리가 모자라면 기존 자리 근처에 살짝 겹쳐 놓아요. */
function slotAt(i) {
  const s = slots();
  if (i < s.length) return s[i];
  const base = s[i % s.length], k = Math.floor(i / s.length);
  return { x: base.x + 10 * k, y: base.y + 8 * k };
}

window.Tree = { ORNAMENTS, ornamentSVG, treeSVG, slotAt };
})();
