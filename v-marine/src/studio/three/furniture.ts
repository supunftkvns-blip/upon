import * as THREE from "three";
import type { Zone } from "../catalog";
import { softBox, stool } from "./boat";
import type { Mats } from "./materials";

/**
 * Every item is built around its zone's centre: x is width, y is up, and the item's back is at -z.
 * Real-world sizes in metres.
 */
type Build = (m: Mats, z: Zone) => THREE.Object3D[];

const put = <T extends THREE.Object3D>(o: T, x: number, y: number, z: number, ry = 0): T => { o.position.set(x, y, z); o.rotation.y = ry; return o; };
const group = (...o: THREE.Object3D[]) => { const g = new THREE.Group(); g.add(...o); return g; };
const cyl = (mat: THREE.Material, r: number, h: number, r2 = r, seg = 32) => { const c = new THREE.Mesh(new THREE.CylinderGeometry(r2, r, h, seg), mat); c.castShadow = !mat.transparent; c.receiveShadow = true; return c; };
const outdoor = (z: Zone) => z.deck === "fly" || ["bow", "aft-port", "aft-stbd"].includes(z.id);

/** A run of seat modules along x, with its back at -z. */
function sofa(mat: THREE.Material, w: number, d: number, n: number, opt: { back?: boolean; arms?: "both" | "left" | "right" | "none"; h?: number; pillow?: THREE.Material } = {}) {
  const { back = true, arms = "none", h = 0.42, pillow } = opt;
  const g = new THREE.Group(), s = w / n;
  g.add(put(softBox(mat, w, h * 0.5, d, 0.03), 0, h * 0.28 + 0.04, 0));
  for (let i = 0; i < n; i++) {
    const x = -w / 2 + s * (i + 0.5);
    g.add(put(softBox(mat, s - 0.012, h * 0.48, d - (back ? 0.2 : 0.02), 0.07), x, h * 0.78, back ? 0.1 : 0));
    if (back) g.add(put(softBox(mat, s - 0.012, 0.44, 0.24, 0.09), x, h + 0.2, -d / 2 + 0.13));
    if (back && pillow && i % 2 === 0) { const p = softBox(pillow, 0.44, 0.4, 0.15, 0.07); put(p, x + 0.08, h + 0.22, -d / 2 + 0.33); p.rotation.x = -0.28; p.rotation.z = 0.06; g.add(p); }
  }
  for (const side of [-1, 1]) if (arms === "both" || arms === (side < 0 ? "left" : "right")) g.add(put(softBox(mat, 0.2, h + 0.18, d, 0.07), side * (w / 2 - 0.1), (h + 0.18) / 2 + 0.03, 0));
  return g;
}

function chair(m: Mats, mat: THREE.Material) {
  const g = group(put(softBox(mat, 0.46, 0.09, 0.46, 0.04), 0, 0.46, 0), put(softBox(mat, 0.46, 0.4, 0.07, 0.035), 0, 0.72, -0.2));
  for (const x of [-0.19, 0.19]) for (const z of [-0.19, 0.19]) g.add(put(cyl(m.dark, 0.012, 0.43, 0.016, 8), x, 0.215, z));
  return g;
}

function lounger(m: Mats) {
  const back = softBox(m.marineVinyl, 0.66, 0.1, 0.72, 0.045); back.position.set(0, 0.5, -0.55); back.rotation.x = 0.62;
  const roll = softBox(m.fabric, 0.46, 0.12, 0.2, 0.06); roll.position.set(0, 0.78, -0.72); roll.rotation.x = 0.62;
  return group(put(softBox(m.wood, 0.7, 0.07, 1.68, 0.02), 0, 0.22, 0), put(softBox(m.marineVinyl, 0.66, 0.1, 1.12, 0.045), 0, 0.31, 0.27), back, roll,
    put(softBox(m.dark, 0.6, 0.18, 0.06, 0.01), 0, 0.1, -0.6), put(softBox(m.dark, 0.6, 0.18, 0.06, 0.01), 0, 0.1, 0.65));
}

function ottoman(mat: THREE.Material, r = 0.36) {
  const pts = [[0, 0.03], [r - 0.04, 0.03], [r, 0.08], [r, 0.32], [r - 0.03, 0.38], [r - 0.09, 0.4], [0, 0.4]].map(([x, y]) => new THREE.Vector2(x, y));
  const o = new THREE.Mesh(new THREE.LatheGeometry(pts, 40), mat); o.castShadow = o.receiveShadow = true;
  return o;
}

function bed(m: Mats, w: number, l: number) {
  const g = group(put(softBox(m.woodH, w + 0.06, 0.24, l, 0.03), 0, 0.14, 0), put(softBox(m.linen, w, 0.24, l - 0.04, 0.09), 0, 0.38, 0.01));
  g.add(put(softBox(m.fabric, w + 0.03, 0.05, l * 0.36, 0.024), 0, 0.505, l * 0.26));
  const n = w > 1.2 ? 2 : 1;
  for (let i = 0; i < n; i++) {
    const x = n === 1 ? 0 : (i - 0.5) * w * 0.48;
    const p = softBox(m.linen, Math.min(0.64, w * 0.8), 0.15, 0.4, 0.07); p.position.set(x, 0.58, -l / 2 + 0.26); p.rotation.x = 0.25; g.add(p);
    const c = softBox(m.fabric, 0.4, 0.13, 0.3, 0.06); c.position.set(x, 0.63, -l / 2 + 0.46); c.rotation.x = 0.7; g.add(c);
  }
  return g;
}

const lamp = (m: Mats) => group(put(cyl(m.stone, 0.06, 0.12, 0.05), 0, 0.06, 0), put(new THREE.Mesh(new THREE.SphereGeometry(0.1, 20, 14), m.glow), 0, 0.2, 0));

const ITEMS: Record<string, Build> = {
  "sofa-u": (m) => [
    put(sofa(m.fabric, 3.3, 0.92, 5, { arms: "both", pillow: m.pillow }), 0, 0, -0.55),
    put(sofa(m.fabric, 0.78, 0.8, 1, { back: false }), -1.16, 0, 0.31), put(sofa(m.fabric, 0.78, 0.8, 1, { back: false }), 1.16, 0, 0.31),
  ],
  "sofa-long": (m) => [put(sofa(m.fabric, 2.8, 0.9, 4, { arms: "both", pillow: m.pillow }), 0, 0, -0.05)],
  majlis: (m, z) => {
    const mat = outdoor(z) ? m.marineVinyl : m.fabric, w = z.size[0], d = z.size[1];
    const run = (len: number) => {
      const g = group(put(softBox(m.wood, len, 0.08, 0.78, 0.02), 0, 0.05, 0), put(softBox(mat, len, 0.2, 0.76, 0.06), 0, 0.19, 0));
      const n = Math.round(len / 0.75);
      for (let i = 0; i < n; i++) g.add(put(softBox(mat, len / n - 0.03, 0.4, 0.17, 0.08), -len / 2 + (len / n) * (i + 0.5), 0.48, -0.3));
      for (let i = 1; i < n; i += 2) g.add(put(softBox(m.pillow, 0.24, 0.2, 0.5, 0.09), -len / 2 + (len / n) * i, 0.39, 0));
      return g;
    };
    const rug = softBox(m.rug, w * 0.6, 0.02, d * 0.5, 0.008);
    return [put(run(w), 0, 0, -d / 2 + 0.4), put(run(d - 0.82), -w / 2 + 0.4, 0, 0.4, Math.PI / 2), put(run(d - 0.82), w / 2 - 0.4, 0, 0.4, -Math.PI / 2),
      put(rug, 0, 0.02, 0.42), put(cyl(m.wood, 0.34, 0.05), 0, 0.26, 0.34), put(cyl(m.dark, 0.1, 0.24, 0.05), 0, 0.12, 0.34),
      put(cyl(m.steel, 0.05, 0.14, 0.03), 0.08, 0.35, 0.3), put(cyl(m.whiteGoods, 0.028, 0.045, 0.036), -0.1, 0.305, 0.4), put(cyl(m.whiteGoods, 0.028, 0.045, 0.036), -0.02, 0.305, 0.47)];
  },
  dining: (m, z) => {
    const mat = outdoor(z) ? m.marineVinyl : m.leather, w = Math.min(2.1, z.size[0] - 0.8);
    const out: THREE.Object3D[] = [put(softBox(m.woodH, w, 0.05, 0.86, 0.02), 0, 0.745, 0), put(softBox(m.dark, w * 0.5, 0.03, 0.5, 0.01), 0, 0.02, 0), put(softBox(m.dark, 0.12, 0.7, 0.3, 0.02), -w * 0.2, 0.37, 0), put(softBox(m.dark, 0.12, 0.7, 0.3, 0.02), w * 0.2, 0.37, 0)];
    for (const x of [-w * 0.33, 0, w * 0.33]) {
      out.push(put(chair(m, mat), x, 0, -0.6), put(chair(m, mat), x, 0, 0.6, Math.PI));
      for (const zz of [-0.27, 0.27]) out.push(put(cyl(m.whiteGoods, 0.1, 0.012, 0.12), x, 0.777, zz));
    }
    out.push(put(cyl(m.clear, 0.05, 0.2, 0.06), 0, 0.87, 0));
    return out;
  },
  media: (m) => [
    put(softBox(m.woodH, 2.7, 0.42, 0.42, 0.02), 0, 0.31, -0.27), put(softBox(m.stone, 2.74, 0.03, 0.45, 0.01), 0, 0.535, -0.27),
    put(softBox(m.wood, 2.0, 1.3, 0.06, 0.01), 0, 1.2, -0.44), put(softBox(m.gloss, 1.66, 0.95, 0.045, 0.012), 0, 1.24, -0.39), put(softBox(m.screen, 1.61, 0.9, 0.01, 0.004), 0, 1.24, -0.363),
    put(softBox(m.glow, 1.9, 0.02, 0.03, 0.005), 0, 0.57, -0.42), put(lamp(m), 1.15, 0.55, -0.25),
  ],
  desk: (m, z) => {
    const w = Math.min(1.7, z.size[0] - 0.2);
    return [put(softBox(m.woodH, w, 0.05, 0.6, 0.015), 0, 0.74, -0.12), put(softBox(m.woodH, 0.4, 0.6, 0.54, 0.015), w / 2 - 0.24, 0.41, -0.12), put(softBox(m.dark, 0.04, 0.72, 0.54, 0.01), -w / 2 + 0.05, 0.36, -0.12),
      put(softBox(m.gloss, 0.62, 0.36, 0.02, 0.008), -0.05, 1.02, -0.3), put(softBox(m.screen, 0.59, 0.33, 0.005, 0.002), -0.05, 1.02, -0.287), put(softBox(m.dark, 0.05, 0.12, 0.04, 0.01), -0.05, 0.82, -0.31), put(lamp(m), w / 2 - 0.2, 0.765, -0.2), put(chair(m, m.leather), -0.05, 0, 0.42, Math.PI)];
  },
  "table-wood": (m) => [put(softBox(m.woodH, 1.05, 0.07, 0.66, 0.02), 0, 0.36, 0), put(softBox(m.dark, 0.8, 0.3, 0.42, 0.02), 0, 0.17, 0), put(softBox(m.stone, 0.42, 0.02, 0.28, 0.008), 0.2, 0.405, 0), put(cyl(m.glow, 0.04, 0.08), 0.12, 0.455, 0.02), put(softBox(m.linen, 0.26, 0.05, 0.2, 0.01), -0.26, 0.42, 0.04)],
  "table-glass": (m) => [put(softBox(m.clear, 1.3, 0.02, 0.66, 0.006), 0, 0.38, 0), put(softBox(m.clear, 0.02, 0.38, 0.66, 0.006), -0.64, 0.19, 0), put(softBox(m.clear, 0.02, 0.38, 0.66, 0.006), 0.64, 0.19, 0), put(softBox(m.dark, 0.44, 0.03, 0.3, 0.012), -0.2, 0.405, 0), put(cyl(m.glow, 0.04, 0.09), -0.2, 0.46, 0)],
  ottomans: (m) => [put(ottoman(m.leather), -0.42, 0, -0.06), put(ottoman(m.fabric, 0.31), 0.36, 0, 0.12)],
  "bed-queen": (m) => {
    const out: THREE.Object3D[] = [put(bed(m, 1.55, 2.0), 0.0, 0, 0.12)];
    for (let i = 0; i < 4; i++) out.push(put(softBox(m.fabric, 0.56, 1.0, 0.08, 0.03), -0.86 + i * 0.575, 0.62, -0.93));
    for (const x of [-1.02, 1.02]) out.push(put(softBox(m.woodH, 0.4, 0.34, 0.4, 0.02), x, 0.25, -0.7), put(lamp(m), x, 0.42, -0.7));
    return out;
  },
  "bed-twin": (m) => [put(bed(m, 0.86, 1.95), -0.7, 0, 0.12), put(bed(m, 0.86, 1.95), 0.7, 0, 0.12), put(softBox(m.fabric, 2.3, 0.95, 0.08, 0.03), 0, 0.6, -0.93), put(softBox(m.woodH, 0.4, 0.4, 0.38, 0.02), 0, 0.26, -0.68), put(lamp(m), 0, 0.46, -0.68)],
  office: (m) => [
    put(softBox(m.woodH, 1.7, 0.05, 0.72, 0.015), 0, 0.74, -0.05), put(softBox(m.gloss, 1.4, 0.55, 0.03, 0.01), 0, 0.44, 0.2), put(softBox(m.dark, 0.05, 0.72, 0.66, 0.01), -0.78, 0.36, -0.05), put(softBox(m.dark, 0.05, 0.72, 0.66, 0.01), 0.78, 0.36, -0.05),
    put(softBox(m.gloss, 0.6, 0.36, 0.02, 0.008), 0.1, 1.0, 0.1), put(softBox(m.dark, 0.05, 0.12, 0.04, 0.01), 0.1, 0.82, 0.1), put(lamp(m), -0.62, 0.765, -0.05), put(chair(m, m.leather), 0, 0, -0.6),
    put(chair(m, m.fabric), -0.42, 0, 0.72, Math.PI), put(chair(m, m.fabric), 0.42, 0, 0.72, Math.PI), put(softBox(m.wood, 2.2, 1.5, 0.26, 0.02), 0, 0.75, -0.92),
  ],
  berth: (m) => [put(bed(m, 1.9, 0.8), 0, 0, 0)].map((b) => { b.clear(); b.add(put(bed(m, 0.8, 1.9), 0, 0, 0, Math.PI / 2)); return b; }),
  bunks: (m) => {
    const out: THREE.Object3D[] = [];
    for (const y of [0, 0.98]) out.push(put(bed(m, 0.8, 1.9), 0, y, 0, Math.PI / 2), put(softBox(m.woodH, 1.9, 0.14, 0.04, 0.015), 0, y + 0.56, 0.42));
    for (const x of [-0.98, 0.98]) out.push(put(softBox(m.wood, 0.05, 1.7, 0.84, 0.015), x, 0.85, 0));
    for (let i = 0; i < 4; i++) out.push(put(softBox(m.steel, 0.34, 0.03, 0.03, 0.012), 0.72, 0.35 + i * 0.27, 0.46));
    return out;
  },
  /* Bow items use the cockpit's tapered outline. Local -z is the bow, x is athwartships. */
  "bow-lounge": (m) => {
    const out: THREE.Object3D[] = [put(softBox(m.woodH, 0.95, 0.05, 0.8, 0.02), 0, 0.5, 0.15), put(cyl(m.steel, 0.05, 0.48), 0, 0.25, 0.15), put(softBox(m.whiteGoods, 0.62, 0.42, 0.8, 0.04), 0, 0.22, -0.85)];
    for (const s of [-1, 1]) {
      const run = sofa(m.marineVinyl, 2.05, 0.66, 3, { pillow: m.fabric }); put(run, s * 1.86, 0, 0.05, s * -1.09); out.push(run);
      out.push(put(sofa(m.marineVinyl, 0.85, 0.62, 1, { pillow: m.fabric }), s * 0.78, 0, -0.9));
    }
    return out;
  },
  "bow-sunpad": (m) => {
    const shape = new THREE.Shape([[-2.35, -0.85], [2.35, -0.85], [1.45, 1.05], [-1.45, 1.05]].map(([x, y]) => new THREE.Vector2(x, y)));
    const slab = (mat: THREE.Material, h: number, y: number, bevel: number, k: number) => { const g = new THREE.ExtrudeGeometry(shape, { depth: h, bevelEnabled: true, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 4 }); const o = new THREE.Mesh(g, mat); o.rotation.x = -Math.PI / 2; o.position.y = y; o.scale.set(k, k, 1); o.castShadow = o.receiveShadow = true; return o; };
    const out: THREE.Object3D[] = [slab(m.whiteGoods, 0.28, 0.02, 0.02, 1), slab(m.marineVinyl, 0.06, 0.34, 0.045, 0.97)];
    for (const x of [-1.05, -0.35, 0.35, 1.05]) { const p = softBox(m.fabric, 0.5, 0.14, 0.24, 0.07); p.position.set(x, 0.52, -0.82); out.push(p); }
    return out;
  },
  spa: (m) => {
    const out: THREE.Object3D[] = [put(softBox(m.woodH, 2.5, 0.62, 1.8, 0.06), 0, 0.31, -0.05)];
    const rim = new THREE.Shape(); rim.moveTo(-1.28, -0.93); rim.lineTo(1.28, -0.93); rim.lineTo(1.28, 0.93); rim.lineTo(-1.28, 0.93); rim.closePath();
    const hole = new THREE.Path(); hole.absellipse(0, 0, 1.08, 0.74, 0, Math.PI * 2, true); rim.holes.push(hole);
    const r = new THREE.Mesh(new THREE.ExtrudeGeometry(rim, { depth: 0.05, bevelEnabled: true, bevelSize: 0.015, bevelThickness: 0.015, curveSegments: 40 }), m.stone); r.rotation.x = -Math.PI / 2; r.position.set(0, 0.63, -0.05); r.castShadow = r.receiveShadow = true;
    const water = new THREE.Mesh(new THREE.CircleGeometry(1, 48), m.pool); water.scale.set(1.08, 0.74, 1); water.rotation.x = -Math.PI / 2; water.position.set(0, 0.652, -0.05);
    out.push(r, water, put(softBox(m.woodH, 0.9, 0.3, 0.32, 0.02), 0, 0.15, 1.0));
    for (const x of [-0.8, 0.8]) out.push(put(softBox(m.dark, 0.3, 0.08, 0.14, 0.04), x, 0.72, -0.72));
    return out;
  },
  "aft-sunpad": (m) => [put(softBox(m.whiteGoods, 1.0, 0.42, 1.4, 0.05), 0, 0.21, 0), put(softBox(m.marineVinyl, 0.98, 0.13, 1.38, 0.055), 0, 0.48, 0), put(softBox(m.fabric, 0.7, 0.14, 0.24, 0.07), 0, 0.6, -0.52)],
  grill: (m, z) => {
    const w = z.size[0] > 1.6 ? 2.0 : 1.0;
    const out: THREE.Object3D[] = [put(softBox(m.whiteGoods, w, 0.84, 0.62, 0.03), 0, 0.44, -0.3), put(softBox(m.stone, w + 0.04, 0.04, 0.68, 0.012), 0, 0.88, -0.3), put(softBox(m.steel, 0.62, 0.1, 0.46, 0.03), -w / 2 + 0.42, 0.95, -0.3)];
    const lid = new THREE.Mesh(new THREE.CylinderGeometry(0.23, 0.23, 0.6, 28, 1, false, 0, Math.PI), m.steel); lid.rotation.z = Math.PI / 2; lid.position.set(-w / 2 + 0.42, 1.0, -0.3); lid.castShadow = true;
    out.push(lid, put(softBox(m.dark, 0.44, 0.025, 0.03, 0.01), -w / 2 + 0.42, 1.08, -0.05));
    if (w > 1.6) out.push(put(softBox(m.gloss, 0.42, 0.02, 0.36, 0.01), 0.55, 0.9, -0.3), put(cyl(m.steel, 0.014, 0.26, 0.014, 10), 0.55, 1.03, -0.52), put(softBox(m.gloss, 0.5, 0.6, 0.01, 0.004), 0.55, 0.45, 0.013));
    return out;
  },
  watersports: (m) => {
    const out: THREE.Object3D[] = [put(softBox(m.steel, 0.95, 0.05, 0.05, 0.01), 0, 0.62, -0.45), put(softBox(m.steel, 0.95, 0.05, 0.05, 0.01), 0, 1.35, -0.45)];
    for (const x of [-0.45, 0.45]) out.push(put(softBox(m.steel, 0.05, 1.5, 0.05, 0.01), x, 0.75, -0.45));
    [m.toyRed, m.toyBlue].forEach((mat, i) => {
      const b = new THREE.Mesh(new THREE.CapsuleGeometry(0.33, 1.75, 8, 24), mat); b.scale.set(1, 1, 0.16); b.position.set(-0.2 + i * 0.12, 1.24, -0.62 - i * 0.13); b.rotation.z = -0.05; b.castShadow = true; out.push(b);
    });
    for (const x of [0.08, 0.27, 0.45]) { const t = new THREE.Mesh(new THREE.CapsuleGeometry(0.085, 0.5, 6, 16), m.toyBlue); t.position.set(x, 0.38, -0.2); t.castShadow = true; out.push(t, put(softBox(m.dark, 0.05, 0.07, 0.05, 0.01), x, 0.75, -0.2)); }
    return out;
  },
  tender: (m) => {
    const g = new THREE.Group(), pts = [[-1.25, 0.55], [0.45, 0.55], [1.05, 0.38], [1.42, 0], [1.05, -0.38], [0.45, -0.55], [-1.25, -0.55]].map(([x, z]) => new THREE.Vector3(x, 0, z));
    const tube = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, false, "catmullrom", 0.35), 60, 0.19, 16), m.pillow); tube.castShadow = true; g.add(tube);
    for (const z of [-0.55, 0.55]) { const cap = new THREE.Mesh(new THREE.SphereGeometry(0.19, 16, 12), m.dark); cap.position.set(-1.25, 0, z); g.add(cap); }
    g.add(put(softBox(m.whiteGoods, 2.3, 0.18, 0.86, 0.08), -0.1, -0.12, 0), put(softBox(m.marineVinyl, 0.32, 0.34, 0.74, 0.05), -0.65, 0.14, 0), put(softBox(m.whiteGoods, 0.28, 0.42, 0.36, 0.05), 0.05, 0.2, 0), put(softBox(m.dark, 0.24, 0.5, 0.26, 0.06), -1.36, 0.2, 0));
    g.position.set(0, 0.85, -0.05);
    const out: THREE.Object3D[] = [g];
    for (const x of [-0.75, 0.6]) { const arm = softBox(m.steel, 0.07, 0.07, 1.1, 0.02); arm.position.set(x, 0.55, 0.15); out.push(arm, put(softBox(m.steel, 0.09, 0.55, 0.09, 0.02), x, 0.75, 0.66)); }
    return out;
  },
  raft: (m) => { const c = new THREE.Mesh(new THREE.CapsuleGeometry(0.25, 0.65, 10, 28), m.whiteGoods); c.rotation.z = Math.PI / 2; c.position.y = 0.31; c.castShadow = true; const out: THREE.Object3D[] = [c]; for (const x of [-0.28, 0.28]) { const b = new THREE.Mesh(new THREE.TorusGeometry(0.255, 0.018, 8, 32), m.toyRed); b.rotation.y = Math.PI / 2; b.position.set(x, 0.31, 0); out.push(b, put(softBox(m.steel, 0.05, 0.1, 0.5, 0.01), x, 0.05, 0)); } return out; },
  "fly-sunpad": (m) => {
    const out: THREE.Object3D[] = [put(softBox(m.whiteGoods, 3.5, 0.3, 1.72, 0.04), 0, 0.16, 0)];
    for (let i = 0; i < 4; i++) {
      const x = -1.31 + i * 0.873, back = softBox(m.marineVinyl, 0.85, 0.13, 0.66, 0.055); back.position.set(x, 0.48, -0.52); back.rotation.x = 0.36;
      const roll = softBox(m.fabric, 0.56, 0.13, 0.2, 0.065); roll.position.set(x, 0.66, -0.66); roll.rotation.x = 0.36;
      out.push(put(softBox(m.marineVinyl, 0.85, 0.13, 1.06, 0.055), x, 0.37, 0.32), back, roll);
    }
    return out;
  },
  loungers: (m, z) => (z.size[0] > 3.2 ? [-1.2, -0.4, 0.4, 1.2] : [-0.55, 0.55]).slice(0, 2).map((x, i) => put(lounger(m), i ? 0.55 : -0.55, 0, 0)).concat([put(cyl(m.woodH, 0.16, 0.36), 0, 0.18, -0.3) as unknown as THREE.Group]),
  "fly-lounge": (m) => [
    put(sofa(m.marineVinyl, 3.0, 0.72, 4, { pillow: m.fabric }), 0, 0, -0.42), put(sofa(m.marineVinyl, 0.86, 0.72, 1, { pillow: m.fabric }), 1.14, 0, 0.37, -Math.PI / 2),
    put(softBox(m.woodH, 1.6, 0.05, 0.52, 0.02), -0.45, 0.42, 0.42), put(cyl(m.steel, 0.04, 0.4), -0.45, 0.2, 0.42), put(cyl(m.clear, 0.035, 0.12, 0.045), -0.2, 0.505, 0.4), put(cyl(m.clear, 0.035, 0.12, 0.045), -0.62, 0.505, 0.46),
  ],
  "fly-bar": (m) => {
    const out: THREE.Object3D[] = [put(softBox(m.whiteGoods, 1.9, 0.96, 0.5, 0.03), 0, 0.49, -0.25), put(softBox(m.stone, 2.1, 0.05, 0.7, 0.015), 0, 1.0, -0.27)];
    for (const s of [-1, 1]) out.push(put(softBox(m.whiteGoods, 0.42, 0.96, 0.75, 0.03), s * 0.74, 0.49, 0.36), put(softBox(m.stone, 0.56, 0.05, 0.86, 0.015), s * 0.77, 1.0, 0.42));
    out.push(put(softBox(m.steel, 0.36, 0.02, 0.3, 0.01), 0.3, 1.03, -0.2), put(cyl(m.steel, 0.013, 0.24, 0.013, 10), 0.3, 1.14, -0.02), put(cyl(m.glow, 0.035, 0.1), -0.45, 1.08, -0.3), put(softBox(m.glow, 1.7, 0.02, 0.02, 0.005), 0, 0.95, -0.52));
    for (const x of [-0.65, 0, 0.65]) out.push(put(stool(m, m.marineVinyl), x, 0, -0.86, Math.PI));
    for (const s of [-1, 1]) for (const z of [0.05, 0.62]) out.push(put(stool(m, m.marineVinyl), s * 1.28, 0, z, s * Math.PI / 2));
    return out;
  },
  "fly-club": (m) => [put(sofa(m.marineVinyl, 2.0, 0.74, 3, { arms: "both", pillow: m.fabric }), -0.92, 0, 0, Math.PI / 2), put(sofa(m.marineVinyl, 2.0, 0.74, 3, { arms: "both", pillow: m.fabric }), 0.92, 0, 0, -Math.PI / 2), put(ottoman(m.fabric, 0.33), 0, 0, -0.42), put(ottoman(m.leather, 0.33), 0, 0, 0.4)],
  solar: (m) => {
    const out: THREE.Object3D[] = [];
    for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) { out.push(put(softBox(m.solar, 1.13, 0.03, 1.13, 0.008), -1.77 + i * 1.18, 0.045, -1.18 + j * 1.18)); }
    return out;
  },
  radar: (m) => [put(cyl(m.whiteGoods, 0.2, 0.28, 0.14), 0, 0.16, 0), put(softBox(m.whiteGoods, 0.12, 0.13, 1.25, 0.05), 0, 0.38, 0, 0.35), put(softBox(m.dark, 0.125, 0.03, 0.4, 0.01), 0, 0.38, 0, 0.35)],
  satdome: (m) => { const d = new THREE.Mesh(new THREE.SphereGeometry(0.3, 32, 20, 0, Math.PI * 2, 0, Math.PI * 0.62), m.whiteGoods); d.position.y = 0.38; d.castShadow = true; return [d, put(cyl(m.whiteGoods, 0.24, 0.24, 0.28), 0, 0.14, 0)]; },
  lights: (m, z) => {
    const out: THREE.Object3D[] = [];
    const add = (x: number, zz: number, ry: number) => { const b = new THREE.Mesh(new THREE.PlaneGeometry(4.4, 2.2), m.beam); b.rotation.x = -Math.PI / 2; const g = group(b); b.position.set(-1.1, 0.27, 0); put(g, x, 0, zz, ry); out.push(g, put(softBox(m.glow, 0.05, 0.1, 0.14, 0.02), x, 0, zz, ry)); };
    if (z.id === "lights-stern") for (let i = 0; i < 10; i++) { const s = i < 5 ? -1 : 1; add(-0.12, s * (1.3 + (i % 5) * 0.42), 0); }
    else for (let i = 0; i < 5; i++) { add(-4.8 + i * 2.4, 0.02, Math.PI / 2); add(-4.8 + i * 2.4, -6.22, -Math.PI / 2); }
    return out;
  },
};

export function buildItem(id: string, zone: Zone, m: Mats): THREE.Group {
  const g = new THREE.Group();
  g.name = id;
  const inner = group(...ITEMS[id](m, zone));
  if (zone.mirror) inner.scale.x = -1;
  g.add(inner);
  g.position.set(...zone.at);
  g.rotation.y = zone.yaw;
  return g;
}
