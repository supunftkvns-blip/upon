"use client";
import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { gsap } from "gsap";

/** Short brand intro (first visit per session only): V mark + counter, then a curtain lift. Skipped for reduced motion. */
export default function Preloader() {
  const root = useRef<HTMLDivElement>(null);
  const num = useRef<HTMLDivElement>(null);
  const [done, setDone] = useState(false);

  useEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let seen = false;
    try { seen = sessionStorage.getItem("vm-intro") === "1"; sessionStorage.setItem("vm-intro", "1"); } catch {}
    // phones get straight to the film: the intro costs more than it gives on slower CPUs
    const small = window.matchMedia("(max-width: 767px)").matches;
    if (reduce || seen || small) { requestAnimationFrame(() => setDone(true)); document.documentElement.dataset.loaded = "1"; window.dispatchEvent(new Event("vm:loaded")); return; }
    const o = { v: 0 };
    const tl = gsap.timeline({
      onComplete: () => { setDone(true); },
    });
    tl.to(o, { v: 100, duration: 0.9, ease: "power2.inOut", onUpdate: () => { if (num.current) num.current.textContent = Math.round(o.v).toString().padStart(3, "0"); } })
      .to(".pl-inner", { y: -30, opacity: 0, duration: 0.35, ease: "power2.in" })
      .add(() => { document.documentElement.dataset.loaded = "1"; window.dispatchEvent(new Event("vm:loaded")); })
      .to(root.current, { clipPath: "inset(0 0 100% 0)", duration: 0.9, ease: "expo.inOut" }, "<");
    return () => { tl.kill(); };
  }, []);

  if (done) return null;
  return (
    <div ref={root} className="fixed inset-0 z-[90] bg-ink grid place-items-center" style={{ clipPath: "inset(0 0 0 0)" }} aria-hidden="true">
      <div className="pl-inner flex flex-col items-center gap-6">
        <Image src="/media/v-mark.png" alt="" width={80} height={63} priority className="opacity-90" />
        <div ref={num} className="display text-6xl tabular-nums">000</div>
        <div className="eyebrow">Built in the Kingdom of Bahrain</div>
      </div>
    </div>
  );
}
