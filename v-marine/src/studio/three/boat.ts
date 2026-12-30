import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { Assembly, Solid, boxUV, type V2, type V3 } from "./kit";
import type { Mats } from "./materials";

/**
 * The Rise 60 itself. Geometry follows V-Marine's general arrangement and plan:
 * 18.3 m long, 6.5 m beam, 0.70 m draft. All numbers are drawing coordinates (see kit.ts).
 * Heights above the main deck are scaled from the renders, so treat them as visual, not for construction.
 */

/* ---------- hull lines: [X, offset from the demi-hull centre, Z] ---------- */
const CY = 2.155; // demi-hull centre line
const TIP: V3 = [18.15, -0.375, 2.0], B1: V3 = [17.3, -0.26, 0.34], B2: V3 = [17.86, -0.33, 0.72];
const LINES: Record<string, V3[]> = {
  keel: [[0, 0, 0.5], [1.35, 0, 0], [15.5, 0, 0], B1, B2, TIP],
  chineOut: [[0, 0.7, 0.66], [1.35, 0.8, 0.37], [15.5, 0.8, 0.37], B1, B2, TIP],
  chineIn: [[0, -0.7, 0.66], [1.35, -0.8, 0.37], [15.5, -0.8, 0.37], B1, B2, TIP],
  knuckleOut: [[0, 0.9, 0.9], [1.35, 1.0, 0.72], [15.5, 1.0, 0.72], B2, TIP],
  knuckleIn: [[0, -0.9, 0.9], [1.35, -1.0, 0.72], [15.5, -1.0, 0.72], B2, TIP],
  sheerOut: [[0, 1.05, 1.3], [0.6, 1.085, 1.6], [15.6, 1.09, 1.6], [18.06, -0.365, 1.6], TIP],
  sheerIn: [[0, -1.0, 1.3], [0.6, -1.085, 1.25], [15.5, -1.085, 1.25], TIP],
};
function at(line: string, x: number): V3 {
  const p = LINES[line];
  for (let i = 1; i < p.length; i++) if (x <= p[i][0]) {
    const a = p[i - 1], b = p[i], t = (x - a[0]) / (b[0] - a[0] || 1);
    return [x, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  }
  return p[p.length - 1];
}
const hullPoint = (line: string, x: number, s: number): V3 => { const p = at(line, x); return [p[0], s * (CY + p[1]), p[2]]; };
function strake(o: Solid, a: string, b: string, s: number) {
  const xs = [...new Set([0, 18.15, ...LINES[a].map((v) => v[0]), ...LINES[b].map((v) => v[0])])].sort((p, q) => p - q);
  for (let i = 1; i < xs.length; i++) o.quad(hullPoint(a, xs[i - 1], s), hullPoint(a, xs[i], s), hullPoint(b, xs[i], s), hullPoint(b, xs[i - 1], s));
}

const SIDES = [1, -1];
const DECK = 1.79, CEIL = 4.05;         // main deck floor, roof underside
const HOUSE = 2.53, AFT = 1.73, FWD = 14.82; // deckhouse half-width and ends
const TOP = 4.95;                        // flybridge coaming
const bulwarkY = (x: number) => (x < 15.6 ? 3.25 : 3.25 - (x - 15.6) * 0.5481);

export interface Boat {
  root: THREE.Group;
  hull: THREE.Group; house: THREE.Group; interior: THREE.Group; ceiling: THREE.Group;
  fly: THREE.Group; hardtop: THREE.Group; engines: THREE.Group; emblem: THREE.Group;
}

export function buildBoat(m: Mats, logo: THREE.Texture | null): Boat {
  const root = new THREE.Group();
  const add = <T extends THREE.Object3D>(o: T) => { root.add(o); return o; };

  const hull = add(hullGroup(m));
  const interior = add(interiorGroup(m));
  const house = add(houseGroup(m));
  const ceiling = add(ceilingGroup(m));
  const fly = add(flyGroup(m));
  const hardtop = add(hardtopGroup(m));
  const engines = add(engineGroup(m));

  const emblem = new THREE.Group();
  if (logo) {
    const mat = new THREE.MeshStandardMaterial({ map: logo, transparent: true, alphaTest: 0.35, roughness: 0.25, metalness: 0.6, color: "#fff", emissive: "#fff", emissiveMap: logo, emissiveIntensity: 0.15 });
    for (const s of SIDES) {
      const e = new THREE.Mesh(new THREE.PlaneGeometry(1.26, 1.0), mat);
      e.position.set(-1.6, 2.35, s * (HOUSE + 0.045));
      if (s < 0) e.rotation.y = Math.PI;
      emblem.add(e);
    }
  }
  add(emblem);
  return { root, hull, house, interior, ceiling, fly, hardtop, engines, emblem };
}

function hullGroup(m: Mats) {
  const a = new Assembly();
  const shell = a.of(m.hull), under = a.of(m.antifoul), deck = a.of(m.deck), steel = a.of(m.steel), dark = a.of(m.dark), glass = a.of(m.glassDark), accent = a.of(m.accent);

  for (const s of SIDES) {
    strake(shell, "knuckleOut", "sheerOut", s); strake(shell, "knuckleIn", "sheerIn", s);
    strake(under, "chineOut", "knuckleOut", s); strake(under, "keel", "chineOut", s);
    strake(under, "chineIn", "knuckleIn", s); strake(under, "keel", "chineIn", s);
    // transom
    shell.prism(["sheerOut", "knuckleOut", "chineOut", "keel", "chineIn", "knuckleIn", "sheerIn"].map((l) => { const p = at(l, 0); return [s * (CY + p[1]), p[2]] as V2; }), (q) => [-0.02, q[0], q[1]], (q) => [0.02, q[0], q[1]]);
    shell.quad(hullPoint("sheerOut", 0, s), hullPoint("sheerOut", 0.6, s), hullPoint("sheerIn", 0.6, s), hullPoint("sheerIn", 0, s));

    // bulwark with the dark glass cut-out amidships
    const cap = 2.58;
    const wall = (o: Solid, p: V2[]) => o.profile(p, s * 3.25, s * 3.17);
    wall(shell, [[0.12, 1.36], [0.3, 2.2], [0.75, cap], [4.7, cap], [5.45, 1.78], [5.45, 1.6], [0.6, 1.6]]);
    wall(shell, [[5.45, 1.6], [5.45, 1.78], [10.4, 1.78], [10.4, 1.6]]);
    wall(shell, [[10.4, 1.6], [10.4, 1.78], [11.1, cap], [15.6, cap], [15.6, 1.6]]);
    glass.profile([[4.72, cap - 0.01], [5.46, 1.79], [10.39, 1.79], [11.08, cap - 0.01]], s * 3.23, s * 3.2);
    for (const [p, q] of [[6.6, 7.2], [8.5, 7.9], [8.8, 9.4]]) dark.beam([p, s * 3.21, cap], [q, s * 3.21, 1.8], 0.05, 0.07);

    // bow bulwark following the taper, inner face included
    const q: V3[] = [[15.6, s * 3.25, 1.6], [18.06, s * (CY - 0.365), 1.6], [18.3, s * 1.77, 2.62], [15.6, s * 3.25, cap]];
    shell.tri(q[0], q[1], q[3]).tri(q[1], q[2], q[3]);
    const w = [q[3], q[2]].map((p): V3 => [p[0] - 0.05, p[1] - s * 0.09, p[2]]);
    shell.quad(q[3], q[2], w[1], w[0]).quad(w[0], w[1], [w[1][0], w[1][1], 1.77], [w[0][0], w[0][1], 1.77]);

    // graphite stem facet
    const yAt = (x: number, z: number) => {
      const u = at("knuckleOut", Math.min(x, 17.86)), o = at("sheerOut", Math.min(x, 18.06));
      const yu = CY + u[1], yo = CY + o[1];
      return z <= 1.6 ? yu + (yo - yu) * Math.max(0, (z - u[2]) / (o[2] - u[2] || 1)) : yo + ((bulwarkY(x) - yo) * (z - 1.6)) / 1.02;
    };
    const row = (k: number) => { const z = 0.78 + (k * 1.82) / 8, xa = 17.05 + (k * 1.2) / 8, xb = 17.88 + (k * 0.41) / 8; return [0, 1, 2].map((j): V3 => { const x = xa + ((xb - xa) * j) / 2; return [x + 0.012, s * (yAt(x, z) + 0.02), z]; }); };
    for (let k = 0; k < 8; k++) { const r0 = row(k), r1 = row(k + 1); for (let j = 0; j < 2; j++) accent.quad(r0[j], r0[j + 1], r1[j + 1], r1[j]); }

    // rub line, rails, side gate, fairleads
    accent.side(s, 0.5, 15.6, 3.25, 3.262, 1.6, 1.655);
    for (let x = 0.9; x < 15.5; x += 1.2) steel.box(x - 0.013, x + 0.013, s * 3.2 - 0.013, s * 3.2 + 0.013, cap, cap + 0.16);
    steel.beam([0.9, s * 3.2, cap + 0.16], [15.5, s * 3.2, cap + 0.16], 0.03, 0.03).beam([15.5, s * 3.2, cap + 0.16], [18.2, s * 1.78, cap + 0.19], 0.03, 0.03);
    for (const x of [15.9, 16.7, 17.5, 18.2]) steel.box(x - 0.013, x + 0.013, s * (bulwarkY(x) - 0.05) - 0.013, s * (bulwarkY(x) - 0.05) + 0.013, cap, cap + 0.18);
    for (const x of [2.1, 14.1]) dark.profile([[x - 0.15, 1.85], [x + 0.15, 1.85], [x + 0.11, 2.07], [x - 0.11, 2.07]], s * 3.25, s * 3.27);
  }
  // bow panel, anchor, bridge deck and centre nacelle
  shell.quad([18.15, -1.78, 2], [18.15, 1.78, 2], [18.3, 1.77, 2.62], [18.3, -1.77, 2.62]).quad([18.3, 1.77, 2.62], [18.3, -1.77, 2.62], [18.18, -1.7, 2.62], [18.18, 1.7, 2.62]).quad([18.18, -1.7, 2.62], [18.18, 1.7, 2.62], [18.1, 1.7, 1.75], [18.1, -1.7, 1.75]);
  dark.beam([18.27, -0.2, 2.06], [18.36, 0, 2.36], 0.07, 0.06).beam([18.36, 0, 2.36], [18.27, 0.2, 2.06], 0.07, 0.06);
  steel.beam([18.25, 0, 2.1], [18.4, 0, 2.62], 0.06, 0.06);
  shell.quad([0.6, -1.07, 1.25], [15.5, -1.07, 1.25], [15.5, 1.07, 1.25], [0.6, 1.07, 1.25]).quad([15.5, -1.07, 1.25], [18.15, -1.78, 2], [18.15, 1.78, 2], [15.5, 1.07, 1.25]);
  shell.quad([0.6, -1.07, 1.25], [0.6, 1.07, 1.25], [0.6, 1.07, 1.7], [0.6, -1.07, 1.7]);

  // decks: walkaround, foredeck, stern platform
  deck.box(0.6, AFT, -3.16, 3.16, 1.7, DECK);
  for (const s of SIDES) deck.side(s, AFT, FWD, HOUSE, 3.16, 1.7, DECK);
  deck.plan([[FWD, 3.16], [15.6, 3.16], [18.05, 1.76], [18.05, -1.76], [15.6, -3.16], [FWD, -3.16]], 1.7, DECK);
  deck.plan([[0.6, -2.0], [0.6, 2.0], [0.02, 1.45], [0.02, -1.45]], 1.66, 1.76);
  steel.beam([0.62, -0.95, DECK + 0.9], [0.62, -3.1, DECK + 0.9], 0.03, 0.03).beam([0.62, 0.95, DECK + 0.9], [0.62, 3.1, DECK + 0.9], 0.03, 0.03);
  for (const y of [-3.1, -2, -0.95, 0.95, 2, 3.1]) steel.box(0.605, 0.635, y - 0.015, y + 0.015, DECK, DECK + 0.9);
  return a.group("hull");
}

function interiorGroup(m: Mats) {
  const a = new Assembly();
  a.of(m.floor).box(AFT, FWD, -HOUSE, HOUSE, 1.7, DECK);
  const wall = a.of(m.wall), wood = a.of(m.wood), z = DECK, h = 2.95; // partitions stop low so the plan reads from above
  a.of(m.tile).box(6.66, 8.32, -1.36, 2.42, DECK, DECK + 0.012);
  // partitions: wood on the cabin side, following the arrangement drawing
  for (const x of [3.54, 6.55, 8.35]) wood.box(x, x + 0.08, -1.38, 2.42, z, h);
  wood.box(2.5, 5.7, -1.42, -1.36, z, h).box(6.55, 6.9, -1.42, -1.36, z, h).box(7.55, 9.05, -1.42, -1.36, z, h);
  wall.box(6.63, 8.35, 0.49, 0.56, z, h);
  // wardrobes
  a.of(m.gloss).box(3.66, 5.55, -1.33, -0.8, z, h - 0.02);
  wood.box(1.86, 2.45, 1.75, 2.4, z, h - 0.02);
  // bathrooms: WC, basin, shower
  const white = a.of(m.whiteGoods), dark = a.of(m.gloss), clear = a.of(m.clear);
  for (const [wc, basin, shower] of [[[0.65, 1.05], [1.65, 2.35], [0.6, 1.5]], [[-0.05, 0.35], [-1.3, -0.6], [-0.5, 0.45]]] as V2[][]) {
    white.box(6.95, 7.4, wc[0], wc[1], z, z + 0.42).box(6.68, 6.9, wc[0], wc[1], z, z + 0.85);
    wood.box(7.83, 8.33, basin[0], basin[1], z, z + 0.8);
    a.of(m.stone).box(7.8, 8.34, basin[0] - 0.03, basin[1] + 0.03, z + 0.8, z + 0.84);
    white.box(7.9, 8.25, basin[0] + 0.15, basin[1] - 0.15, z + 0.84, z + 0.95);
    clear.box(7.5, 7.52, shower[0], shower[1], z, h - 0.1);
  }
  // galley wall and bar
  wood.box(8.44, 9.04, -1.23, 1.46, z, z + 0.88).box(8.44, 8.84, -1.23, 1.46, z + 1.5, h).box(8.44, 9.1, 1.46, 2.42, z, h).box(8.44, 9.1, -1.36, -1.23, z, h);
  dark.box(8.44, 8.47, -1.23, 1.46, z + 0.92, z + 1.5).box(9.1, 9.115, 1.55, 2.0, z + 0.9, z + 1.35).box(8.55, 9.0, -0.75, -0.1, z + 0.92, z + 0.928);
  a.of(m.stone).box(8.42, 9.07, -1.23, 1.46, z + 0.88, z + 0.92).box(9.72, 10.42, -1.18, 1.7, z + 1.02, z + 1.07);
  a.of(m.whiteGoods).box(9.8, 10.3, -1.12, 1.64, z + 0.08, z + 1.02);
  a.of(m.glow).box(9.79, 10.31, -1.1, 1.62, z + 0.05, z + 0.08).box(8.46, 8.8, -1.2, 1.44, z + 1.485, z + 1.5);
  a.of(m.steel).beam([8.62, 0.7, z + 0.92], [8.62, 0.7, z + 1.2], 0.03, 0.03).beam([8.62, 0.7, z + 1.2], [8.8, 0.7, z + 1.2], 0.03, 0.03);
  a.of(m.rug).box(11.2, 14.45, -1.35, 1.95, DECK, DECK + 0.015);
  const g = a.group("interior");
  for (let i = 0; i < 4; i++) { const s = stool(m, m.leather); s.position.set(1.48, 1.09, -1.24 + i * 0.63); s.rotation.y = Math.PI / 2; g.add(s); }

  // stairs to the flybridge, across the stern
  const st = new Assembly();
  for (let i = 0; i < 11; i++) st.of(m.woodH).box(1.0, 1.66, 1.02 - i * 0.18, 1.26 - i * 0.18, 1.98 + i * 0.2, 2.03 + i * 0.2);
  for (const x of [0.98, 1.68]) st.of(m.dark).beam([x, 1.26, 1.8], [x, -0.92, 4.2], 0.04, 0.2);
  g.add(st.group("stairs"));
  return g;
}

/** Outside walls and glazing. The studio squashes this group to open the main deck from above. */
function houseGroup(m: Mats) {
  const a = new Assembly();
  const clad = a.of(m.cladding), glass = a.of(m.glass), dark = a.of(m.dark), white = a.of(m.top), wood = a.of(m.wood);
  const z0 = DECK, z1 = 4.12, zg = 3.87;
  for (const s of SIDES) {
    const windows: V2[] = s > 0 ? [[4.33, 6.13]] : [[2.19, 3.35], [4.33, 6.13]];
    let x = AFT;
    for (const [p, q] of [...windows, [9.19, 9.19] as V2]) {
      if (p > x) { clad.side(s, x, p, HOUSE - 0.06, HOUSE, z0, z1); wood.side(s, x, p, HOUSE - 0.075, HOUSE - 0.06, z0, z1); }
      if (q > p) clad.side(s, p, q, HOUSE - 0.06, HOUSE, zg, z1);
      x = q;
    }
    for (let k = AFT + 0.02; k < 9.15; k += 0.0746) { const w = windows.some((v) => k + 0.05 > v[0] && k < v[1]); clad.side(s, k, k + 0.045, HOUSE, HOUSE + 0.022, w ? zg : z0, z1); }
    clad.side(s, 9.19, FWD, HOUSE - 0.06, HOUSE, zg, z1);
    white.side(s, 14.5, FWD, HOUSE - 0.1, HOUSE + 0.02, z0, z1);
    const mull = [9.19, 10.49, 11.84, 13.19, 14.5];
    for (const [p, q] of [...windows, [9.19, 14.5] as V2]) {
      glass.side(s, p, q, HOUSE - 0.045, HOUSE - 0.025, z0 + 0.03, zg);
      dark.side(s, p, q, HOUSE - 0.06, HOUSE + 0.01, z0, z0 + 0.07).side(s, p, q, HOUSE - 0.06, HOUSE + 0.01, zg - 0.05, zg);
    }
    for (const k of [...windows.flat(), ...mull]) dark.side(s, k - 0.03, k + 0.03, HOUSE - 0.06, HOUSE + 0.012, z0, zg);
    white.side(s, 14.72, FWD, 2.12, HOUSE, z0, z1);
  }
  // sliding doors to the bow and to the stern
  clad.box(14.76, FWD, -HOUSE, HOUSE, zg, z1).box(AFT, 1.79, -HOUSE, HOUSE, zg, z1).box(AFT, 1.79, 1.45, HOUSE, z0, z1).box(AFT, 1.79, -HOUSE, -1.75, z0, z1);
  glass.box(14.78, 14.8, -2.12, 2.12, z0 + 0.02, zg).box(1.75, 1.78, -1.75, 1.45, z0 + 0.02, zg);
  for (let i = 0; i < 5; i++) dark.box(14.75, 14.83, -2.15 + i * 1.06, -2.09 + i * 1.06, z0, zg);
  for (const y of [-1.75, -0.68, 0.38, 1.45]) dark.box(1.72, 1.8, y - 0.03, y + 0.03, z0, zg);
  const g = a.group("house");
  // squash pivot: main deck level
  g.position.y = DECK - 0.7; g.children.forEach((c) => (c.position.y = -(DECK - 0.7)));
  return g;
}

function ceilingGroup(m: Mats) {
  const a = new Assembly();
  a.of(m.wall).box(1.8, 14.76, -2.46, 2.46, CEIL, CEIL + 0.03);
  a.of(m.gloss).box(9.6, 14.3, -1.7, 1.7, CEIL - 0.03, CEIL);
  a.of(m.woodH).box(9.3, 14.6, 1.7, 1.95, CEIL - 0.06, CEIL).box(9.3, 14.6, -1.95, -1.7, CEIL - 0.06, CEIL).box(9.3, 9.6, -1.7, 1.7, CEIL - 0.06, CEIL).box(14.3, 14.6, -1.7, 1.7, CEIL - 0.06, CEIL);
  for (const y of [-1.0, 0, 1.0]) a.of(m.glow).beam([9.7, y - 0.35, CEIL - 0.035], [14.2, y + 0.35, CEIL - 0.035], 0.025, 0.012);
  a.of(m.glow).box(1.95, 8.3, -2.0, -1.97, CEIL - 0.012, CEIL).box(4.0, 6.2, 0.4, 0.43, CEIL - 0.012, CEIL);
  // partitions run up to the ceiling when the boat is closed
  const w = a.of(m.wood), h0 = 2.95;
  for (const x of [3.54, 6.55, 8.35]) w.box(x, x + 0.08, -1.38, 2.42, h0, CEIL);
  w.box(2.5, 9.05, -1.42, -1.36, h0, CEIL).box(8.44, 8.84, -1.23, 1.46, h0, CEIL).box(8.44, 9.1, 1.46, 2.42, h0, CEIL);
  return a.group("ceiling", false);
}

function flyGroup(m: Mats) {
  const a = new Assembly();
  const top = a.of(m.top), accent = a.of(m.accent), deck = a.of(m.deck), steel = a.of(m.steel), glass = a.of(m.glassDark), dark = a.of(m.dark);
  // roof slab with the stair opening
  top.box(0.59, 0.96, -3.25, 3.25, 4.08, 4.2).box(0.96, 1.72, 1.3, 3.25, 4.08, 4.2).box(0.96, 1.72, -3.25, -0.9, 4.08, 4.2);
  top.plan([[1.72, 3.25], [14.4, 3.25], [16.7, 0.95], [16.7, -0.95], [14.4, -3.25], [1.72, -3.25]], 4.02, 4.2);
  deck.box(0.92, 0.96, -3.0, 3.0, 4.2, 4.225).box(0.96, 1.72, 1.3, 3.0, 4.2, 4.225).box(0.96, 1.72, -3.0, -0.9, 4.2, 4.225);
  deck.plan([[1.72, 3.0], [11.1, 3.0], [12.5, 1.18], [12.5, -1.18], [11.1, -3.0], [1.72, -3.0]], 4.2, 4.225);

  const cy = (s: number, z: number, o = 0) => s * (3.25 - (z - 4.2) * 0.16 - o);
  for (const s of SIDES) {
    const skin = (o: Solid, p: V2[], t = 0.08, i = 0) => o.prism(p, (q) => [q[0], cy(s, q[1], i), q[1]], (q) => [q[0], cy(s, q[1], i + t), q[1]]);
    skin(accent, [[0.6, 4.2], [0.78, TOP], [5.5, TOP], [5.95, 4.35], [5.95, 4.2]]);
    skin(accent, [[5.95, 4.2], [5.95, 4.35], [9.4, 4.35], [9.4, 4.2]]);
    skin(top, [[9.4, 4.2], [9.4, 4.35], [9.85, TOP], [11.2, TOP], [14.4, 4.2]]);
    skin(glass, [[5.52, TOP - 0.02], [5.96, 4.36], [9.39, 4.36], [9.83, TOP - 0.02]], 0.03, 0.02);
    for (const [p, q] of [[7.0, 6.6], [7.6, 8.0]]) dark.beam([p, cy(s, 4.9, 0.03), TOP], [q, cy(s, 4.35, 0.03), 4.35], 0.05, 0.05);
    for (let i = 0; i < 6; i++) { const z = 4.3 + i * 0.1; skin(steel, [[0.66 + i * 0.02, z], [2.35, z], [2.35, z + 0.04], [0.66 + i * 0.02, z + 0.04]], 0.03, -0.03); }
    for (let x = 1; x < 11.1; x += 1.4) steel.box(x - 0.013, x + 0.013, cy(s, TOP, 0.05) - 0.013, cy(s, TOP, 0.05) + 0.013, TOP, TOP + 0.17);
    steel.beam([1, cy(s, TOP, 0.05), TOP + 0.17], [11, cy(s, TOP, 0.05), TOP + 0.17], 0.03, 0.03);
    // faceted foredeck roof and wind deflector
    const T1: V3 = [11.2, cy(s, TOP), TOP], T2: V3 = [12.6, s * 1.22, TOP], E1: V3 = [14.4, s * 3.25, 4.2], E2: V3 = [16.7, s * 0.95, 4.2];
    top.tri(T1, T2, E1).tri(T2, E2, E1).tri(T2, [12.6, 0, TOP], E2).tri([12.6, 0, TOP], [16.7, 0, 4.2], E2).quad(T1, T2, [12.5, s * 1.18, 4.2], [11.1, s * 3.0, 4.2]).quad(T2, [12.6, 0, TOP], [12.5, 0, 4.2], [12.5, s * 1.18, 4.2]);
    dark.beam(T1, T2, 0.07, 0.03).beam(T2, [12.6, 0, TOP], 0.07, 0.03);
    glass.quad(T1, T2, [12.4, s * 1.12, TOP + 0.34], [10.95, s * 2.85, TOP + 0.34]).quad(T2, [12.6, 0, TOP], [12.4, 0, TOP + 0.34], [12.4, s * 1.12, TOP + 0.34]);
    dark.side(s, 10.7, 10.84, 1.52, 1.64, 4.22, 6.0);
    // lockers aft, side benches by the helm, sideboards
    top.side(s, 0.95, 3.3, 2.28, 3.02, 4.22, 4.85);
    top.side(s, 8.67, 10.9, 2.35, 2.95, 4.22, 4.58); a.of(m.marineVinyl).side(s, 8.69, 10.88, 2.37, 2.93, 4.58, 4.7).side(s, 8.69, 10.88, 2.84, 2.98, 4.7, 4.98);
  }
  top.quad([0.6, -3.25, 4.2], [0.6, 3.25, 4.2], [0.78, 3.13, TOP], [0.78, -3.13, TOP]).quad([0.78, 3.13, TOP], [0.78, -3.13, TOP], [0.9, -3.05, TOP], [0.9, 3.05, TOP]).quad([0.9, -3.05, TOP], [0.9, 3.05, TOP], [0.9, 3.05, 4.2], [0.9, -3.05, 4.2]);
  // helm: console forward, seat behind it, louvred screen aft of the seat
  top.box(11.35, 11.85, -0.95, 0.95, 4.22, 5.1); dark.quad([11.33, -0.9, 5.08], [11.33, 0.9, 5.08], [11.8, 0.9, 5.34], [11.8, -0.9, 5.34]).box(11.35, 11.8, -0.95, 0.95, 5.05, 5.1);
  a.of(m.screen).quad([11.37, -0.35, 5.125], [11.37, 0.35, 5.125], [11.7, 0.35, 5.305], [11.7, -0.35, 5.305]);
  dark.box(10.72, 10.78, -1.5, 1.5, 5.92, 6.0);
  for (let i = 0; i < 11; i++) { const y = -1.35 + i * 0.27; if (Math.abs(y) > 0.75) dark.box(10.72, 10.8, y - 0.05, y + 0.05, 4.22, 6.0); }
  const g = a.group("fly");
  const wheel = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.018, 8, 28), m.dark);
  wheel.position.set(2.12, 4.38, 0); wheel.rotation.y = Math.PI / 2; g.add(wheel);
  const seat = new THREE.Group();
  const cushion = softBox(m.marineVinyl, 0.55, 0.42, 1.3, 0.06), back = softBox(m.marineVinyl, 0.12, 0.5, 1.3, 0.05);
  cushion.position.set(0, 0.42, 0); back.position.set(-0.26, 0.8, 0); seat.add(cushion, back); seat.position.set(1.3, 3.53, 0); g.add(seat);
  return g;
}

function hardtopGroup(m: Mats) {
  const a = new Assembly(), accent = a.of(m.accent);
  const half: V2[] = [[4.75, 1.7], [5.35, 2.3], [10.6, 2.3], [11.4, 1.25]], inner: V2[] = [[5.3, 1.45], [5.6, 1.95], [10.4, 1.95], [11.0, 1.05]];
  const full = (p: V2[]): V2[] => [...p, ...p.slice().reverse().map((q): V2 => [q[0], -q[1]])];
  const A = full(half), B = full(inner);
  accent.plan(A, 6.0, 6.1).plan(B, 6.28, 6.32);
  for (let i = 0; i < 8; i++) { const j = (i + 1) % 8; accent.quad([...A[i], 6.1], [...A[j], 6.1], [...B[j], 6.3], [...B[i], 6.3]); }
  a.of(m.glow).box(5.6, 10.6, 1.5, 1.53, 5.985, 6.0).box(5.6, 10.6, -1.53, -1.5, 5.985, 6.0);
  a.of(m.navRed).box(11.0, 11.12, 1.5, 1.6, 6.1, 6.18); a.of(m.navGreen).box(11.0, 11.12, -1.6, -1.5, 6.1, 6.18);
  for (const s of SIDES) {
    // swept hardtop arch
    const p: V3[] = [[3.9, 2.95, TOP], [5.6, 2.95, TOP], [7.3, 2.12, 6.0], [5.5, 2.12, 6.0]].map((v) => [v[0], s * v[1], v[2]]);
    const q = p.map((v): V3 => [v[0], v[1] - s * 0.14, v[2]]);
    accent.quad(p[0], p[1], p[2], p[3]).quad(q[0], q[1], q[2], q[3]);
    for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; accent.quad(p[i], p[j], q[j], q[i]); }
  }
  return a.group("hardtop");
}

function engineGroup(m: Mats) {
  const g = new THREE.Group(); g.name = "engines";
  for (const s of SIDES) {
    const e = new THREE.Group();
    const cowl = softBox(m.whiteGoods, 0.92, 0.78, 0.46, 0.17); cowl.position.set(-0.42, 1.25, 0);
    const band = softBox(m.dark, 0.86, 0.12, 0.475, 0.05); band.position.set(-0.42, 1.0, 0);
    const leg = softBox(m.whiteGoods, 0.36, 1.35, 0.2, 0.07); leg.position.set(-0.38, 0.28, 0);
    const plate = softBox(m.dark, 0.7, 0.05, 0.32, 0.02); plate.position.set(-0.42, -0.08, 0);
    const gear = new THREE.Mesh(new THREE.CapsuleGeometry(0.09, 0.45, 6, 12), m.whiteGoods); gear.rotation.z = Math.PI / 2; gear.position.set(-0.42, -0.42, 0);
    const mount = softBox(m.dark, 0.25, 0.5, 0.4, 0.04); mount.position.set(0.02, 0.55, 0);
    const prop = new THREE.Group(); prop.name = "prop"; prop.position.set(-0.76, -0.42, 0);
    for (let i = 0; i < 3; i++) { const b = softBox(m.steel, 0.03, 0.26, 0.13, 0.012); b.position.y = 0.14; const h = new THREE.Group(); h.rotation.x = (i * Math.PI * 2) / 3; b.rotation.y = 0.5; h.add(b); prop.add(h); }
    e.add(cowl, band, leg, plate, gear, mount, prop);
    e.position.set(-9.3, 0, s * CY); g.add(e);
  }
  return g;
}

/* ---------- soft shapes shared with the furniture ---------- */

const cache = new Map<string, THREE.BufferGeometry>();
export function softBox(mat: THREE.Material, w: number, h: number, d: number, r = 0.05) {
  const key = [w, h, d, r].map((v) => v.toFixed(3)).join();
  let g = cache.get(key);
  if (!g) cache.set(key, (g = boxUV(new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2.01, h / 2.01, d / 2.01)))));
  const mesh = new THREE.Mesh(g, mat);
  mesh.castShadow = !mat.transparent; mesh.receiveShadow = true;
  return mesh;
}

/** Bar stool facing its local -z. */
export function stool(m: Mats, seatMat: THREE.Material, h = 0.68) {
  const g = new THREE.Group();
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.22, 0.025, 24), m.dark); base.position.y = 0.013;
  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, h, 10), m.dark); post.position.y = h / 2;
  const seat = softBox(seatMat, 0.42, 0.09, 0.4, 0.04); seat.position.y = h;
  const back = softBox(seatMat, 0.44, 0.3, 0.07, 0.035); back.position.set(0, h + 0.2, 0.19); back.rotation.x = 0.12;
  for (const x of [-0.2, 0.2]) { const arm = softBox(seatMat, 0.05, 0.18, 0.3, 0.025); arm.position.set(x, h + 0.12, 0.06); g.add(arm); }
  g.add(base, post, seat, back);
  g.traverse((o) => { o.castShadow = true; });
  return g;
}
