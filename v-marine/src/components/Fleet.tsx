"use client";
import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { series, type Series } from "@/lib/data";
import LazyVideo from "./LazyVideo";

gsap.registerPlugin(ScrollTrigger);

function Panel({ s, index }: { s: Series; index: number }) {
  const [active, setActive] = useState(0);
  const model = s.models[active];
  return (
    <article className="fleet-panel relative flex w-full shrink-0 flex-col gap-8 px-5 py-16 md:px-10 lg:h-[100svh] lg:w-screen lg:flex-row lg:items-center lg:gap-14 lg:py-0" aria-labelledby={`s-${s.id}`}>
      <div className="relative aspect-[4/3] w-full overflow-hidden rounded-[22px] lg:aspect-auto lg:h-[72svh] lg:w-[62%]">
        <LazyVideo src={s.video} poster={s.poster} className="absolute inset-0 h-full w-full object-cover" />
        {s.models.length > 1 && (
          <Image key={model.name} src={model.image} alt={`${model.name} on the water`} fill sizes="(min-width:1024px) 60vw, 100vw" className={`object-cover transition-opacity duration-700 ${active === 0 ? "opacity-0" : "opacity-100"}`} />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-ink/60 to-transparent" />
        <div className="absolute bottom-5 left-5 right-5 flex items-end justify-between text-sm">
          <span className="rounded-full bg-ink/60 px-3 py-1.5 backdrop-blur">{model.name}</span>
          <span className="display text-4xl md:text-6xl">{model.length}</span>
        </div>
      </div>
      <div className="lg:w-[38%]">
        <p className="eyebrow mb-4">{String(index + 1).padStart(2, "0")} / {String(series.length).padStart(2, "0")} · {s.kicker}</p>
        <h3 id={`s-${s.id}`} className="display text-[clamp(3.5rem,8vw,8rem)]">{s.name}</h3>
        <p className="mt-2 text-lagoon">{s.range}</p>
        <p className="mt-6 max-w-md text-mist text-lg">{s.copy}</p>
        {s.models.length > 1 && (
          <div className="mt-8 flex flex-wrap gap-2" role="group" aria-label={`${s.name} models`}>
            {s.models.map((m, i) => (
              <button key={m.name} onClick={() => setActive(i)} aria-pressed={active === i}
                className={`min-h-11 rounded-full border px-4 text-sm transition ${active === i ? "border-lagoon bg-lagoon text-ink" : "border-white/20 hover:border-lagoon"}`}>
                {m.name}
              </button>
            ))}
          </div>
        )}
        <div className="mt-10 flex flex-wrap gap-3">
          <a href={`https://v-marine.com/${s.id === "nero" ? "nero-75" : s.id}`} className="btn btn-ghost">View the {s.name} range <span aria-hidden>→</span></a>
          {s.id === "rise" && <a href="/rise-60/studio" className="btn btn-light">Design your Rise 60</a>}
        </div>
      </div>
    </article>
  );
}

export default function Fleet() {
  const root = useRef<HTMLElement>(null);
  const track = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const mm = gsap.matchMedia();
    mm.add("(min-width: 1024px) and (prefers-reduced-motion: no-preference)", () => {
      const el = track.current!;
      const dist = () => el.scrollWidth - window.innerWidth;
      const tween = gsap.to(el, {
        x: () => -dist(), ease: "none",
        scrollTrigger: { trigger: root.current, start: "top top", end: () => `+=${dist()}`, scrub: 0.8, pin: true, invalidateOnRefresh: true, anticipatePin: 1 },
      });
      gsap.to(".fleet-progress", { scaleX: 1, ease: "none", scrollTrigger: { trigger: root.current, start: "top top", end: () => `+=${dist()}`, scrub: true } });
      return () => tween.kill();
    });
    return () => mm.revert();
  }, []);

  return (
    <section id="fleet" ref={root} className="relative overflow-hidden bg-ink-2" aria-labelledby="fleet-title">
      <div className="pointer-events-none absolute inset-x-0 top-0 z-10 mx-auto flex max-w-[1600px] items-center justify-between px-5 pt-24 md:px-10 lg:pt-24">
        <h2 id="fleet-title" className="eyebrow">The fleet · Yachts</h2>
        <div className="hidden h-px w-40 bg-white/15 lg:block"><div className="fleet-progress h-px w-full origin-left scale-x-0 bg-lagoon" /></div>
      </div>
      <div ref={track} className="flex flex-col pt-24 lg:flex-row lg:pt-0">
        {series.map((s, i) => <Panel key={s.id} s={s} index={i} />)}
      </div>
    </section>
  );
}
