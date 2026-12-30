"use client";
/* eslint-disable @next/next/no-img-element -- images here are canvas data URLs or sit under the 3D view */
import { useCallback, useEffect, useMemo, useRef, useState, type PointerEvent as RPointer } from "react";
import {
  DRIVES, EXTRAS, FINISHES, ITEMS, PRESETS, SPECS, STANDARD, ZONES,
  countSeats, decode, describe, encode, itemById, itemsFor, place, swatch, zoneById,
  type Build, type Deck, type FinishGroup, type Item, type Status,
} from "./catalog";
import type { Hour } from "./three/environment";
import type { Hotspot, Stage, Step, View } from "./three/stage";
import "./studio.css";

const STEPS: { id: Step; label: string }[] = [
  { id: "exterior", label: "Exterior" }, { id: "main", label: "Main deck" }, { id: "fly", label: "Flybridge" }, { id: "systems", label: "Equipment" }, { id: "final", label: "Final view" },
];
const VIEWS: { id: View; label: string }[] = [
  { id: "bow", label: "Bow" }, { id: "side", label: "Side" }, { id: "stern", label: "Stern" }, { id: "above", label: "Above" }, { id: "saloon", label: "Saloon" }, { id: "master", label: "Master" }, { id: "flybridge", label: "Flybridge" },
];
const HOURS: { id: Hour; label: string }[] = [{ id: "day", label: "Day" }, { id: "sunset", label: "Sunset" }, { id: "night", label: "Night" }];
const STATUS: Record<Status, string> = { included: "Included", option: "Option", request: "On request" };
const WHATSAPP = "97337029000"; // published on v-marine.com
const KEY = "rise60-studio";
const isDeck = (s: Step): s is Deck => s === "main" || s === "fly" || s === "systems";

const Tag = ({ s }: { s: Status }) => <span className={`tag tag-${s}`}>{STATUS[s]}</span>;

/** Zones of an item that are on the deck being edited. */
const here = (zones: string[], step: Step) => zones.filter((z) => zoneById(z).deck === step);

function saved(): Build | null {
  try { return decode(location.hash) ?? decode(localStorage.getItem(KEY) ?? ""); } catch { return null; }
}

export interface StudioProps { logo: string; fallback: string; home?: string }

export default function Studio({ logo, fallback, home }: StudioProps) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const stage = useRef<Stage | null>(null);
  const spots = useRef(new Map<string, HTMLElement>());
  const places = useRef<Hotspot[]>([]);
  const panel = useRef<HTMLElement>(null);

  const [ready, setReady] = useState<"loading" | "ok" | "none">("loading");
  const [step, setStep] = useState<Step>("intro");
  const [hist, setHist] = useState<{ past: Build[]; now: Build; next: Build[] }>({ past: [], now: STANDARD, next: [] });
  const [armed, setArmed] = useState<string | null>(null);
  const [zone, setZone] = useState<string | null>(null);
  const [toast, setToast] = useState("");
  const [thumbs, setThumbs] = useState<Record<string, string>>({});
  const [hour, setHour] = useState<Hour>("sunset");
  const [moving, setMoving] = useState(true);
  const [view, setView] = useState<View>("bow");
  const [film, setFilm] = useState(false);
  const [compare, setCompare] = useState(false);
  const [plans, setPlans] = useState<{ main: string; fly: string } | null>(null);
  const [drag, setDrag] = useState<{ id: string; x: number; y: number } | null>(null);
  const build = hist.now;

  const commit = useCallback((b: Build, say?: string) => {
    setHist((h) => (encode(h.now) === encode(b) ? h : { past: [...h.past.slice(-60), h.now], now: b, next: [] }));
    if (say) setToast(say);
  }, []);
  const undo = () => setHist((h) => (h.past.length ? { past: h.past.slice(0, -1), now: h.past[h.past.length - 1], next: [h.now, ...h.next] } : h));
  const redo = () => setHist((h) => (h.next.length ? { past: [...h.past, h.now], now: h.next[0], next: h.next.slice(1) } : h));

  /** Canvas area covered by the panel (right) and by the final view controls (bottom), in px. */
  const inset = (): [number, number] => {
    const p = panel.current, narrow = matchMedia("(max-width: 860px)").matches;
    return [p && !narrow ? p.offsetWidth : 0, document.querySelector(".studio.step-final") ? 96 : 0];
  };

  /* ---- scene ---- */
  useEffect(() => {
    let dead = false, s: Stage | null = null;
    const narrow = matchMedia("(max-width: 860px)"), still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const mem = (navigator as Navigator & { deviceMemory?: number }).deviceMemory ?? 8;
    const low = narrow.matches || (navigator.hardwareConcurrency || 4) <= 4 || mem <= 4;
    const size = () => s?.setInset(...inset());
    const vis = () => (document.hidden ? s?.stop() : s?.start());
    const ro = new ResizeObserver(size);
    (async () => {
      const first = saved(); if (first) setHist({ past: [], now: first, next: [] });
      try {
        const { Stage: S } = await import("./three/stage");
        if (dead) return;
        s = new S({
          canvas: canvas.current!, logo, low, still,
          onHotspots: (list) => {
            places.current = list;
            for (const h of list) { const el = spots.current.get(h.id); if (el) { el.style.transform = `translate(${h.x.toFixed(1)}px, ${h.y.toFixed(1)}px)`; el.style.visibility = h.visible ? "visible" : "hidden"; el.classList.toggle("flip", h.x > canvas.current!.clientWidth - inset()[0] - 210); } }
          },
        });
        s.onFilmEnd = () => { setFilm(false); setView("bow"); };
        if (first) s.setBuild(first, true);
        stage.current = s; if (still) setMoving(false);
        ro.observe(canvas.current!.parentElement!); size(); s.start(); setReady("ok");
        document.addEventListener("visibilitychange", vis);
        setTimeout(() => { if (!dead && s) try { setThumbs(s.thumbnails()); } catch { /* cards keep their text */ } }, 350);
      } catch (e) { console.warn("3D view unavailable:", e); if (!dead) setReady("none"); }
    })();
    return () => { dead = true; ro.disconnect(); document.removeEventListener("visibilitychange", vis); s?.dispose(); stage.current = null; };
  }, [logo]);

  useEffect(() => { stage.current?.setBuild(compare ? STANDARD : build); }, [build, compare, ready]);
  useEffect(() => { try { localStorage.setItem(KEY, encode(build)); } catch { /* private mode */ } }, [build]);
  useEffect(() => {
    const s = stage.current; if (!s) return;
    s.setInset(...inset());
    s.setStep(step);
  }, [step, ready]);
  useEffect(() => { stage.current?.setHour(step === "intro" || step === "final" ? hour : "day"); }, [hour, step, ready]);
  useEffect(() => { stage.current?.setMoving(moving); }, [moving, ready]);
  useEffect(() => { stage.current?.setOffered(armed ? here(itemById(armed).zones, step) : zone ? [zone] : [], zone); }, [armed, zone, step, ready]);
  useEffect(() => { if (!toast) return; const t = setTimeout(() => setToast(""), 5000); return () => clearTimeout(t); }, [toast]);

  // deck plans are drawn from the finished model once the final view opens
  const code = encode(build);
  useEffect(() => {
    if (step !== "final" || ready !== "ok") return;
    const t = setTimeout(() => { const s = stage.current; if (s) setPlans({ main: s.planImage("main"), fly: s.planImage("fly") }); }, 900);
    return () => clearTimeout(t);
  }, [step, code, ready]);

  const go = (s: Step) => { setStep(s); setArmed(null); setZone(null); setCompare(false); setFilm(false); setView("bow"); panel.current?.scrollTo({ top: 0 }); };
  const install = useCallback((zoneId: string, id: string | null) => {
    const was = build.placed[zoneId];
    commit(place(build, zoneId, id), id ? `${itemById(id).name} installed: ${zoneById(zoneId).name}` : `${was ? itemById(was).name : "Item"} removed`);
    setArmed(null); setZone(null);
  }, [build, commit]);

  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") { setArmed(null); setZone(null); }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z" && !(e.target instanceof HTMLInputElement)) { e.preventDefault(); if (e.shiftKey) redo(); else undo(); }
    };
    addEventListener("keydown", key); return () => removeEventListener("keydown", key);
  }, []);

  /* ---- drag a card onto the boat (mouse and pen; touch taps instead) ---- */
  const startDrag = (e: RPointer, id: string) => {
    if (e.pointerType === "touch" || e.button) return;
    const x0 = e.clientX, y0 = e.clientY; let on = false;
    const near = (x: number, y: number) => {
      const r = canvas.current!.getBoundingClientRect(); let best: string | null = null, d = 150;
      for (const h of places.current) if (h.visible && itemById(id).zones.includes(h.id)) { const k = Math.hypot(h.x + r.left - x, h.y + r.top - y); if (k < d) { d = k; best = h.id; } }
      return x < r.right && x > r.left ? best : null;
    };
    const move = (ev: PointerEvent) => {
      if (!on && Math.hypot(ev.clientX - x0, ev.clientY - y0) > 7) { on = true; setZone(null); setArmed(id); }
      if (on) { setDrag({ id, x: ev.clientX, y: ev.clientY }); stage.current?.setOffered(here(itemById(id).zones, step), near(ev.clientX, ev.clientY)); }
    };
    const up = (ev: PointerEvent) => {
      removeEventListener("pointermove", move); removeEventListener("pointerup", up); setDrag(null);
      if (!on) return;
      const swallow = (c: Event) => { c.stopPropagation(); c.preventDefault(); };
      addEventListener("click", swallow, true); setTimeout(() => removeEventListener("click", swallow, true), 60);
      const z = near(ev.clientX, ev.clientY); if (z) install(z, id);
    };
    addEventListener("pointermove", move); addEventListener("pointerup", up);
  };

  const deckZones = useMemo(() => (isDeck(step) ? ZONES.filter((z) => z.deck === step) : []), [step]);
  const deckItems = useMemo(() => ITEMS.filter((i) => i.zones.some((z) => deckZones.some((d) => d.id === z))), [deckZones]);
  const idx = STEPS.findIndex((s) => s.id === step), next = STEPS[idx + 1];

  const card = (i: Item) => {
    const on = ZONES.filter((z) => build.placed[z.id] === i.id && z.deck === step), open = armed === i.id;
    const fits = i.zones.filter((z) => zoneById(z).deck === step);
    return (
      <li key={i.id} className={`card${open ? " open" : ""}${on.length ? " on" : ""}`}>
        <button type="button" className="card-main" aria-expanded={open} onPointerDown={(e) => startDrag(e, i.id)} onClick={() => { setZone(null); setArmed(open ? null : i.id); }}>
          <span className="thumb">{thumbs[i.id] && <img src={thumbs[i.id]} alt="" width={120} height={84} draggable={false} />}</span>
          <span className="card-text"><b>{i.name}</b><small>{i.note}</small><span className="meta"><Tag s={i.status} />{on.length > 0 && <span className="aboard">On board{on.length > 1 ? ` ×${on.length}` : ""}</span>}</span></span>
        </button>
        {open && <div className="where"><p>Where should it go?</p>{fits.map((z) => {
          const cur = build.placed[z], here = cur === i.id;
          return <button type="button" key={z} className="place" onClick={() => install(z, here ? null : i.id)} onPointerEnter={() => stage.current?.setOffered(fits, z)} onPointerLeave={() => stage.current?.setOffered(fits, null)}>
            <span>{zoneById(z).name}</span><em>{here ? "Remove" : cur ? `Replaces ${itemById(cur).name.toLowerCase()}` : "Install"}</em></button>;
        })}</div>}
      </li>
    );
  };

  const swatches = (g: FinishGroup) => (
    <fieldset key={g.key} className="finish"><legend>{g.name}<span>{swatch(g.key, build.finish[g.key]).name}<Tag s={swatch(g.key, build.finish[g.key]).status} /></span></legend>
      <div className="swatches">{g.options.map((o) => <label key={o.id} title={o.name}><input type="radio" name={g.key} checked={build.finish[g.key] === o.id} onChange={() => commit({ ...build, finish: { ...build.finish, [g.key]: o.id } })} /><i style={{ background: o.hex }} /><span className="sr">{o.name}</span></label>)}</div>
    </fieldset>
  );

  const toggle = (id: string) => commit({ ...build, extras: build.extras.includes(id) ? build.extras.filter((x) => x !== id) : EXTRAS.filter((e) => e.id === id || build.extras.includes(e.id)).map((e) => e.id) });

  return (
    <div className={`studio step-${step} gl-${ready}`}>
      <header className="bar">
        <a className="brand" href={home ?? "#"} onClick={home ? undefined : (e) => { e.preventDefault(); go("intro"); }} aria-label="Rise 60 Studio, V-Marine">
          <img src={logo} alt="" width={33} height={26} /><span>Rise 60 Studio</span>
        </a>
        {step !== "intro" && <>
          <nav aria-label="Design steps"><ol>{STEPS.map((s) => <li key={s.id}><button type="button" aria-current={s.id === step ? "step" : undefined} onClick={() => go(s.id)}>{s.label}</button></li>)}</ol></nav>
          <div className="tools">
            <button type="button" onClick={undo} disabled={!hist.past.length} aria-label="Undo"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 7 4.5 11.5 9 16M5 11.5h9a5 5 0 0 1 0 10h-2" /></svg></button>
            <button type="button" onClick={redo} disabled={!hist.next.length} aria-label="Redo"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m15 7 4.5 4.5L15 16M19 11.5h-9a5 5 0 0 0 0 10h2" /></svg></button>
          </div>
        </>}
      </header>

      <main id="main" className="view">
        <div className="canvas">
          {ready !== "ok" && <img className="poster" src={fallback} alt="Rise 60 under way" />}
          <canvas ref={canvas} role="img" aria-label="3D model of your Rise 60. Drag to turn it, scroll or pinch to zoom." />
        </div>

        {step === "intro" && <section className="intro">
          <h1>Design your Rise 60</h1>
          <p>Choose what goes on board, place it on the real deck plan, then see your finished boat at sea.</p>
          <div className="intro-actions"><button type="button" className="btn primary" onClick={() => go("exterior")}>Start designing</button><button type="button" className="btn" onClick={() => { go("final"); }}>See the finished boat</button></div>
          <dl>{SPECS.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
        </section>}

        {isDeck(step) && ready === "ok" && <div className={`spots${armed ? " arming" : ""}`}>
          {deckZones.map((z) => {
            const fit = armed ? itemById(armed).zones.includes(z.id) : true, cur = build.placed[z.id];
            return <div key={z.id} className="spot" ref={(el) => { if (el) spots.current.set(z.id, el); else spots.current.delete(z.id); }}>
              {fit && <button type="button" className={cur ? "full" : "empty"} aria-pressed={zone === z.id} onClick={() => (armed ? install(z.id, armed) : setZone(zone === z.id ? null : z.id))}>
                <i aria-hidden="true" /><span>{armed ? `Place: ${z.name}` : z.name}</span></button>}
            </div>;
          })}
          {step === "systems" && EXTRAS.filter((e) => build.extras.includes(e.id) && !armed).map((e) => <div key={e.id} className="spot note" ref={(el) => { if (el) spots.current.set(e.id, el); else spots.current.delete(e.id); }}><p>{e.name}</p></div>)}
        </div>}

        {step === "final" && ready === "ok" && <div className="director">
          <div className="seg" role="group" aria-label="View">{VIEWS.map((v) => <button type="button" key={v.id} aria-pressed={!film && view === v.id} onClick={() => { setView(v.id); setFilm(false); stage.current?.setView(v.id); }}>{v.label}</button>)}</div>
          <div className="row">
            <div className="seg" role="group" aria-label="Time of day">{HOURS.map((h) => <button type="button" key={h.id} aria-pressed={hour === h.id} onClick={() => setHour(h.id)}>{h.label}</button>)}</div>
            <div className="seg" role="group" aria-label="Sea"><button type="button" aria-pressed={!moving} onClick={() => setMoving(false)}>At anchor</button><button type="button" aria-pressed={moving} onClick={() => setMoving(true)}>Under way</button></div>
            <button type="button" className="btn small" onClick={() => { if (film) { stage.current?.stopFilm(); stage.current?.setView("bow"); } else { stage.current?.playFilm(); setFilm(true); } }}>{film ? "Stop film" : "Play film"}</button>
          </div>
        </div>}
        {compare && <p className="comparing">V-Marine&apos;s standard Rise 60</p>}
        <p className={`toast${toast ? " show" : ""}`} role="status">{toast}{toast && hist.past.length > 0 && <button type="button" onClick={() => { undo(); setToast(""); }}>Undo</button>}</p>
      </main>

      {step !== "intro" && <aside ref={panel} className="panel" aria-label="Options">
        {step === "exterior" && <>
          <h2>Exterior</h2>
          <p className="lead">Start from a ready design, or colour it yourself.</p>
          <div className="presets">{PRESETS.map((p) => <button type="button" key={p.id} aria-pressed={encode(p.build) === code} onClick={() => commit(p.build, `${p.name} design loaded`)}><span className="chips">{(["hull", "accent", "cladding", "fabric"] as const).map((k) => <i key={k} style={{ background: swatch(k, p.build.finish[k]).hex }} />)}</span><b>{p.name}</b><small>{p.note}</small></button>)}</div>
          {FINISHES.filter((g) => g.where === "exterior").map(swatches)}
          <fieldset className="choices"><legend>Drive</legend>{DRIVES.map((d) => <label key={d.id}><input type="radio" name="drive" checked={build.drive === d.id} onChange={() => commit({ ...build, drive: d.id })} /><span><b>{d.name}</b><small>{d.note}</small></span><Tag s={d.status} /></label>)}</fieldset>
        </>}

        {isDeck(step) && <>
          {zone ? <>
            <button type="button" className="back" onClick={() => setZone(null)}>All items</button>
            <h2>{zoneById(zone).name}</h2>
            <p className="lead">{build.placed[zone] ? `Now: ${itemById(build.placed[zone]!).name}` : "Nothing installed here yet."}</p>
            <ul className="cards">{itemsFor(zone).map((i) => { const here = build.placed[zone] === i.id; return <li key={i.id} className={`card${here ? " on" : ""}`}><button type="button" className="card-main" aria-pressed={here} onClick={() => install(zone, here ? null : i.id)}>
              <span className="thumb">{thumbs[i.id] && <img src={thumbs[i.id]} alt="" width={120} height={84} />}</span>
              <span className="card-text"><b>{i.name}</b><small>{i.note}</small><span className="meta"><Tag s={i.status} /><span className="aboard">{here ? "Remove" : "Install here"}</span></span></span></button></li>; })}</ul>
          </> : <>
            <h2>{STEPS[idx].label}</h2>
            <p className="lead"><span className="fine">Drag an item onto the boat, or select it and pick a place.</span><span className="coarse">Tap an item, then tap where it goes.</span></p>
            <ul className="cards">{deckItems.map(card)}</ul>
            {step === "systems" && <fieldset className="choices"><legend>Built-in equipment</legend>{EXTRAS.map((e) => <label key={e.id}><input type="checkbox" checked={build.extras.includes(e.id)} onChange={() => toggle(e.id)} /><span><b>{e.name}</b><small>{e.note}. {e.where}.</small></span><Tag s={e.status} /></label>)}</fieldset>}
            {step === "main" && <div className="finishes"><h3>Interior finishes</h3>{FINISHES.filter((g) => g.where === "interior").map(swatches)}</div>}
          </>}
        </>}

        {step === "final" && <Summary build={build} code={code} plans={plans} onCompare={ready === "ok" ? setCompare : undefined} onLoad={(b) => commit(b, "Design loaded")} onReset={() => commit(STANDARD, "Back to the standard Rise 60")} />}
        {next && !zone && <div className="next"><button type="button" className="btn primary" onClick={() => go(next.id)}>{next.id === "final" ? "See your Rise 60" : `Next: ${next.label}`}</button></div>}
      </aside>}

      {drag && <div className="ghost" style={{ transform: `translate(${drag.x}px, ${drag.y}px)` }} aria-hidden="true">{thumbs[drag.id] ? <img src={thumbs[drag.id]} alt="" /> : itemById(drag.id).name}</div>}
    </div>
  );
}

/* ---------- build sheet ---------- */
function Summary({ build, code, plans, onCompare, onLoad, onReset }: { build: Build; code: string; plans: { main: string; fly: string } | null; onCompare?: (on: boolean) => void; onLoad: (b: Build) => void; onReset: () => void }) {
  const [copied, setCopied] = useState("");
  const [bad, setBad] = useState(false);
  const rows = ZONES.filter((z) => build.placed[z.id]).map((z, i) => ({ n: i + 1, z, item: itemById(build.placed[z.id]!) }));
  const finishes = FINISHES.map((g) => ({ g, s: swatch(g.key, build.finish[g.key]) }));
  const extras = EXTRAS.filter((e) => build.extras.includes(e.id));
  const drive = DRIVES.find((d) => d.id === build.drive)!;
  const all: Status[] = [...rows.map((r) => r.item.status), ...finishes.map((f) => f.s.status), ...extras.map((e) => e.status), drive.status];
  const count = (s: Status) => all.filter((x) => x === s).length;
  const text = describe(build);
  const copy = async (what: string, v: string) => { try { await navigator.clipboard.writeText(v); setCopied(what); } catch { setCopied("fail"); } };

  const plan = (deck: "main" | "fly", label: string) => <figure className="plan"><figcaption>{label}</figcaption><div>
    {plans ? <img src={plans[deck]} alt={`${label} seen from above with your choices installed`} /> : <span className="drawing">Drawing your plan</span>}
    {plans && rows.filter((r) => r.z.deck === deck).map((r) => <i key={r.z.id} style={{ left: `${((r.z.at[0] + 10.6) / 21) * 100}%`, top: `${((r.z.at[2] + 3.7) / 7.4) * 100}%` }}>{r.n}</i>)}
  </div></figure>;

  return <>
    <h2>Your Rise 60</h2>
    <p className="tally"><span><b>{count("included")}</b> included</span><span><b>{count("option")}</b> options</span><span><b>{count("request")}</b> on request</span></p>
    {onCompare && <button type="button" className="btn wide" onPointerDown={() => onCompare(true)} onPointerUp={() => onCompare(false)} onPointerLeave={() => onCompare(false)} onKeyDown={(e) => { if (e.key === " " || e.key === "Enter") { e.preventDefault(); onCompare(true); } }} onKeyUp={() => onCompare(false)} onBlur={() => onCompare(false)}>Hold to compare with standard</button>}
    {onCompare && <>{plan("main", "Main deck")}{plan("fly", "Flybridge")}</>}
    <h3>Installed on board</h3>
    <ol className="sheet">{rows.map((r) => <li key={r.z.id}><i>{r.n}</i><span><b>{r.item.name}</b><small>{r.z.name}</small></span><Tag s={r.item.status} /></li>)}</ol>
    <h3>Finishes and equipment</h3>
    <ul className="sheet">{finishes.map(({ g, s }) => <li key={g.key}><i className="dot" style={{ background: s.hex }} /><span><b>{s.name}</b><small>{g.name}</small></span><Tag s={s.status} /></li>)}
      <li><i className="dot" /><span><b>{drive.name}</b><small>Drive</small></span><Tag s={drive.status} /></li>
      {extras.map((e) => <li key={e.id}><i className="dot" /><span><b>{e.name}</b><small>{e.where}</small></span><Tag s={e.status} /></li>)}</ul>
    <p className="seats">Seats placed: <b>{countSeats(build)}</b>, counted at about 60 cm each. The Rise 60 is planned for up to 30 guests, subject to the authorities.</p>
    <div className="send">
      <a className="btn primary" href={`https://wa.me/${WHATSAPP}?text=${encodeURIComponent(`Hello V-Marine, please quote this design.\n\n${text}`)}`} target="_blank" rel="noreferrer">Send to V-Marine on WhatsApp</a>
      <button type="button" className="btn wide" onClick={() => copy("sheet", text)}>{copied === "sheet" ? "Build sheet copied" : "Copy build sheet"}</button>
    </div>
    <div className="code"><label htmlFor="design-code">Design code</label><div><output>{code}</output><button type="button" className="btn small" onClick={() => copy("code", code)}>{copied === "code" ? "Copied" : "Copy"}</button></div>
      {copied === "fail" && <p className="err">Copying is blocked here. Select the text and copy it by hand.</p>}
      <form onSubmit={(e) => { e.preventDefault(); const f = e.currentTarget.elements.namedItem("design-code") as HTMLInputElement, b = decode(f.value); setBad(!b); if (b) { onLoad(b); f.value = ""; } }}>
        <input id="design-code" name="design-code" placeholder="Paste a code to open a design" autoComplete="off" spellCheck={false} aria-invalid={bad} /><button type="submit" className="btn small">Open</button></form>
      {bad && <p className="err">That code doesn&apos;t match a Rise 60 design. Check that you copied all of it.</p>}
    </div>
    <button type="button" className="link" onClick={onReset}>Reset to the standard boat</button>
    <p className="fineprint">Concept visual. Colours, sizes and positions are indicative. V-Marine confirms every option, its position and its price in the quotation. Items marked &ldquo;On request&rdquo; need a design check first.</p>
  </>;
}
