"use client";
import { useMemo, useRef } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { OrbitControls, Sky, ContactShadows } from "@react-three/drei";
import * as THREE from "three";

export type ModuleKind = "majlis" | "office" | "chalet";
export type Finish = "teak" | "oak" | "charcoal";
export type Hour = "day" | "dusk" | "night";

export type SceneProps = { kind: ModuleKind; length: number; width: number; finish: Finish; hour: Hour; animate: boolean; lowPower: boolean };

const FINISH: Record<Finish, string> = { teak: "#9b6a43", oak: "#cdb08a", charcoal: "#2c2f31" };
const HOURS: Record<Hour, { sun: [number, number, number]; light: string; intensity: number; amb: number; water: [string, string]; sky: string; glow: number }> = {
  day: { sun: [60, 40, 30], light: "#fff6e8", intensity: 2.4, amb: 0.7, water: ["#063a44", "#2fa7a3"], sky: "#cfe8f0", glow: 0 },
  dusk: { sun: [80, 6, -40], light: "#ffb37a", intensity: 2.0, amb: 0.45, water: ["#071c27", "#2c5b66"], sky: "#c99486", glow: 0.7 },
  night: { sun: [-40, -8, -60], light: "#9bb7ff", intensity: 0.35, amb: 0.18, water: ["#02070a", "#0e2632"], sky: "#1b2a3c", glow: 1.6 },
};

/** Sum-of-sines swell, shared by the water shader and the floating module so they move together. */
function swell(x: number, z: number, t: number) {
  return Math.sin(x * 0.18 + t * 0.9) * 0.09 + Math.sin(z * 0.23 + t * 0.7) * 0.07 + Math.sin((x + z) * 0.6 + t * 1.3) * 0.035;
}

const waterVert = /* glsl */ `
  uniform float uTime; varying vec3 vPos; varying float vH;
  float swell(vec2 p, float t){ return sin(p.x*.18+t*.9)*.09 + sin(p.y*.23+t*.7)*.07 + sin((p.x+p.y)*.6+t*1.3)*.035 + sin(p.x*1.4-t*2.)*.015 + sin(p.y*1.9+t*2.3)*.012; }
  void main(){
    vec3 p = position; vec2 w = vec2(p.x, -p.y);
    float h = swell(w, uTime); p.z += h; vH = h;
    vec4 wp = modelMatrix * vec4(p,1.); vPos = wp.xyz;
    gl_Position = projectionMatrix * viewMatrix * wp;
  }`;
const waterFrag = /* glsl */ `
  uniform vec3 uDeep; uniform vec3 uShallow; uniform vec3 uSky; uniform vec3 uSun; uniform vec3 uSunCol; uniform float uTime;
  varying vec3 vPos; varying float vH;
  void main(){
    vec3 dx = dFdx(vPos), dy = dFdy(vPos); vec3 n = normalize(cross(dx, dy));
    if (n.y < 0.) n = -n;
    // fine ripples for sparkle
    n = normalize(n + vec3(sin(vPos.x*2.7+uTime*2.1)*.05 + sin(vPos.z*5.3-uTime*3.)*.025, 0., cos(vPos.z*2.3-uTime*1.7)*.05 + cos(vPos.x*4.9+uTime*2.6)*.025));
    vec3 v = normalize(cameraPosition - vPos);
    float fres = .04 + .96 * pow(1. - max(dot(n, v), 0.), 5.);
    vec3 body = mix(uDeep, uShallow, clamp(vH*3. + .45, 0., 1.));
    vec3 col = mix(body, uSky, clamp(fres*1.3, 0., .85));
    vec3 r = reflect(-normalize(uSun), n);
    float spec = pow(max(dot(r, v), 0.), 260.);
    col += uSunCol * spec * 2.2;
    float dist = length(vPos.xz); col = mix(col, uSky*.7 + uDeep*.3, smoothstep(35., 95., dist));
    gl_FragColor = vec4(col, 1.);
    #include <colorspace_fragment>
  }`;

function Water({ hour, animate, lowPower }: { hour: Hour; animate: boolean; lowPower: boolean }) {
  const mat = useRef<THREE.ShaderMaterial>(null);
  const h = HOURS[hour];
  const uniforms = useMemo(() => ({
    uTime: { value: 0 }, uDeep: { value: new THREE.Color() }, uSky: { value: new THREE.Color() }, uShallow: { value: new THREE.Color() },
    uSun: { value: new THREE.Vector3() }, uSunCol: { value: new THREE.Color() },
  }), []);
  useFrame((_, dt) => {
    const u = mat.current!.uniforms;
    if (animate) u.uTime.value += dt;
    (u.uDeep.value as THREE.Color).lerp(new THREE.Color(h.water[0]), 0.06);
    (u.uShallow.value as THREE.Color).lerp(new THREE.Color(h.water[1]), 0.06);
    (u.uSky.value as THREE.Color).lerp(new THREE.Color(h.sky), 0.06);
    (u.uSunCol.value as THREE.Color).lerp(new THREE.Color(h.light), 0.06);
    (u.uSun.value as THREE.Vector3).lerp(new THREE.Vector3(...h.sun).normalize(), 0.06);
  });
  const seg = lowPower ? 96 : 220;
  return (
    <mesh rotation-x={-Math.PI / 2}>
      <planeGeometry args={[200, 200, seg, seg]} />
      <shaderMaterial ref={mat} vertexShader={waterVert} fragmentShader={waterFrag} uniforms={uniforms} extensions={{ derivatives: true } as never} />
    </mesh>
  );
}

function Module({ kind, length, width, finish, hour, animate }: Omit<SceneProps, "lowPower">) {
  const g = useRef<THREE.Group>(null);
  const t = useRef(0);
  const size = useRef(new THREE.Vector2(length, width));
  const deck = useRef<THREE.Group>(null);
  const wood = FINISH[finish];
  const glow = HOURS[hour].glow;
  const cabinH = kind === "office" ? 3.2 : 2.9;
  const roofOver = kind === "office" ? 1.6 : 0.9;
  const slats = useMemo(() => Array.from({ length: 9 }, (_, i) => i), []);
  const panels = useMemo(() => Array.from({ length: 12 }, (_, i) => i), []);

  useFrame((_, dt) => {
    if (animate) t.current += dt;
    const tt = t.current;
    // gently ease between sizes when the visitor changes module type
    size.current.lerp(new THREE.Vector2(length, width), 0.08);
    deck.current!.scale.set(size.current.x, 1, size.current.y);
    const y = swell(0, 0, tt);
    g.current!.position.y = 0.35 + y * 0.6;
    g.current!.rotation.z = (swell(1.5, 0, tt) - swell(-1.5, 0, tt)) * 0.05;
    g.current!.rotation.x = (swell(0, 1.5, tt) - swell(0, -1.5, tt)) * 0.05;
  });

  return (
    <group ref={g}>
      {/* unit-sized parts scaled by the deck group so one geometry fits every module */}
      <group ref={deck}>
        <mesh position={[0, -0.35, 0]} castShadow receiveShadow>
          <boxGeometry args={[1, 0.7, 1]} />
          <meshStandardMaterial color="#1b2326" roughness={0.6} metalness={0.2} />
        </mesh>
        <mesh position={[0, 0.06, 0]} receiveShadow castShadow>
          <boxGeometry args={[1.02, 0.12, 1.02]} />
          <meshStandardMaterial color={wood} roughness={0.75} />
        </mesh>
        {/* glazed cabin, inset from the deck edge */}
        <mesh position={[0, 0.12 + cabinH / 2, 0]} scale={[0.72, cabinH, 0.7]}>
          <boxGeometry args={[1, 1, 1]} />
          <meshPhysicalMaterial color="#a9d4da" roughness={0.04} metalness={0.3} transparent opacity={0.28} emissive="#ffcf91" emissiveIntensity={glow * 0.3} depthWrite={false} />
        </mesh>
        {/* window mullions along the long sides */}
        {[-0.35, 0.35].map((z) => Array.from({ length: 7 }, (_, i) => (
          <mesh key={`${z}-${i}`} position={[-0.36 + i * 0.12, 0.12 + cabinH / 2, z]} scale={[0.006, cabinH, 0.01]}>
            <boxGeometry args={[1, 1, 1]} />
            <meshStandardMaterial color="#e9e4dc" roughness={0.4} />
          </mesh>
        )))}
        {/* interior warm volume to read as furnished space at night */}
        {/* majlis-style seating along both long walls, a low table between */}
        {[-0.25, 0.25].map((z) => (
          <mesh key={z} position={[0, 0.34, z]} scale={[0.6, 0.45, 0.1]} castShadow>
            <boxGeometry args={[1, 1, 1]} />
            <meshStandardMaterial color="#e8dccb" emissive="#ffb35c" emissiveIntensity={glow * 0.35} roughness={0.95} />
          </mesh>
        ))}
        <mesh position={[0, 0.3, 0]} scale={[0.3, 0.3, 0.12]} castShadow>
          <boxGeometry args={[1, 1, 1]} />
          <meshStandardMaterial color="#3a2a1e" roughness={0.6} />
        </mesh>
        <pointLight position={[0, 2.2, 0]} intensity={glow * 25} distance={14} color="#ffb768" />
        {/* timber end walls */}
        {[-1, 1].map((s) => (
          <group key={s} position={[s * 0.36, 0.12 + cabinH / 2, 0]}>
            {slats.map((i) => (
              <mesh key={i} position={[0, 0, -0.33 + i * (0.66 / 8)]} scale={[0.012, cabinH, 0.045]} castShadow>
                <boxGeometry args={[1, 1, 1]} />
                <meshStandardMaterial color={wood} roughness={0.7} />
              </mesh>
            ))}
          </group>
        ))}
        {/* roof slab with overhang */}
        <mesh position={[0, 0.12 + cabinH + 0.12, 0]} scale={[0.72 + roofOver / length, 0.24, 0.7 + roofOver / width]} castShadow>
          <boxGeometry args={[1, 1, 1]} />
          <meshStandardMaterial color={kind === "office" ? "#f4f2ee" : "#ece7df"} roughness={0.5} />
        </mesh>
        {kind === "majlis" && panels.map((i) => (
          <mesh key={i} position={[-0.3 + (i % 6) * 0.12, 0.12 + cabinH + 0.27, -0.15 + Math.floor(i / 6) * 0.3]} scale={[0.1, 0.03, 0.26]}>
            <boxGeometry args={[1, 1, 1]} />
            <meshStandardMaterial color="#132b45" metalness={0.6} roughness={0.25} />
          </mesh>
        ))}
        {/* deck lights */}
        {[-0.48, 0.48].map((x) => [-0.48, 0.48].map((z) => (
          <mesh key={`${x}${z}`} position={[x, 0.16, z]} scale={[0.02, 0.06, 0.02]}>
            <boxGeometry args={[1, 1, 1]} />
            <meshStandardMaterial color="#fff" emissive="#ffd59a" emissiveIntensity={0.3 + glow * 2} />
          </mesh>
        )))}
      </group>
    </group>
  );
}

function Lights({ hour }: { hour: Hour }) {
  const d = useRef<THREE.DirectionalLight>(null);
  const a = useRef<THREE.AmbientLight>(null);
  const h = HOURS[hour];
  useFrame(() => {
    d.current!.position.lerp(new THREE.Vector3(...h.sun).normalize().multiplyScalar(30), 0.06);
    d.current!.color.lerp(new THREE.Color(h.light), 0.06);
    d.current!.intensity += (h.intensity - d.current!.intensity) * 0.06;
    a.current!.intensity += (h.amb - a.current!.intensity) * 0.06;
  });
  return (
    <>
      <ambientLight ref={a} intensity={h.amb} />
      <hemisphereLight args={["#bfe6ff", "#0b1214", 0.35]} />
      <directionalLight ref={d} castShadow intensity={h.intensity} shadow-mapSize={[1024, 1024]} shadow-camera-left={-15} shadow-camera-right={15} shadow-camera-top={15} shadow-camera-bottom={-15} />
    </>
  );
}

export default function FloatingScene(props: SceneProps & { active: boolean }) {
  const { hour, animate, lowPower, active } = props;
  const h = HOURS[hour];
  return (
    <Canvas
      shadows={!lowPower}
      dpr={lowPower ? 1 : [1, 1.75]}
      frameloop={active && animate ? "always" : "demand"}
      camera={{ position: [17, 6.5, 19], fov: 34 }}
      gl={{ antialias: !lowPower, powerPreference: "high-performance" }}
      aria-hidden="true"
    >
      <color attach="background" args={[hour === "night" ? "#05090d" : hour === "dusk" ? "#3a2e35" : "#9fc6d6"]} />
      <fog attach="fog" args={[hour === "night" ? "#05090d" : hour === "dusk" ? "#c98a70" : "#cfe8f0", 50, 140]} />
      {hour !== "night" && <Sky sunPosition={h.sun} turbidity={hour === "dusk" ? 8 : 3} rayleigh={hour === "dusk" ? 3 : 1} mieCoefficient={0.005} mieDirectionalG={0.85} distance={4500} />}
      <Lights hour={hour} />
      <Water hour={hour} animate={animate} lowPower={lowPower} />
      <Module {...props} />
      {!lowPower && <ContactShadows position={[0, 0.02, 0]} opacity={0.25} scale={40} blur={2.5} far={4} />}
      <OrbitControls enableZoom={false} enablePan={false} autoRotate={animate} autoRotateSpeed={0.5} minPolarAngle={0.6} maxPolarAngle={1.35} target={[0, 1.4, 0]} />
    </Canvas>
  );
}
