import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { EXTRAS, ITEMS, ZONES, STANDARD, zoneById, type Build, type Deck } from "../catalog";
import { buildBoat, type Boat } from "./boat";
import { Sea, type Hour } from "./environment";
import { buildItem } from "./furniture";
import { applyFinish, createMaterials, type Mats } from "./materials";

export type Step = "intro" | "exterior" | Deck | "final";
export type View = "bow" | "side" | "stern" | "above" | "saloon" | "master" | "flybridge";

export interface Hotspot { id: string; x: number; y: number; visible: boolean }

type Shot = { p: [number, number, number]; t: [number, number, number]; inside?: boolean };

/* Camera positions for a wide canvas. Narrow canvases pull back along the same line. */
const SHOTS: Record<Step, Shot> = {
  intro: { p: [20, 5.2, 17], t: [0.5, 2.0, 0] },
  exterior: { p: [14.5, 6.2, 16.5], t: [0, 2.0, 0] },
  main: { p: [-1.0, 19, 13.4], t: [-0.4, 0.6, 0.2] },
  fly: { p: [-7.2, 16.4, 13.4], t: [-1.5, 3.0, 0.2] },
  systems: { p: [-13.5, 8.5, 14], t: [-1.4, 2.2, 0] },
  final: { p: [18.5, 4.2, 16], t: [0, 2.2, 0] },
};
const VIEWS: Record<View, Shot> = {
  bow: { p: [18.5, 4.2, 16], t: [0, 2.2, 0] },
  side: { p: [-0.5, 3.0, 23.5], t: [-0.5, 2.3, 0] },
  stern: { p: [-19, 6.8, 13], t: [-1.5, 2.2, 0] },
  above: { p: [-6, 26, 10], t: [0, 1, 0] },
  saloon: { p: [5.0, 2.75, 1.0], t: [1.0, 1.8, -0.35], inside: true },
  master: { p: [-2.75, 2.85, -0.35], t: [-5.2, 1.75, -1.2], inside: true },
  flybridge: { p: [-7.3, 6.0, 1.5], t: [-1.5, 4.3, -0.2], inside: true },
};
const FILM: View[] = ["bow", "saloon", "master", "flybridge", "stern", "above", "side"];

export interface StageOptions { canvas: HTMLCanvasElement; logo: string | null; low: boolean; still: boolean; onHotspots: (h: Hotspot[]) => void }

/** Owns the WebGL scene. React tells it what to show; it reports where the hotspots are on screen. */
export class Stage {
  private renderer: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private camera = new THREE.PerspectiveCamera(32, 1, 0.1, 900);
  private controls: OrbitControls;
  private mats: Mats = createMaterials();
  private sea: Sea;
  private boat!: Boat;
  private vessel = new THREE.Group();
  private slots = new Map<string, { id: string; obj: THREE.Group; t: number }>();
  private leaving: { obj: THREE.Group; t: number }[] = [];
  private pads = new Map<string, THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>>();
  private boxes = new Map<string, THREE.Group>();
  private lamps: THREE.PointLight[] = [];
  private clock = new THREE.Timer();
  private raf = 0;
  private running = false;
  private step: Step = "intro";
  private view: View = "bow";
  private hour: Hour = "sunset";
  private moving = true;
  private film = -1; private filmT = 0;
  private open = { house: 0, fly: 0, xray: 0, top: 0 };
  private fly: { from: THREE.Vector3; to: THREE.Vector3; tf: THREE.Vector3; tt: THREE.Vector3; t: number; dur: number } | null = null;
  private offered = new Set<string>();
  private focus: string | null = null;
  private inset = { right: 0, bottom: 0 };
  private build: Build = STANDARD;
  private dirtyShadow = 3;

  constructor(private o: StageOptions) {
    this.renderer = new THREE.WebGLRenderer({ canvas: o.canvas, antialias: true, powerPreference: "high-performance" });
    const r = this.renderer;
    r.setPixelRatio(Math.min(window.devicePixelRatio, o.low ? 1.25 : 2));
    r.toneMapping = THREE.ACESFilmicToneMapping;
    r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap; r.shadowMap.autoUpdate = false;
    this.sea = new Sea(r, this.scene, o.low);
    this.controls = new OrbitControls(this.camera, o.canvas);
    const c = this.controls; c.enableDamping = true; c.dampingFactor = 0.07; c.enablePan = false; c.rotateSpeed = 0.6; c.maxPolarAngle = Math.PI * 0.495; c.zoomSpeed = 0.6;
    c.addEventListener("start", () => { this.fly = null; this.stopFilm(); });

    const logo = o.logo ? whiteLogo(o.logo, () => this.touch()) : null;
    this.boat = buildBoat(this.mats, logo);
    this.vessel.add(this.boat.root, this.sea.sun, this.sea.sun.target);
    this.scene.add(this.vessel);
    for (const [x, y, z, d] of [[3.4, 2.2, 0, 8], [-4.2, 2.3, -0.8, 5], [-1.5, 5.1, 0, 7]]) { const l = new THREE.PointLight("#ffd9a3", 1, d, 1.6); l.position.set(x, y, z); this.vessel.add(l); this.lamps.push(l); }
    this.makePads(); this.makeBoxes();
    applyFinish(this.mats, STANDARD);
    this.setHour("sunset"); this.setBuild(STANDARD, true);
    this.jump(SHOTS.intro);
  }

  /* ---------- public API ---------- */

  setBuild(b: Build, instant = false) {
    this.build = b;
    applyFinish(this.mats, b);
    for (const z of ZONES) {
      const want = b.placed[z.id], cur = this.slots.get(z.id);
      if (cur?.id === want) continue;
      if (cur) { this.slots.delete(z.id); if (instant || this.o.still) this.vessel.remove(cur.obj); else this.leaving.push({ obj: cur.obj, t: 0 }); }
      if (want) { const obj = buildItem(want, z, this.mats); this.vessel.add(obj); this.slots.set(z.id, { id: want, obj, t: instant || this.o.still ? 1 : 0 }); }
    }
    this.boat.engines.visible = b.drive === "outboard";
    this.touch();
  }

  setStep(step: Step) {
    if (step === this.step) return;
    const from = this.step; this.step = step; this.stopFilm(); this.view = "bow";
    this.travel(SHOTS[step], from === "intro" ? 2.2 : 1.7);
  }
  setView(v: View) { this.stopFilm(); this.view = v; this.travel(VIEWS[v], 1.9); }
  setHour(h: Hour) { this.hour = h; this.sea.set(h); this.touch(); }
  setMoving(on: boolean) { this.moving = on; }
  setOffered(ids: string[], focus: string | null) { this.offered = new Set(ids); this.focus = focus; }
  setInset(right: number, bottom: number) { this.inset = { right, bottom }; this.resize(); }
  playFilm() { this.film = 0; this.filmT = 0; this.view = FILM[0]; this.jump(this.filmShot(FILM[0], 0)); }
  stopFilm() { if (this.film >= 0) { this.film = -1; this.onFilmEnd?.(); } }
  onFilmEnd?: () => void;

  resize() {
    const el = this.o.canvas.parentElement!, w = el.clientWidth, h = el.clientHeight;
    if (!w || !h) return;
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    // keep the boat centred in the part of the canvas that the panel does not cover
    const fw = w + this.inset.right, fh = h + this.inset.bottom;
    if (this.inset.right || this.inset.bottom) { this.camera.aspect = fw / fh; this.camera.setViewOffset(fw, fh, this.inset.right, this.inset.bottom, w, h); }
    else this.camera.clearViewOffset();
    this.camera.updateProjectionMatrix();
    if (!this.fly) this.jump(this.currentShot());
  }

  start() { if (!this.running) { this.running = true; this.clock.update(); this.loop(); } }
  stop() { this.running = false; cancelAnimationFrame(this.raf); }
  dispose() { this.stop(); this.controls.dispose(); this.sea.dispose(); this.renderer.dispose(); }

  /** Renders a picture of each item with a short-lived second renderer. */
  thumbnails(ids = ITEMS.map((i) => i.id)): Record<string, string> {
    const out: Record<string, string> = {};
    const r = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
    r.setSize(240, 168); r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 0.86;
    const s = new THREE.Scene(), mats = createMaterials(); applyFinish(mats, this.build); mats.beam.opacity = 0.8;
    const key = new THREE.DirectionalLight("#fff3e2", 3.2), fill = new THREE.HemisphereLight("#eaf4f6", "#8b8378", 2.3); key.position.set(3, 6, 5); s.add(key, fill);
    const pm = new THREE.PMREMGenerator(r); s.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture; s.environmentIntensity = 0.45;
    const cam = new THREE.PerspectiveCamera(24, 240 / 168, 0.1, 100);
    for (const id of ids) {
      const z = { ...zoneById(ITEMS.find((i) => i.id === id)!.zones[0]), at: [0, 0, 0] as [number, number, number], yaw: 0, mirror: false };
      const g = buildItem(id, z, mats); s.add(g);
      const box = new THREE.Box3().setFromObject(g), c = box.getCenter(new THREE.Vector3()), rad = box.getSize(new THREE.Vector3()).length() / 2;
      cam.position.set(0.55, 0.62, 1).normalize().multiplyScalar(rad / Math.sin(THREE.MathUtils.degToRad(13.5))).add(c); cam.lookAt(c);
      s.background = id === "lights" ? new THREE.Color("#0c2329") : null;
      r.render(s, cam); out[id] = r.domElement.toDataURL("image/webp", 0.85); s.remove(g);
    }
    pm.dispose(); r.dispose(); r.forceContextLoss();
    return out;
  }

  /** A true-to-scale top view of one deck, taken from the live model. */
  planImage(deck: "main" | "fly", width = 1400): string {
    const r = this.renderer, h = Math.round((width * 7.4) / 21), size = r.getSize(new THREE.Vector2()), pr = r.getPixelRatio();
    const cam = new THREE.OrthographicCamera(-10.6, 10.4, 3.7, -3.7, 0.1, 60);
    cam.position.set(0, 40, 0); cam.up.set(0, 0, -1); cam.lookAt(0, 0, 0);
    const keep = { bg: this.sea.group.visible, open: { ...this.open }, rot: this.vessel.rotation.clone(), y: this.vessel.position.y };
    const glow = this.mats.beam.opacity; this.mats.beam.opacity = 0;
    this.sea.group.visible = false; this.sea.set("day"); r.toneMappingExposure = 1.0;
    this.vessel.rotation.set(0, 0, 0); this.vessel.position.y = 0;
    this.applyOpen(deck === "main" ? 1 : 0, deck === "main" ? 1 : 0, 0, 1);
    r.setPixelRatio(1); r.setSize(width, h, false); r.setClearColor("#0f191c", 1); r.shadowMap.needsUpdate = true;
    r.render(this.scene, cam);
    const url = this.o.canvas.toDataURL("image/webp", 0.9);
    this.mats.beam.opacity = glow;
    this.sea.group.visible = keep.bg; this.sea.set(this.hour);
    this.vessel.rotation.copy(keep.rot); this.vessel.position.y = keep.y;
    r.setPixelRatio(pr); r.setSize(size.x, size.y, false);
    this.applyOpen(keep.open.house, keep.open.fly, keep.open.xray, keep.open.top); this.touch();
    r.shadowMap.needsUpdate = true; r.render(this.scene, this.camera);
    return url;
  }

  /* ---------- internals ---------- */

  private touch() { this.dirtyShadow = 3; }

  private makePads() {
    for (const z of ZONES) {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(z.size[0] + 0.12, z.size[1] + 0.12), new THREE.ShaderMaterial({
        transparent: true, depthWrite: false, depthTest: false, side: THREE.DoubleSide,
        uniforms: { uT: { value: 0 }, uOn: { value: 0 }, uHot: { value: 0 }, uSize: { value: new THREE.Vector2(...z.size) } },
        vertexShader: "varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }",
        fragmentShader: `varying vec2 vUv; uniform float uT,uOn,uHot; uniform vec2 uSize;
          void main(){ vec2 p = (vUv-.5)*(uSize+.12); vec2 q = (uSize+.12)*.5 - abs(p); float d = min(q.x,q.y);
            float edge = 1.-smoothstep(.0,.055,d); float fill = .16+.1*sin(uT*2.6)+uHot*.22; float sweep = smoothstep(.94,1.,fract((p.x+p.y)*.7-uT*.35))*.0;
            gl_FragColor = vec4(vec3(.36,.87,.78), (max(edge,fill)+sweep)*uOn); }`,
      }));
      m.rotation.x = -Math.PI / 2; const g = new THREE.Group(); g.add(m);
      g.position.set(z.at[0], z.at[1] + 0.04, z.at[2]); g.rotation.y = z.yaw; m.renderOrder = 5; m.visible = false;
      this.vessel.add(g); this.pads.set(z.id, m);
    }
  }

  private makeBoxes() {
    for (const e of EXTRAS) {
      const g = new THREE.Group(), geo = new THREE.BoxGeometry(...e.size);
      const fill = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: "#5fdcc8", transparent: true, opacity: 0.4, depthTest: false, depthWrite: false }));
      const line = new THREE.LineSegments(new THREE.EdgesGeometry(geo), new THREE.LineBasicMaterial({ color: "#d8fff7", transparent: true, depthTest: false }));
      fill.renderOrder = 6; line.renderOrder = 7; g.add(fill, line); g.position.set(...e.at); g.visible = false; this.vessel.add(g); this.boxes.set(e.id, g);
    }
  }

  private currentShot(): Shot { return this.step === "final" ? VIEWS[this.view] : SHOTS[this.step]; }

  /** Fits the shot to the canvas: portrait screens need more distance to hold an 18 m boat. */
  private fit(s: Shot): { p: THREE.Vector3; t: THREE.Vector3 } {
    const t = new THREE.Vector3(...s.t), p = new THREE.Vector3(...s.p);
    if (!s.inside) {
      // step back until the boat fits the part of the canvas that nothing covers
      const { clientWidth: w, clientHeight: h } = this.o.canvas, { right, bottom } = this.inset, full = h + bottom;
      const k = Math.max(0.92, Math.pow((1.72 * full) / Math.max(1, w - right), 0.9), (0.84 * full) / Math.max(1, h - bottom));
      p.sub(t).multiplyScalar(k).add(t);
    }
    return { p, t };
  }
  private limits(s: Shot) {
    const c = this.controls;
    c.minDistance = s.inside ? 0.5 : 6; c.maxDistance = s.inside ? 6 : 70;
    this.camera.fov = s.inside ? 62 : 32; this.camera.updateProjectionMatrix();
  }
  private jump(s: Shot) { const f = this.fit(s); this.limits(s); this.camera.position.copy(f.p); this.controls.target.copy(f.t); this.fly = null; this.controls.update(); }
  private travel(s: Shot, dur: number) {
    // moving through walls looks wrong, so inside views cut instead of flying
    const inside = !!s.inside || this.camera.fov > 40;
    if (this.o.still || inside) { this.jump(s); return; }
    const f = this.fit(s); this.limits(s);
    this.fly = { from: this.camera.position.clone(), to: f.p, tf: this.controls.target.clone(), tt: f.t, t: 0, dur };
  }

  private filmShot(v: View, k: number): Shot {
    const s = VIEWS[v], a = (k - 0.5) * (s.inside ? 0.16 : 0.34), [x, y, z] = s.p, [tx, , tz] = s.t;
    const dx = x - tx, dz = z - tz, zoom = 1 - k * 0.06;
    return { ...s, p: [tx + (dx * Math.cos(a) - dz * Math.sin(a)) * zoom, y + k * (s.inside ? 0.04 : 0.5), tz + (dx * Math.sin(a) + dz * Math.cos(a)) * zoom] };
  }

  /** house: 0 closed, 1 walls lowered. fly: 0 on the boat, 1 lifted away. xray: 1 see through the hulls. */
  private applyOpen(house: number, fly: number, xray: number, top: number) {
    const b = this.boat;
    b.house.scale.y = 1 - house * 0.62;
    b.emblem.visible = house < 0.05; b.ceiling.visible = house < 0.02 && fly < 0.02;
    const lift = fly * fly * 16;
    const roof = lift + top * top * 9, up = fly < 0.97 && top < 0.97;
    b.fly.position.y = lift; b.fly.visible = fly < 0.97;
    b.hardtop.position.y = roof; b.hardtop.visible = up;
    for (const [zone, s] of this.slots) { const d = zoneById(zone).deck; const onTop = zone === "roof" || zone.startsWith("mast"); if (d === "fly" || onTop) { s.obj.position.y = zoneById(zone).at[1] + (onTop ? roof : lift) + this.drop(s.t); s.obj.visible = onTop ? up : fly < 0.97; } }
    const h = this.mats.hull, under = this.mats.antifoul;
    if (h.transparent !== xray > 0.01) { h.transparent = under.transparent = xray > 0.01; h.needsUpdate = under.needsUpdate = true; }
    h.opacity = under.opacity = 1 - xray * 0.72; h.depthWrite = under.depthWrite = xray < 0.5;
  }
  private drop(t: number) { const k = 1 - Math.min(1, t); return k * k * k * 2.6; }

  private loop = () => {
    if (!this.running) return;
    this.raf = requestAnimationFrame(this.loop);
    this.clock.update();
    const dt = Math.min(0.05, this.clock.getDelta()), T = this.clock.getElapsed();
    const ease = 1 - Math.exp(-dt * 4.2);

    // cutaways follow the step
    const goal = { house: this.step === "main" ? 1 : 0, fly: this.step === "main" ? 1 : 0, xray: this.step === "systems" ? 1 : 0, top: this.step === "fly" ? 1 : 0 };
    let settling = false;
    for (const k of ["house", "fly", "xray", "top"] as const) { const d = goal[k] - this.open[k]; if (Math.abs(d) > 0.002) { this.open[k] += this.o.still ? d : d * ease; settling = true; } else this.open[k] = goal[k]; }

    for (const [zone, s] of this.slots) if (s.t < 1) { s.t = Math.min(1, s.t + dt * 1.7); s.obj.position.y = zoneById(zone).at[1] + this.drop(s.t); const k = 0.85 + 0.15 * Math.min(1, s.t * 1.6); s.obj.scale.setScalar(k); settling = true; }
    for (const l of this.leaving) { l.t += dt * 3; l.obj.scale.setScalar(Math.max(0.01, 1 - l.t)); if (l.t >= 1) this.vessel.remove(l.obj); settling = true; }
    this.leaving = this.leaving.filter((l) => l.t < 1);
    this.applyOpen(this.open.house, this.open.fly, this.open.xray, this.open.top);
    if (settling) this.touch();

    // sea state
    const sailing = this.moving && !this.o.still && (this.step === "intro" || this.step === "final");
    this.sea.tick(this.o.still ? 0 : dt, sailing ? 1 : 0);
    if (!this.o.still) { const k = sailing ? 1 : 0.45; this.vessel.rotation.set(Math.sin(T * 0.7) * 0.006 * k, 0, Math.sin(T * 0.95) * 0.007 * k + (sailing ? 0.008 : 0)); this.vessel.position.y = Math.sin(T * 0.8) * 0.045 * k; }
    if (sailing) this.boat.engines.traverse((o) => { if (o.name === "prop") o.rotation.x += dt * 22; });

    // lamps, night glow
    const lit = this.sea.mood.interior, open = this.step === "main" ? 0.5 : 1;
    this.lamps.forEach((l, i) => { l.intensity = lit * [4.6, 3.6, 2.5][i] * open; });
    this.mats.glow.emissiveIntensity = 0.5 + lit * 0.9; this.mats.beam.opacity = this.hour === "day" ? 0 : this.hour === "sunset" ? 0.35 : 0.8;
    if (this.step === "systems") this.mats.beam.opacity = Math.max(this.mats.beam.opacity, 0.38);

    // where things can go
    for (const [id, m] of this.pads) { const on = this.offered.has(id) ? 1 : 0, u = m.material.uniforms; u.uOn.value += (on - u.uOn.value) * ease * 1.6; u.uHot.value = this.focus === id ? 1 : 0; u.uT.value = this.o.still ? 0.6 : T; m.visible = u.uOn.value > 0.02; }
    for (const [id, g] of this.boxes) { g.visible = this.step === "systems" && this.build.extras.includes(id); }

    // camera
    if (this.film >= 0) {
      this.filmT += dt / 5.2;
      if (this.filmT >= 1) { this.filmT = 0; this.film++; if (this.film >= FILM.length) { this.view = "bow"; this.stopFilm(); this.jump(VIEWS.bow); } else this.view = FILM[this.film]; }
      if (this.film >= 0) this.jump(this.filmShot(FILM[this.film], this.filmT));
    } else if (this.fly) {
      const f = this.fly; f.t = Math.min(1, f.t + dt / f.dur); const k = f.t < 0.5 ? 4 * f.t ** 3 : 1 - (-2 * f.t + 2) ** 3 / 2;
      this.camera.position.lerpVectors(f.from, f.to, k); this.controls.target.lerpVectors(f.tf, f.tt, k); this.camera.lookAt(this.controls.target);
      if (f.t >= 1) { this.fly = null; this.controls.update(); }
    } else { this.controls.autoRotate = this.step === "intro" && !this.o.still; this.controls.autoRotateSpeed = 0.35; this.controls.update(dt); }
    if (this.camera.position.y < 0.5) this.camera.position.y = 0.5;

    this.adapt();
    if (this.dirtyShadow > 0) { this.dirtyShadow--; this.renderer.shadowMap.needsUpdate = true; }
    this.renderer.render(this.scene, this.camera);
    this.reportHotspots();
  };

  private slow = { at: 0, n: 0 };
  /** Lowers the resolution step by step when the device can't hold about 30 frames a second. */
  private adapt() {
    const t = performance.now(), s = this.slow, pr = this.renderer.getPixelRatio();
    if (++s.n < 45) { if (s.n === 1) s.at = t; return; }
    const ms = (t - s.at) / (s.n - 1); s.n = 0;
    if (ms > 34 && ms < 1000 && pr > 0.75) { this.renderer.setPixelRatio(Math.max(0.75, pr * 0.8)); this.renderer.setSize(this.o.canvas.clientWidth, this.o.canvas.clientHeight, false); }
  }

  private v = new THREE.Vector3();
  private reportHotspots() {
    if (this.step === "intro" || this.step === "exterior" || this.step === "final") return;
    const el = this.o.canvas, w = el.clientWidth, h = el.clientHeight, out: Hotspot[] = [];
    const project = (id: string, at: readonly number[], up: number) => { this.v.set(at[0], at[1] + up, at[2]); this.vessel.localToWorld(this.v).project(this.camera); out.push({ id, x: (this.v.x * 0.5 + 0.5) * w, y: (-this.v.y * 0.5 + 0.5) * h, visible: this.v.z < 1 }); };
    for (const z of ZONES) if (z.deck === this.step) project(z.id, z.id === "roof" ? [z.at[0], z.at[1], -1.4] : z.at, 0.35); // the roof marker keeps clear of the mast markers
    if (this.step === "systems") for (const e of EXTRAS) project(e.id, e.at, 0.3);
    this.o.onHotspots(out);
  }
}

/** The brand mark file is gold on transparent; on the boat it is silver-white. */
function whiteLogo(src: string, done: () => void) {
  const c = document.createElement("canvas"); c.width = 318; c.height = 252;
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  const img = new Image();
  img.onload = () => { const x = c.getContext("2d")!; x.drawImage(img, 0, 0, c.width, c.height); x.globalCompositeOperation = "source-in"; x.fillStyle = "#f3f5f6"; x.fillRect(0, 0, c.width, c.height); t.needsUpdate = true; done(); };
  img.src = src;
  return t;
}
