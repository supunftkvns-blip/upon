import * as THREE from "three";
import { swatch, type Build, type FinishKey } from "../catalog";

/** Small seeded noise, so textures look the same on every visit. */
function rng(seed: number) { return () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646; }

function canvas(w: number, h: number, draw: (c: CanvasRenderingContext2D, r: () => number) => void, metres: V, seed = 7, color = true) {
  const el = document.createElement("canvas");
  el.width = w; el.height = h;
  draw(el.getContext("2d")!, rng(seed));
  const t = new THREE.CanvasTexture(el);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(1 / metres[0], 1 / metres[1]);
  t.anisotropy = 8;
  if (color) t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
type V = [number, number];

/* Textures are near-white so that the finish colour tints them. */
function woodGrain(c: CanvasRenderingContext2D, r: () => number) {
  const { width: w, height: h } = c.canvas;
  c.fillStyle = "#f2f2f2"; c.fillRect(0, 0, w, h);
  for (let i = 0; i < 260; i++) {
    const x = r() * w, a = 0.05 + r() * 0.2;
    c.strokeStyle = `rgba(${r() > 0.35 ? "40,22,10" : "255,240,220"},${a})`;
    c.lineWidth = 0.5 + r() * 2.6;
    c.beginPath(); c.moveTo(x, 0);
    c.bezierCurveTo(x + (r() - 0.5) * 26, h * 0.33, x + (r() - 0.5) * 26, h * 0.66, x, h); c.stroke();
  }
}
function planks(c: CanvasRenderingContext2D, r: () => number) {
  const { width: w, height: h } = c.canvas, n = 8, s = h / n;
  for (let i = 0; i < n; i++) {
    const g = 222 + r() * 32;
    c.fillStyle = `rgb(${g},${g},${g})`; c.fillRect(0, i * s, w, s);
    for (let k = 0; k < 26; k++) { c.fillStyle = `rgba(30,20,10,${r() * 0.1})`; c.fillRect(0, i * s + r() * s, w, 1 + r()); }
    c.fillStyle = "rgba(20,20,20,.85)"; c.fillRect(0, i * s, w, s * 0.1);
  }
}
function herringbone(c: CanvasRenderingContext2D, r: () => number) {
  const S = c.canvas.width, u = S / 8;
  c.fillStyle = "#7a5b3d"; c.fillRect(0, 0, S, S);
  for (let row = -8; row < 16; row++) for (let k = -4; k < 8; k++) {
    for (const turn of [0, 1]) {
      const x = k * 4 * u + row * u + (turn ? 2 * u : 0), y = row * u + (turn ? -u : 0);
      const l = 50 + r() * 7;
      c.fillStyle = `hsl(${28 + r() * 3},${34 + r() * 5}%,${l}%)`;
      c.fillRect(x + 1, y + 1, (turn ? u : 2 * u) - 2, (turn ? 2 * u : u) - 2);
    }
  }
}
function weave(c: CanvasRenderingContext2D, r: () => number) {
  const S = c.canvas.width;
  c.fillStyle = "#ececec"; c.fillRect(0, 0, S, S);
  for (let i = 0; i < 9000; i++) { const g = r() > 0.5 ? 255 : 150; c.fillStyle = `rgba(${g},${g},${g},.2)`; c.fillRect(r() * S, r() * S, 1 + r() * 4, 1 + r() * 2); }
}
function rug(c: CanvasRenderingContext2D, r: () => number) {
  const S = c.canvas.width;
  c.fillStyle = "#d8d1c6"; c.fillRect(0, 0, S, S);
  for (let y = 0; y < S; y += 5) for (let x = 0; x < S; x += 14) { const g = 160 + r() * 80; c.fillStyle = `rgba(${g},${g - 6},${g - 16},.6)`; c.fillRect(x + r() * 8, y, 8 + r() * 10, 3); }
}
function stone(c: CanvasRenderingContext2D, r: () => number) {
  const S = c.canvas.width;
  c.fillStyle = "#fafafa"; c.fillRect(0, 0, S, S);
  for (let i = 0; i < 16; i++) {
    c.strokeStyle = `rgba(110,110,118,${0.06 + r() * 0.2})`; c.lineWidth = 0.6 + r() * 3;
    let x = r() * S, y = 0; c.beginPath(); c.moveTo(x, y);
    while (y < S) { x += (r() - 0.35) * 46; y += 12 + r() * 26; c.lineTo(x, y); } c.stroke();
  }
}
function halo(c: CanvasRenderingContext2D) {
  const g = c.createRadialGradient(64, 64, 2, 64, 64, 64);
  g.addColorStop(0, "#fff"); g.addColorStop(0.35, "#7a7a7a"); g.addColorStop(1, "#000");
  c.fillStyle = g; c.fillRect(0, 0, 128, 128);
}
function solarCells(c: CanvasRenderingContext2D) {
  const S = c.canvas.width, n = 6, s = S / n;
  c.fillStyle = "#c9d2dc"; c.fillRect(0, 0, S, S);
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
    c.fillStyle = "#101c38"; c.fillRect(i * s + 1.2, j * s + 1.2, s - 2.4, s - 2.4);
    c.fillStyle = "rgba(160,180,210,.28)"; for (let k = 1; k < 4; k++) c.fillRect(i * s + (k * s) / 4, j * s + 1, 1, s - 2);
  }
}

export type Mats = ReturnType<typeof createMaterials>;

export function createMaterials() {
  const grain = canvas(512, 1024, woodGrain, [0.8, 1.6]);
  const grainH = grain.clone(); grainH.rotation = Math.PI / 2;
  const cloth = canvas(256, 256, weave, [0.35, 0.35]);
  const clothBump = canvas(256, 256, weave, [0.35, 0.35], 7, false);
  const std = (o: THREE.MeshStandardMaterialParameters) => new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, ...o });
  const glass = (color: string, opacity: number) => new THREE.MeshPhysicalMaterial({ color, transparent: true, opacity, roughness: 0.04, metalness: 0, envMapIntensity: 1.5, side: THREE.DoubleSide, depthWrite: false });

  return {
    /* coloured by the client */
    hull: new THREE.MeshPhysicalMaterial({ color: "#fff", roughness: 0.32, clearcoat: 0.7, clearcoatRoughness: 0.12, side: THREE.DoubleSide }),
    top: new THREE.MeshPhysicalMaterial({ color: "#fff", roughness: 0.4, clearcoat: 0.5, clearcoatRoughness: 0.2, side: THREE.DoubleSide }),
    accent: std({ roughness: 0.38, metalness: 0.25 }),
    cladding: std({ roughness: 0.72, map: grain }),
    deck: std({ roughness: 0.82, map: canvas(512, 512, planks, [2, 0.8]) }),
    wood: std({ roughness: 0.42, map: grain }),
    woodH: std({ roughness: 0.4, map: grainH }),
    fabric: std({ roughness: 0.95, map: cloth, bumpMap: clothBump, bumpScale: 0.6 }),
    stone: new THREE.MeshPhysicalMaterial({ roughness: 0.16, clearcoat: 0.5, map: canvas(512, 512, stone, [1.6, 1.6]), side: THREE.DoubleSide }),
    /* fixed */
    marineVinyl: std({ color: "#ddd5c6", roughness: 0.7, bumpMap: clothBump, bumpScale: 0.2 }),
    pillow: std({ color: "#ece6db", roughness: 0.95, map: cloth }),
    linen: std({ color: "#f1eee8", roughness: 0.96, map: cloth }),
    antifoul: std({ color: "#0c131a", roughness: 0.8 }),
    dark: std({ color: "#14181b", roughness: 0.45, metalness: 0.3 }),
    gloss: new THREE.MeshPhysicalMaterial({ color: "#0b0d0f", roughness: 0.08, clearcoat: 1, side: THREE.DoubleSide }),
    steel: std({ color: "#dfe1e2", roughness: 0.3, metalness: 0.65 }),
    whiteGoods: std({ color: "#f4f4f2", roughness: 0.3 }),
    wall: std({ color: "#e9e3d8", roughness: 0.85 }),
    floor: std({ roughness: 0.5, map: canvas(512, 512, herringbone, [0.96, 0.96]) }),
    tile: std({ color: "#b9b3a9", roughness: 0.55 }),
    rug: std({ roughness: 1, map: canvas(512, 512, rug, [1.4, 1.4]) }),
    glass: glass("#0f1a1e", 0.42),
    glassDark: glass("#0a1114", 0.78),
    clear: glass("#cfe6e6", 0.28),
    solar: new THREE.MeshPhysicalMaterial({ roughness: 0.14, clearcoat: 1, map: canvas(384, 384, solarCells, [1, 1]), side: THREE.DoubleSide }),
    pool: new THREE.MeshPhysicalMaterial({ color: "#3fb9b4", roughness: 0.05, clearcoat: 1, emissive: "#0f6d6c", emissiveIntensity: 0.35 }),
    screen: std({ color: "#07090b", roughness: 0.12, emissive: "#1d5862", emissiveIntensity: 0.25 }),
    leather: std({ color: "#a4643a", roughness: 0.55 }),
    glow: std({ color: "#fff3dc", emissive: "#ffdfae", emissiveIntensity: 0.6 }),
    navRed: std({ color: "#7d1111", emissive: "#ff2b1c", emissiveIntensity: 1 }),
    navGreen: std({ color: "#0c5a2a", emissive: "#1aff70", emissiveIntensity: 1 }),
    beam: new THREE.MeshBasicMaterial({ color: "#8ffcf0", map: canvas(128, 128, halo, [1, 1]), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }),
    toyRed: std({ color: "#d2452f", roughness: 0.4 }),
    toyBlue: std({ color: "#1f86a5", roughness: 0.4 }),
    rubber: std({ color: "#2a2e30", roughness: 0.9 }),
  };
}

const KEYS: FinishKey[] = ["hull", "accent", "cladding", "deck", "wood", "fabric", "stone"];

export function applyFinish(m: Mats, b: Build) {
  for (const k of KEYS) m[k].color.set(swatch(k, b.finish[k]).hex);
  m.woodH.color.copy(m.wood.color);
  m.top.color.copy(m.hull.color);
}
