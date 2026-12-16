"use client";
import { useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import Image from "next/image";
import type { Finish, Hour, ModuleKind } from "./FloatingScene";

const FloatingScene = dynamic(() => import("./FloatingScene"), { ssr: false });

const KINDS: { id: ModuleKind; label: string; dims: [number, number]; note: string }[] = [
  { id: "majlis", label: "Solar Floating Majlis", dims: [12, 4.8], note: "Solar-electric · 12 guests · cruises under its own power" },
  { id: "office", label: "Floating Office", dims: [16, 8], note: "128 m² · reception, lounge, private offices, meeting room" },
  { id: "chalet", label: "Sea Chalet", dims: [10, 6.5], note: "Suites on the water from 30 to 200 m², for hotels & resorts" },
];
const FINISHES: { id: Finish; label: string; hex: string }[] = [
  { id: "teak", label: "Teak", hex: "#9b6a43" },
  { id: "oak", label: "White oak", hex: "#cdb08a" },
  { id: "charcoal", label: "Charcoal", hex: "#2c2f31" },
];
const HOURS: { id: Hour; label: string }[] = [
  { id: "day", label: "Day" }, { id: "dusk", label: "Dusk" }, { id: "night", label: "Night" },
];

function canWebGL() {
  try { const c = document.createElement("canvas"); return !!(c.getContext("webgl2") || c.getContext("webgl")); } catch { return false; }
}

export default function Configurator() {
  const box = useRef<HTMLDivElement>(null);
  const [kind, setKind] = useState<ModuleKind>("majlis");
  const [finish, setFinish] = useState<Finish>("teak");
  const [hour, setHour] = useState<Hour>("dusk");
  const [chaletArea, setChaletArea] = useState(65);
  const [mount, setMount] = useState(false);
  const [active, setActive] = useState(false);
  const [env, setEnv] = useState({ webgl: true, reduce: false, lowPower: false });

  useEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const cores = navigator.hardwareConcurrency || 4;
    const mem = (navigator as Navigator & { deviceMemory?: number }).deviceMemory ?? 8;
    const small = window.matchMedia("(max-width: 767px)").matches;
    const detected = { webgl: canWebGL(), reduce, lowPower: cores <= 4 || mem <= 4 || small };
    // only fetch three.js when the section approaches; pause rendering off-screen
    const io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting) { setEnv(detected); setMount(true); }
      setActive(e.isIntersecting);
    }, { rootMargin: "300px" });
    io.observe(box.current!);
    return () => io.disconnect();
  }, []);

  const k = KINDS.find((x) => x.id === kind)!;
  const dims: [number, number] = kind === "chalet" ? [Math.sqrt(chaletArea * 1.6), Math.sqrt(chaletArea / 1.6)] : k.dims;
  const area = Math.round(dims[0] * dims[1]);

  return (
    <section id="configure" className="relative bg-ink py-24 md:py-36" aria-labelledby="cfg-title">
      <div className="mx-auto max-w-[1600px] px-5 md:px-10">
        <div className="mb-12 grid gap-6 md:grid-cols-2 md:items-end">
          <div>
            <p className="eyebrow mb-5">Custom Line · Design your own</p>
            <h2 id="cfg-title" className="display text-[clamp(2.8rem,7vw,7rem)]">Spaces that <em className="text-lagoon">float.</em></h2>
          </div>
          <p className="max-w-md text-mist text-lg md:justify-self-end">Modular buildings for the water, from a single majlis to offices, showrooms and resorts. Shape a first idea here, then our design team takes it to drawings.</p>
        </div>

        <div className="grid gap-5 lg:grid-cols-[1fr_380px]">
          <div ref={box} className="relative aspect-[4/3] overflow-hidden rounded-[22px] bg-ink-2 md:aspect-[16/9] lg:aspect-auto lg:min-h-[640px]">
            {mount && env.webgl ? (
              <FloatingScene kind={kind} length={dims[0]} width={dims[1]} finish={finish} hour={hour} animate={!env.reduce} lowPower={env.lowPower} active={active} />
            ) : (
              <Image src="/media/majlis-day.webp" alt="The Solar Floating Majlis on the water in daylight" fill sizes="(min-width:1024px) 70vw, 100vw" className="object-cover" />
            )}
            <div className="pointer-events-none absolute left-5 top-5 rounded-full bg-ink/60 px-3 py-1.5 text-sm backdrop-blur">Live 3D preview · drag to orbit</div>
            <div className="pointer-events-none absolute bottom-5 left-5 right-5 flex flex-wrap items-end justify-between gap-3">
              <div>
                <p className="display text-4xl md:text-6xl">{dims[0].toFixed(1)} × {dims[1].toFixed(1)} m</p>
                <p className="text-sm text-bone/80">{area} m² deck · concept massing for early design</p>
              </div>
            </div>
          </div>

          <div className="flex flex-col gap-8 rounded-[22px] border border-white/10 p-6 md:p-8">
            <fieldset>
              <legend className="eyebrow mb-3">Type</legend>
              <div className="flex flex-col gap-2">
                {KINDS.map((x) => (
                  <label key={x.id} className={`flex min-h-14 cursor-pointer flex-col justify-center rounded-2xl border px-4 py-3 transition ${kind === x.id ? "border-lagoon bg-lagoon/10" : "border-white/15 hover:border-white/40"}`}>
                    <input type="radio" name="kind" value={x.id} checked={kind === x.id} onChange={() => setKind(x.id)} className="sr-only" />
                    <span>{x.label}</span>
                    <span className="text-sm text-mist">{x.note}</span>
                  </label>
                ))}
              </div>
            </fieldset>

            {kind === "chalet" && (
              <div>
                <label htmlFor="area" className="eyebrow mb-3 flex justify-between"><span>Suite size</span><span className="text-bone">{chaletArea} m²</span></label>
                <input id="area" type="range" min={30} max={200} step={5} value={chaletArea} onChange={(e) => setChaletArea(+e.target.value)} className="w-full accent-[#6fd3c6] h-11" />
              </div>
            )}

            <fieldset>
              <legend className="eyebrow mb-3">Cladding</legend>
              <div className="flex flex-wrap gap-2">
                {FINISHES.map((f) => (
                  <button key={f.id} onClick={() => setFinish(f.id)} aria-pressed={finish === f.id} className={`flex min-h-11 items-center gap-2 whitespace-nowrap rounded-full border px-3 text-sm transition ${finish === f.id ? "border-lagoon" : "border-white/15 hover:border-white/40"}`}>
                    <span className="h-4 w-4 rounded-full border border-white/30" style={{ background: f.hex }} /> {f.label}
                  </button>
                ))}
              </div>
            </fieldset>

            <fieldset>
              <legend className="eyebrow mb-3">Light</legend>
              <div className="grid grid-cols-3 gap-1 rounded-full border border-white/15 p-1">
                {HOURS.map((h) => (
                  <button key={h.id} onClick={() => setHour(h.id)} aria-pressed={hour === h.id} className={`min-h-10 rounded-full text-sm transition ${hour === h.id ? "bg-bone text-ink" : "hover:bg-white/10"}`}>{h.label}</button>
                ))}
              </div>
            </fieldset>

            <a href={`#contact`} data-interest={k.label} className="btn btn-light mt-auto justify-center">Start this design <span aria-hidden>→</span></a>
          </div>
        </div>
      </div>
    </section>
  );
}
