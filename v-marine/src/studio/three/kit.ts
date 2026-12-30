import * as THREE from "three";

export type V3 = [number, number, number];
export type V2 = [number, number];

/**
 * Builds flat-shaded solids in the boat's DRAWING coordinates (metres):
 * X forward from the transom, Y to port, Z up from the keel.
 * `toScene` converts to scene axes: x forward (0 = midships), y up from the waterline, z to starboard.
 * UVs are in metres, so every texture keeps its real-world scale.
 */
export const toScene = (p: V3): V3 => [p[0] - 9.15, p[2] - 0.7, -p[1]];

const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

export class Solid {
  private pos: number[] = [];

  tri(a: V3, b: V3, c: V3) { for (const p of [a, b, c]) this.pos.push(...toScene(p)); return this; }
  quad(a: V3, b: V3, c: V3, d: V3) { return this.tri(a, b, c).tri(a, c, d); }

  box(x0: number, x1: number, y0: number, y1: number, z0: number, z1: number) {
    const p: V3[] = [[x0, y0, z0], [x1, y0, z0], [x1, y1, z0], [x0, y1, z0], [x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]];
    for (const q of [[0, 3, 2, 1], [4, 5, 6, 7], [0, 1, 5, 4], [1, 2, 6, 5], [2, 3, 7, 6], [3, 0, 4, 7]]) this.quad(p[q[0]], p[q[1]], p[q[2]], p[q[3]]);
    return this;
  }
  /** box mirrored to one side: s = 1 port, -1 starboard */
  side(s: number, x0: number, x1: number, a: number, b: number, z0: number, z1: number) {
    return this.box(x0, x1, Math.min(s * a, s * b), Math.max(s * a, s * b), z0, z1);
  }
  beam(a: V3, b: V3, w: number, h: number) {
    const d: V3 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
    const L = Math.hypot(...d);
    if (L < 1e-4) return this;
    const n: V3 = [d[0] / L, d[1] / L, d[2] / L];
    let s = cross(n, Math.abs(n[2]) > 0.95 ? [1, 0, 0] : [0, 0, 1]);
    const l = Math.hypot(...s); s = [s[0] / l, s[1] / l, s[2] / l];
    const u = cross(s, n);
    const at = (p: V3, i: number, j: number): V3 => [0, 1, 2].map((k) => p[k] + (s[k] * i * w) / 2 + (u[k] * j * h) / 2) as V3;
    const R: V2[] = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
    const A = R.map((q) => at(a, ...q)), B = R.map((q) => at(b, ...q));
    for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; this.quad(A[i], A[j], B[j], B[i]); }
    return this.quad(A[0], A[1], A[2], A[3]).quad(B[0], B[1], B[2], B[3]);
  }
  /** a 2D outline carried between two faces */
  prism(outline: V2[], f0: (q: V2) => V3, f1: (q: V2) => V3) {
    const A = outline.map(f0), B = outline.map(f1);
    for (const t of THREE.ShapeUtils.triangulateShape(outline.map((q) => new THREE.Vector2(...q)), [])) {
      this.tri(A[t[0]], A[t[1]], A[t[2]]).tri(B[t[0]], B[t[1]], B[t[2]]);
    }
    for (let i = 0; i < outline.length; i++) { const j = (i + 1) % outline.length; this.quad(A[i], A[j], B[j], B[i]); }
    return this;
  }
  /** outline in X,Z pushed across Y */
  profile(p: V2[], y0: number, y1: number) { return this.prism(p, (q) => [q[0], y0, q[1]], (q) => [q[0], y1, q[1]]); }
  /** outline in X,Y pushed up Z */
  plan(p: V2[], z0: number, z1: number) { return this.prism(p, (q) => [q[0], q[1], z0], (q) => [q[0], q[1], z1]); }

  get empty() { return this.pos.length === 0; }

  geometry() {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(this.pos, 3));
    g.computeVertexNormals();
    boxUV(g);
    return g;
  }
}

/** Projects UVs along the dominant normal axis, 1 unit = 1 metre. */
export function boxUV(g: THREE.BufferGeometry) {
  const p = g.attributes.position, n = g.attributes.normal, uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) {
    const ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i)), az = Math.abs(n.getZ(i));
    const [u, v] = ay >= ax && ay >= az ? [p.getX(i), p.getZ(i)] : ax >= az ? [p.getZ(i), p.getY(i)] : [p.getX(i), p.getY(i)];
    uv[i * 2] = u; uv[i * 2 + 1] = v;
  }
  g.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
  return g;
}

/** One mesh per material, so the whole boat stays at a few dozen draw calls. */
export class Assembly {
  private parts = new Map<THREE.Material, Solid>();
  of(m: THREE.Material) {
    let s = this.parts.get(m);
    if (!s) this.parts.set(m, (s = new Solid()));
    return s;
  }
  group(name: string, shadows = true) {
    const g = new THREE.Group();
    g.name = name;
    for (const [m, s] of this.parts) {
      if (s.empty) continue;
      const mesh = new THREE.Mesh(s.geometry(), m);
      mesh.castShadow = shadows && !m.transparent;
      mesh.receiveShadow = true;
      g.add(mesh);
    }
    return g;
  }
}
