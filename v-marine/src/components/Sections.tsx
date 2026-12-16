"use client";
import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { spaces, stats, delivered, countries, future, clients, contact, series } from "@/lib/data";
import LazyVideo from "./LazyVideo";

gsap.registerPlugin(ScrollTrigger);

/** Fade/rise children marked .rv as they enter. */
function useReveal<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const ctx = gsap.context(() => {
      gsap.utils.toArray<HTMLElement>(".rv").forEach((el) => {
        gsap.from(el, { y: 50, opacity: 0, duration: 1.3, ease: "expo.out", scrollTrigger: { trigger: el, start: "top 88%" } });
      });
      gsap.utils.toArray<HTMLElement>(".rv-img").forEach((el) => {
        gsap.fromTo(el, { clipPath: "inset(12% 8% 12% 8% round 22px)" }, { clipPath: "inset(0% 0% 0% 0% round 22px)", ease: "none", scrollTrigger: { trigger: el, start: "top 95%", end: "top 35%", scrub: true } });
      });
    }, ref);
    return () => ctx.revert();
  }, []);
  return ref;
}

export function Spaces() {
  const ref = useReveal<HTMLElement>();
  return (
    <section id="spaces" ref={ref} className="mx-auto max-w-[1600px] px-5 pb-24 md:px-10 md:pb-36" aria-labelledby="sp-title">
      <div className="mb-12 flex flex-wrap items-end justify-between gap-6 border-t border-white/10 pt-12">
        <h2 id="sp-title" className="rv display text-[clamp(2.4rem,5vw,4.8rem)]">Delivered on the water</h2>
        <p className="rv max-w-sm text-mist">Majlis, offices, showrooms and jetties, built for clients across the Gulf.</p>
      </div>
      <ul className="grid gap-x-5 gap-y-14 md:grid-cols-2 lg:grid-cols-3">
        {spaces.map((s, i) => (
          <li key={s.name} className={`group ${i % 3 === 1 ? "lg:mt-24" : ""}`}>
            <div className="rv-img relative aspect-[4/5] overflow-hidden rounded-[22px]">
              <Image src={s.image} alt={`${s.name}, ${s.place}`} fill sizes="(min-width:1024px) 33vw, (min-width:768px) 50vw, 100vw" className="object-cover transition-transform duration-[1.6s] ease-[cubic-bezier(.19,1,.22,1)] group-hover:scale-105" />
              <span className="absolute left-4 top-4 rounded-full bg-ink/60 px-3 py-1.5 text-xs backdrop-blur">{s.place}</span>
            </div>
            <h3 className="mt-5 text-xl">{s.name}</h3>
            <p className="mt-1 text-sm text-lagoon">{s.spec}</p>
            <p className="mt-3 max-w-sm text-mist">{s.copy}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}

function Counter({ to, suffix }: { to: number; suffix: string }) {
  const el = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const node = el.current!;
    const fmt = (v: number) => Math.round(v).toLocaleString("en-US") + suffix;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) { node.textContent = fmt(to); return; }
    const o = { v: 0 };
    const st = ScrollTrigger.create({ trigger: node, start: "top 90%", once: true, onEnter: () => gsap.to(o, { v: to, duration: 2, ease: "power3.out", onUpdate: () => { node.textContent = fmt(o.v); } }) });
    return () => st.kill();
  }, [to, suffix]);
  return <span ref={el}>{to.toLocaleString("en-US") + suffix}</span>;
}

export function Shipyard() {
  const ref = useReveal<HTMLElement>();
  return (
    <section id="shipyard" ref={ref} className="relative overflow-hidden bg-bone text-ink" aria-labelledby="yd-title">
      <div className="mx-auto max-w-[1600px] px-5 py-24 md:px-10 md:py-36">
        <div className="grid gap-12 lg:grid-cols-2 lg:items-center">
          <div>
            <p className="rv mb-5 text-sm text-ink/60">Who we are</p>
            <h2 id="yd-title" className="rv display text-[clamp(2.8rem,6.5vw,6.5rem)]">One yard. <em className="text-teak">Every</em> detail.</h2>
            <p className="rv mt-8 max-w-lg text-lg text-ink/70">Headquartered at Bahrain Investment Wharf, V-Marine designs and builds luxury yachts and turnkey Floating Properties under one roof: hull, joinery, systems and fit-out, through to launch and delivery.</p>
            <div className="rv mt-8 flex items-center gap-4">
              <Image src="/media/bv-cert-logo.png" alt="Bureau Veritas certification mark" width={56} height={56} className="h-14 w-auto" />
              <p className="text-sm text-ink/70">ISO 9001:2015 quality certified by Bureau Veritas, from the first drawing to delivery.</p>
            </div>
          </div>
          <div className="rv-img relative aspect-[4/3] overflow-hidden rounded-[22px]">
            <LazyVideo src="/media/yard-loop.mp4" poster="/media/yard-production.webp" className="absolute inset-0 h-full w-full object-cover" />
          </div>
        </div>
        <dl className="mt-20 grid grid-cols-2 gap-y-10 border-t border-ink/15 pt-10 lg:grid-cols-4">
          {stats.map((s) => (
            <div key={s.label} className="rv">
              <dd className="display text-[clamp(2.6rem,5.5vw,5.5rem)] tabular-nums"><Counter to={s.value} suffix={s.suffix} /></dd>
              <dt className="mt-2 text-sm text-ink/60">{s.label}</dt>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}

export function Delivered() {
  const ref = useReveal<HTMLElement>();
  const rail = useRef<HTMLUListElement>(null);
  const nudge = (d: number) => rail.current?.scrollBy({ left: d * rail.current.clientWidth * 0.8, behavior: "smooth" });
  return (
    <section id="delivered" ref={ref} className="py-24 md:py-36" aria-labelledby="dl-title">
      <div className="mx-auto max-w-[1600px] px-5 md:px-10">
        <div className="grid gap-10 lg:grid-cols-[1fr_1.2fr] lg:items-center">
          <div>
            <p className="rv eyebrow mb-5">Delivery record · 50+ projects</p>
            <h2 id="dl-title" className="rv display text-[clamp(2.6rem,6vw,6rem)]">Built, launched <em className="text-lagoon">and delivered.</em></h2>
            <ul className="rv mt-8 flex flex-wrap gap-2" aria-label="Countries delivered to">
              {countries.map((c) => <li key={c} className="rounded-full border border-white/15 px-3 py-1.5 text-sm">{c}</li>)}
            </ul>
          </div>
          <div className="rv relative">
            <Image src="/media/world-map.svg" alt="World map marking the GCC, the Maldives, Nigeria and the USA, where V-Marine has delivered" width={1200} height={600} className="h-auto w-full opacity-80 [filter:invert(1)_hue-rotate(180deg)_saturate(.4)]" />
          </div>
        </div>
      </div>
      <div className="mt-16">
        <ul ref={rail} className="flex snap-x snap-mandatory gap-5 overflow-x-auto px-5 pb-4 md:px-10 [scrollbar-width:none]" aria-label="Selected deliveries">
          {delivered.map((d) => (
            <li key={d.name + d.place} className="w-[82vw] shrink-0 snap-start md:w-[44vw] lg:w-[34vw]">
              <div className="relative aspect-[16/10] overflow-hidden rounded-[22px]">
                <Image src={d.image} alt={`${d.name}, ${d.place}`} fill sizes="(min-width:1024px) 34vw, 82vw" className="object-cover" />
              </div>
              <div className="mt-4 flex items-baseline justify-between gap-4">
                <div><h3 className="text-lg">{d.name}</h3><p className="text-sm text-mist">{d.place}</p></div>
                <span className="text-sm text-lagoon">{d.tag}</span>
              </div>
            </li>
          ))}
        </ul>
        <div className="mx-auto mt-6 flex max-w-[1600px] gap-2 px-5 md:px-10">
          <button onClick={() => nudge(-1)} className="grid h-12 w-12 place-items-center rounded-full border border-white/20 hover:border-lagoon" aria-label="Previous deliveries">←</button>
          <button onClick={() => nudge(1)} className="grid h-12 w-12 place-items-center rounded-full border border-white/20 hover:border-lagoon" aria-label="Next deliveries">→</button>
        </div>
      </div>
    </section>
  );
}

export function Future() {
  const ref = useReveal<HTMLElement>();
  const [open, setOpen] = useState(0);
  return (
    <section ref={ref} className="mx-auto max-w-[1600px] px-5 py-24 md:px-10 md:py-36" aria-labelledby="fu-title">
      <div className="grid gap-12 lg:grid-cols-[1fr_1.4fr]">
        <div>
          <p className="rv eyebrow mb-5">Projects to build</p>
          <h2 id="fu-title" className="rv display text-[clamp(2.6rem,5.5vw,5.5rem)]">Destinations, <em className="text-lagoon">not just buildings.</em></h2>
          <p className="rv mt-6 max-w-sm text-mist">Floating hotels, resorts, villas, spas and theatres: modular by design, relocatable by nature, ready to build.</p>
        </div>
        <ul className="border-t border-white/10">
          {future.map((f, i) => (
            <li key={f.name} className="rv border-b border-white/10">
              <button onClick={() => setOpen(i)} aria-expanded={open === i} className="flex min-h-20 w-full items-center justify-between gap-4 py-5 text-left">
                <span className={`display text-[clamp(1.8rem,3.6vw,3.4rem)] transition ${open === i ? "text-bone" : "text-bone/40 hover:text-bone/80"}`}>{f.name}</span>
                <span className={`text-2xl transition-transform duration-500 ${open === i ? "rotate-45 text-lagoon" : ""}`} aria-hidden>+</span>
              </button>
              <div className={`grid transition-[grid-template-rows] duration-700 ease-[cubic-bezier(.19,1,.22,1)] ${open === i ? "grid-rows-[1fr]" : "grid-rows-[0fr]"}`}>
                <p className="overflow-hidden max-w-xl pb-0 text-mist"><span className="block pb-6">{f.copy}</span></p>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

export function Clients() {
  const row = [...clients, ...clients];
  return (
    <section className="border-y border-white/10 py-10" aria-labelledby="cl-title">
      <h2 id="cl-title" className="sr-only">Clients</h2>
      <p className="eyebrow mb-6 text-center">Trusted by the region&apos;s leading names</p>
      <div className="overflow-hidden [mask-image:linear-gradient(90deg,transparent,#000_10%,#000_90%,transparent)]">
        <ul className="marquee gap-14 text-2xl md:text-3xl display text-bone/70" aria-label="Client list">
          {row.map((c, i) => <li key={i} aria-hidden={i >= clients.length} className="whitespace-nowrap">{c}</li>)}
        </ul>
      </div>
    </section>
  );
}

export function Event() {
  const ref = useReveal<HTMLElement>();
  return (
    <section ref={ref} className="mx-auto max-w-[1600px] px-5 py-24 md:px-10" aria-labelledby="ev-title">
      <div className="rv grid overflow-hidden rounded-[22px] bg-ink-2 md:grid-cols-2">
        <div className="relative min-h-72">
          <Image src="/media/delivered-rise-60-maldives.webp" alt="A RISE 60 crossing turquoise water in the Maldives" fill sizes="(min-width:768px) 50vw, 100vw" className="object-cover" />
        </div>
        <div className="flex flex-col justify-center gap-4 p-8 md:p-14">
          <p className="eyebrow">Next event · Boat show · Feb 2027</p>
          <h2 id="ev-title" className="display text-[clamp(2.2rem,4vw,4rem)]">Maldives Marine Expo 2027</h2>
          <p className="text-mist">Central Park, Hulhumalé. See the RISE 60 on the water. Stand to be announced.</p>
          <a href="https://v-marine.com/events" className="btn btn-ghost self-start">All events <span aria-hidden>→</span></a>
        </div>
      </div>
    </section>
  );
}

export function Contact() {
  const ref = useReveal<HTMLElement>();
  const [sent, setSent] = useState(false);
  const interests = ["NERO 75", ...series.flatMap((s) => s.models.length > 1 ? [s.name + " Series", ...s.models.map((m) => m.name)] : []), "Custom Line Floating Properties", "Floating Resort / Destination", "Jetties & Marinas", "Partnership", "Other"];
  return (
    <section id="contact" ref={ref} className="relative overflow-hidden" aria-labelledby="ct-title">
      <div className="absolute inset-0">
        <Image src="/media/office-bespoke-night.webp" alt="" fill sizes="100vw" className="object-cover opacity-30" />
        <div className="absolute inset-0 bg-gradient-to-b from-ink via-ink/80 to-ink" />
      </div>
      <div className="relative mx-auto grid max-w-[1600px] gap-14 px-5 py-28 md:px-10 md:py-40 lg:grid-cols-2">
        <div>
          <p className="rv eyebrow mb-5">Begin a conversation</p>
          <h2 id="ct-title" className="rv display text-[clamp(3rem,7.5vw,8rem)]">Let&apos;s create something <em className="text-lagoon">on the water.</em></h2>
          <div className="rv mt-10 space-y-2 text-lg">
            <p><a href={contact.tel} className="hover:text-lagoon">{contact.phone}</a></p>
            <p><a href={`mailto:${contact.email}`} className="hover:text-lagoon">{contact.email}</a></p>
            <p className="max-w-sm pt-2 text-base text-mist">{contact.address}</p>
          </div>
        </div>
        <form className="rv grid content-start gap-4 rounded-[22px] border border-white/10 bg-ink/60 p-6 backdrop-blur md:p-10" onSubmit={(e) => { e.preventDefault(); setSent(true); }}>
          {sent ? (
            <p className="text-lg" role="status">Thank you. This concept form is not connected yet; on the live site it would route to the V-Marine sales team.</p>
          ) : (
            <>
              <div className="grid gap-4 md:grid-cols-2">
                <label className="grid gap-2 text-sm text-mist">Name<input id="ct-name" required autoComplete="name" className="min-h-12 rounded-xl border border-white/15 bg-transparent px-4 text-base text-bone" /></label>
                <label className="grid gap-2 text-sm text-mist">Email<input id="ct-email" type="email" required autoComplete="email" className="min-h-12 rounded-xl border border-white/15 bg-transparent px-4 text-base text-bone" /></label>
              </div>
              <label className="grid gap-2 text-sm text-mist">Interested in
                <select id="ct-interest" className="min-h-12 rounded-xl border border-white/15 bg-ink px-4 text-base text-bone">
                  {interests.map((i) => <option key={i}>{i}</option>)}
                </select>
              </label>
              <label className="grid gap-2 text-sm text-mist">Tell us what you have in mind<textarea id="ct-msg" rows={4} className="rounded-xl border border-white/15 bg-transparent p-4 text-base text-bone" /></label>
              <div className="mt-2 flex flex-wrap gap-3">
                <button className="btn btn-light">Send enquiry</button>
                <a href={contact.whatsapp} className="btn btn-ghost">Or WhatsApp us</a>
              </div>
            </>
          )}
        </form>
      </div>
    </section>
  );
}

export function Footer() {
  return (
    <footer className="border-t border-white/10">
      <div className="mx-auto max-w-[1600px] px-5 pt-16 md:px-10">
        <p className="display select-none text-[22vw] leading-[0.8] text-bone/[0.06]" aria-hidden="true">V-Marine</p>
        <div className="flex flex-col gap-4 py-8 text-sm text-mist md:flex-row md:justify-between">
          <p>Luxury yachts and Floating Properties, designed and built in the Kingdom of Bahrain.</p>
          <div className="flex gap-6"><a href="https://v-marine.com/privacy" className="hover:text-bone">Privacy policy</a><a href="https://v-marine.com/terms" className="hover:text-bone">Terms</a><a href="https://v-marine.com/ar" lang="ar" className="hover:text-bone">العربية</a></div>
        </div>
      </div>
    </footer>
  );
}
