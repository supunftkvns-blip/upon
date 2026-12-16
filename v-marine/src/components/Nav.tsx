"use client";
import { useEffect, useState } from "react";
import Image from "next/image";
import { series, spaces } from "@/lib/data";
import { scrollToId } from "./SmoothScroll";

const links = [
  { id: "fleet", label: "Yachts" },
  { id: "spaces", label: "Custom Line" },
  { id: "shipyard", label: "Shipyard" },
  { id: "delivered", label: "Delivered" },
  { id: "contact", label: "Contact" },
];

export default function Nav() {
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 40);
    on();
    window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);

  useEffect(() => {
    const k = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, []);

  const go = (id: string) => { setOpen(false); scrollToId(id); };

  return (
    <>
      <header className={`fixed inset-x-0 top-0 z-50 transition-all duration-700 ${scrolled ? "bg-ink/70 backdrop-blur-xl border-b border-white/5" : ""}`}>
        <nav className="mx-auto flex h-18 max-w-[1600px] items-center justify-between px-5 md:px-10 py-4" aria-label="Main">
          <a href="#top" onClick={(e) => { e.preventDefault(); go("top"); }} className="flex items-center gap-3" aria-label="V-Marine home">
            <Image src="/media/v-mark.png" alt="" width={34} height={27} />
            <span className="tracking-[0.3em] text-sm font-semibold">V-MARINE</span>
          </a>
          <ul className="hidden lg:flex items-center gap-9 text-sm">
            {links.map((l) => (
              <li key={l.id}>
                <a href={`#${l.id}`} onClick={(e) => { e.preventDefault(); go(l.id); }} className="relative py-2 opacity-80 hover:opacity-100 transition after:absolute after:left-0 after:bottom-0 after:h-px after:w-0 after:bg-lagoon after:transition-all after:duration-500 hover:after:w-full">
                  {l.label}
                </a>
              </li>
            ))}
          </ul>
          <div className="flex items-center gap-3">
            <a href="https://v-marine.com/ar" lang="ar" className="hidden sm:inline-flex min-h-11 items-center px-3 text-sm opacity-80 hover:opacity-100">العربية</a>
            <a href="#contact" onClick={(e) => { e.preventDefault(); go("contact"); }} className="btn btn-light hidden sm:inline-flex">Enquire</a>
            <button onClick={() => setOpen((v) => !v)} aria-expanded={open} aria-controls="menu" className="grid h-12 w-12 place-items-center rounded-full border border-white/20" aria-label={open ? "Close menu" : "Open menu"}>
              <span className="relative block h-3 w-5">
                <span className={`absolute left-0 h-px w-5 bg-bone transition-all duration-500 ${open ? "top-1.5 rotate-45" : "top-0"}`} />
                <span className={`absolute left-0 h-px w-5 bg-bone transition-all duration-500 ${open ? "top-1.5 -rotate-45" : "top-3"}`} />
              </span>
            </button>
          </div>
        </nav>
      </header>

      <div id="menu" className={`fixed inset-0 z-40 bg-ink transition-[clip-path] duration-[1100ms] ease-[cubic-bezier(.19,1,.22,1)] ${open ? "[clip-path:inset(0_0_0_0)]" : "[clip-path:inset(0_0_100%_0)] pointer-events-none"}`} aria-hidden={!open} inert={!open}>
        <div className="mx-auto grid h-full max-w-[1600px] grid-cols-1 gap-10 overflow-y-auto px-5 pt-28 pb-10 md:grid-cols-3 md:px-10">
          {series.map((s) => (
            <div key={s.id}>
              <p className="eyebrow mb-3">{s.kicker} · {s.range}</p>
              <a href="#fleet" onClick={(e) => { e.preventDefault(); go("fleet"); }} className="display block text-5xl md:text-7xl hover:text-lagoon transition">{s.name}</a>
              <ul className="mt-4 space-y-1 text-mist">
                {s.models.length > 1 && s.models.map((m) => <li key={m.name}>{m.name}</li>)}
              </ul>
            </div>
          ))}
          <div className="md:col-span-3 border-t border-white/10 pt-8 grid gap-6 md:grid-cols-3">
            <div>
              <p className="eyebrow mb-3">Custom Line</p>
              <ul className="space-y-1">{spaces.map((s) => <li key={s.name}><a href="#spaces" onClick={(e) => { e.preventDefault(); go("spaces"); }} className="hover:text-lagoon">{s.name}</a></li>)}</ul>
            </div>
            <div>
              <p className="eyebrow mb-3">Company</p>
              <ul className="space-y-1">{links.slice(2).map((l) => <li key={l.id}><a href={`#${l.id}`} onClick={(e) => { e.preventDefault(); go(l.id); }} className="hover:text-lagoon">{l.label}</a></li>)}</ul>
            </div>
            <div className="text-mist">
              <p className="eyebrow mb-3">Bahrain</p>
              <p>+973 3702 9000</p><p>info@v-marine.com</p>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
