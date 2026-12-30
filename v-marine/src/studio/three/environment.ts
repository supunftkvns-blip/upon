import * as THREE from "three";
import { Water } from "three/examples/jsm/objects/Water.js";

export type Hour = "day" | "sunset" | "night";

interface Mood {
  sun: [number, number]; // elevation, azimuth in degrees
  zenith: string; mid: string; horizon: string; glow: string;
  sunColor: string; sunPower: number; ambient: number; env: number; exposure: number;
  water: string; city: string; windows: number; stars: number; interior: number;
}
const MOODS: Record<Hour, Mood> = {
  day: { sun: [42, 38], zenith: "#2f78b8", mid: "#7fb4dc", horizon: "#d3e6ef", glow: "#fff6e0", sunColor: "#fff1dc", sunPower: 3.4, ambient: 0.55, env: 0.7, exposure: 0.82, water: "#06485a", city: "#a9c0cd", windows: 0, stars: 0, interior: 0.35 },
  sunset: { sun: [9, 48], zenith: "#3f638f", mid: "#c4a59c", horizon: "#ffcb98", glow: "#ffb062", sunColor: "#ffd0a4", sunPower: 3.3, ambient: 0.3, env: 0.8, exposure: 0.88, water: "#0b3344", city: "#8d6f78", windows: 0, stars: 0, interior: 1.3 },
  night: { sun: [32, 60], zenith: "#040a16", mid: "#0c1a2e", horizon: "#27405a", glow: "#8fb0d8", sunColor: "#a9c4ea", sunPower: 0.7, ambient: 0.35, env: 0.7, exposure: 1.05, water: "#031019", city: "#0c1622", windows: 1, stars: 1, interior: 3.2 },
};

const SKY_FRAG = /* glsl */ `
  varying vec3 vDir;
  uniform vec3 uZenith, uMid, uHorizon, uGlow, uSun, uCity;
  uniform float uWindows, uStars, uCityOn;
  float h1(float n){ return fract(sin(n)*43758.5453); }
  float h2(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7)))*43758.5453); }
  float noise(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
    return mix(mix(h2(i),h2(i+vec2(1,0)),f.x), mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x), f.y); }
  float fbm(vec2 p){ float a=.5, s=0.; for(int i=0;i<5;i++){ s+=a*noise(p); p=p*2.03+7.1; a*=.5; } return s; }
  void main(){
    vec3 d = normalize(vDir);
    float y = max(d.y, 0.);
    vec3 c = mix(uHorizon, uMid, smoothstep(0., .22, y));
    c = mix(c, uZenith, smoothstep(.12, .75, y));
    float s = max(dot(d, uSun), 0.);
    c += uGlow * (pow(s, 6.)*.12 + pow(s, 60.)*.35);
    // clouds, thinner towards the horizon
    if (d.y > .015) {
      vec2 uv = d.xz/(d.y+.22);
      float n = fbm(uv*1.5+3.);
      float k = smoothstep(.52,.86,n) * smoothstep(.015,.16,d.y) * (1.-uStars*.75);
      vec3 cloud = mix(uHorizon*1.04, uGlow*1.05, .35 + .5*pow(s,3.));
      c = mix(c, cloud, k*.72);
    }
    c += uGlow * smoothstep(.99955,.9998,s) * (uStars > .5 ? 1.4 : 9.);
    if (uStars > 0.) { vec2 g = vec2(atan(d.z,d.x)*160., d.y*170.); float st = h2(floor(g)); vec2 f=fract(g)-.5; c += vec3(.8,.9,1.)*step(.988,st)*smoothstep(.16,.0,length(f))*smoothstep(.04,.3,d.y)*uStars; }
    // far skyline on one side of the horizon
    float az = atan(d.z, d.x);
    if (uCityOn > .5 && d.y > -.002 && d.y < .12) {
      float span = smoothstep(-3.12,-2.75,az)*(1.-smoothstep(-2.0,-1.5,az));
      for (int L=0; L<2; L++) {
        float w = L==0 ? 95. : 58.;
        float cell = floor(az*w), hgt = (.010 + pow(h1(cell+float(L)*57.),3.2)*(L==0?.036:.020))*span;
        float inX = step(.10, fract(az*w));
        float b = step(d.y, hgt)*max(inX, step(d.y,.006))*step(.02,span);
        vec3 bc = mix(uCity, uHorizon, L==0 ? .72 : .5);
        vec2 wd = vec2(floor(az*w*7.), floor(d.y*900.));
        bc += vec3(1.,.78,.45)*step(.62,h2(wd))*uWindows*.75*span*step(.002,d.y);
        c = mix(c, bc, b);
      }
    }
    gl_FragColor = vec4(c, 1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`;

/** Tiling water normals, made in code so there is no texture to download. */
function waterNormals(size = 256) {
  const waves: [number, number, number, number][] = [];
  let seed = 11; const r = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
  for (let i = 0; i < 42; i++) { const f = 1 + Math.floor(r() * 15), a = r() * Math.PI * 2; const kx = Math.round(Math.cos(a) * f), ky = Math.round(Math.sin(a) * f); if (kx || ky) waves.push([kx, ky, r() * 6.28, 1 / Math.pow(Math.hypot(kx, ky), 0.8)]); }
  const data = new Uint8Array(size * size * 4), T = (Math.PI * 2) / size;
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    let dx = 0, dy = 0;
    for (const [kx, ky, p, a] of waves) { const c = Math.cos((kx * x + ky * y) * T + p) * a; dx += c * kx; dy += c * ky; }
    const nx = -dx * 0.055, ny = -dy * 0.055, l = Math.hypot(nx, ny, 1), i = (y * size + x) * 4;
    data[i] = (nx / l * 0.5 + 0.5) * 255; data[i + 1] = (ny / l * 0.5 + 0.5) * 255; data[i + 2] = (1 / l * 0.5 + 0.5) * 255; data[i + 3] = 255;
  }
  const t = new THREE.DataTexture(data, size, size); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true;
  return t;
}

const WAKE_FRAG = /* glsl */ `
  varying vec2 vP; uniform float uT, uOn; uniform vec3 uTint;
  float h2(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7)))*43758.5453); }
  float noise(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h2(i),h2(i+vec2(1,0)),f.x), mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x), f.y); }
  float fbm(vec2 p){ float a=.5,s=0.; for(int i=0;i<4;i++){ s+=a*noise(p); p*=2.1; a*=.5; } return s; }
  void main(){
    float back = 8.6 - vP.x;                       // distance behind the bow
    float side = abs(vP.y);
    vec2 flow = vec2(vP.x + uT*5.2, vP.y);
    float n = fbm(flow*vec2(.9,1.7)), fine = fbm(flow*vec2(2.6,4.4)+4.);
    // bow wave peels off each hull
    float line = 2.9 + back*.17;
    float bow = smoothstep(.0,1.,back)*exp(-back*.05)*smoothstep(.75+back*.035, .0, abs(side-line));
    // foam against the hull sides
    float hug = smoothstep(.6,0.,abs(side-3.25))*smoothstep(0.,2.,back)*(1.-smoothstep(16.,19.,back));
    // propeller wash behind the transom
    float aft = back - 18.2;
    float wash = smoothstep(0.,.8,aft)*exp(-aft*.035)*smoothstep(1.0+aft*.05, .1, abs(side-2.15+min(aft*.02,.7)));
    float f = bow*smoothstep(.3,.62,n) + hug*smoothstep(.38,.7,fine)*.8 + wash*smoothstep(.22,.6,n*.6+fine*.5)*1.1;
    gl_FragColor = vec4(uTint, clamp(f,0.,1.)*uOn*.9);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`;

export class Sea {
  readonly group = new THREE.Group();
  readonly sun = new THREE.DirectionalLight();
  private ambient = new THREE.HemisphereLight("#fff4e4", "#6d7f80", 0.3);
  private sky: THREE.ShaderMaterial;
  private water: Water;
  private wake: THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>;
  private pmrem: THREE.PMREMGenerator;
  private envs = new Map<Hour, THREE.WebGLRenderTarget>();
  private speed = 0;
  mood: Mood = MOODS.day;

  constructor(private renderer: THREE.WebGLRenderer, private scene: THREE.Scene, low: boolean) {
    this.pmrem = new THREE.PMREMGenerator(renderer);
    this.sky = new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false, fragmentShader: SKY_FRAG,
      vertexShader: "varying vec3 vDir; void main(){ vDir = position; vec4 p = projectionMatrix*vec4(mat3(viewMatrix)*position, 1.); gl_Position = p.xyww; }",
      uniforms: { uZenith: { value: new THREE.Color() }, uMid: { value: new THREE.Color() }, uHorizon: { value: new THREE.Color() }, uGlow: { value: new THREE.Color() }, uSun: { value: new THREE.Vector3() }, uCity: { value: new THREE.Color() }, uWindows: { value: 0 }, uStars: { value: 0 }, uCityOn: { value: 1 } },
    });
    const dome = new THREE.Mesh(new THREE.SphereGeometry(400, 48, 24), this.sky); dome.frustumCulled = false; dome.renderOrder = -1;
    const size = low ? 256 : 640;
    this.water = new Water(new THREE.PlaneGeometry(3000, 3000), { textureWidth: size, textureHeight: size, waterNormals: waterNormals(), sunDirection: new THREE.Vector3(), sunColor: 0xffffff, waterColor: 0x06485a, distortionScale: 2.4, fog: true });
    this.water.rotation.x = -Math.PI / 2; this.water.material.uniforms.size.value = 7.5;
    this.wake = new THREE.Mesh(new THREE.PlaneGeometry(84, 40), new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, fragmentShader: WAKE_FRAG, uniforms: { uT: { value: 0 }, uOn: { value: 0 }, uTint: { value: new THREE.Color("#fff") } },
      vertexShader: "varying vec2 vP; void main(){ vec4 w = modelMatrix*vec4(position,1.); vP = w.xz; gl_Position = projectionMatrix*viewMatrix*w; }",
    }));
    this.wake.rotation.x = -Math.PI / 2; this.wake.position.set(-32, 0.035, 0);

    this.sun.castShadow = true;
    this.sun.shadow.mapSize.setScalar(low ? 1024 : 2048);
    const c = this.sun.shadow.camera; c.left = -12; c.right = 12; c.top = 10; c.bottom = -10; c.near = 1; c.far = 70;
    this.sun.shadow.bias = -0.0022; this.sun.shadow.radius = 2.5;
    this.group.add(dome, this.water, this.wake, this.ambient);
    scene.add(this.group);
    scene.fog = new THREE.Fog("#fff", 160, 900);
  }

  set(hour: Hour) {
    const m = (this.mood = MOODS[hour]), u = this.sky.uniforms;
    u.uZenith.value.set(m.zenith); u.uMid.value.set(m.mid); u.uHorizon.value.set(m.horizon); u.uGlow.value.set(m.glow); u.uCity.value.set(m.city);
    u.uWindows.value = m.windows; u.uStars.value = m.stars;
    const dir = new THREE.Vector3().setFromSphericalCoords(1, THREE.MathUtils.degToRad(90 - m.sun[0]), THREE.MathUtils.degToRad(m.sun[1]));
    u.uSun.value.copy(dir);
    this.sun.position.copy(dir).multiplyScalar(36); this.sun.color.set(m.sunColor); this.sun.intensity = m.sunPower;
    this.ambient.intensity = m.ambient;
    const w = this.water.material.uniforms;
    w.sunDirection.value.copy(dir); w.sunColor.value.set(m.sunColor).multiplyScalar(hour === "night" ? 0.35 : 0.8); w.waterColor.value.set(m.water);
    (this.scene.fog as THREE.Fog).color.set(m.horizon);
    this.wake.material.uniforms.uTint.value.set(hour === "night" ? "#7f94a8" : hour === "sunset" ? "#ffe9d6" : "#ffffff");
    this.renderer.toneMappingExposure = m.exposure;

    let env = this.envs.get(hour);
    if (!env) {
      u.uCityOn.value = 0;
      const s = new THREE.Scene(), tone = this.renderer.toneMapping;
      const soft = this.sky.clone(), grey = new THREE.Color(m.horizon); // calmer sky for reflections, so white stays white
      soft.uniforms.uZenith.value.lerp(grey, 0.5); soft.uniforms.uMid.value.lerp(grey, 0.5);
      s.add(new THREE.Mesh(new THREE.SphereGeometry(400, 32, 16), soft));
      const floor = new THREE.Mesh(new THREE.CircleGeometry(390, 24), new THREE.MeshBasicMaterial({ color: new THREE.Color(m.water).lerp(new THREE.Color(m.horizon), 0.3) })); floor.rotation.x = -Math.PI / 2; floor.position.y = -6; s.add(floor);
      this.renderer.toneMapping = THREE.NoToneMapping;
      this.envs.set(hour, (env = this.pmrem.fromScene(s, 0.02, 0.1, 1000)));
      this.renderer.toneMapping = tone; u.uCityOn.value = 1;
    }
    this.scene.environment = env.texture; this.scene.environmentIntensity = m.env;
  }

  /** speed: 0 at anchor, 1 under way */
  tick(dt: number, target: number) {
    this.speed += (target - this.speed) * Math.min(1, dt * 1.4);
    this.water.material.uniforms.time.value += dt * (0.35 + this.speed * 0.5);
    this.wake.material.uniforms.uT.value += dt * this.speed;
    this.wake.material.uniforms.uOn.value = this.speed; this.wake.visible = this.speed > 0.02;
  }

  dispose() { this.envs.forEach((e) => e.dispose()); this.pmrem.dispose(); this.water.geometry.dispose(); this.water.material.dispose(); }
}
