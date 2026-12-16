"use client";
import { useEffect, useRef } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { scrollToId } from "./SmoothScroll";

gsap.registerPlugin(ScrollTrigger);

export default function Hero() {
  const root = useRef<HTMLElement>(null);

  useEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const ctx = gsap.context(() => {
      gsap.set(".h-line > span", { yPercent: reduce ? 0 : 110 });
      gsap.set(".h-fade", { opacity: reduce ? 1 : 0, y: reduce ? 0 : 20 });
      const intro = () => {
        gsap.to(".h-line > span", { yPercent: 0, duration: 1.6, ease: "expo.out", stagger: 0.12 });
        gsap.to(".h-fade", { opacity: 1, y: 0, duration: 1.2, ease: "expo.out", delay: 0.2, stagger: 0.08 });
        gsap.fromTo(".h-media", { scale: 1.18 }, { scale: 1, duration: 2.4, ease: "expo.out" });
      };
      if (document.documentElement.dataset.loaded) intro();
      else window.addEventListener("vm:loaded", intro, { once: true });

      if (reduce) return;
      // Cinematic exit: the film shrinks into a framed window and the title drifts up.
      gsap.timeline({ scrollTrigger: { trigger: root.current, start: "top top", end: "bottom top", scrub: true } })
        .to(".h-frame", { clipPath: "inset(8% 6% 8% 6% round 28px)", ease: "none" }, 0)
        .to(".h-title", { yPercent: -40, opacity: 0.2, ease: "none" }, 0)
        .to(".h-media", { yPercent: 12, ease: "none" }, 0);
    }, root);
    return () => ctx.revert();
  }, []);

  return (
    <section id="top" ref={root} className="relative h-[100svh] min-h-[640px] overflow-hidden" aria-label="Introduction">
      <div className="h-frame absolute inset-0 overflow-hidden" style={{ clipPath: "inset(0 0 0 0 round 0px)" }}>
        <video className="h-media absolute inset-0 h-full w-full object-cover" autoPlay muted loop playsInline preload="metadata" poster="/media/home-hero-poster.webp" aria-hidden="true">
          <source src="/media/home-hero-mobile.mp4" type="video/mp4" media="(max-width: 767px)" />
          <source src="/media/home-hero.mp4" type="video/mp4" />
        </video>
        <div className="absolute inset-0 bg-gradient-to-b from-ink/50 via-ink/15 to-ink/95" />
        <div className="absolute inset-0 bg-gradient-to-r from-ink/55 via-ink/10 to-transparent" />
        <div className="grain absolute inset-0" />
      </div>

      <div className="h-title relative z-10 mx-auto flex h-full max-w-[1600px] flex-col justify-end px-5 pb-12 md:px-10 md:pb-16">
        <p className="h-fade eyebrow mb-6 !text-bone [text-shadow:0_1px_12px_rgb(11_18_20/.8)]">Yachts & Floating Properties · Kingdom of Bahrain</p>
        <h1 className="display text-[clamp(3.4rem,11vw,11.5rem)]">
          <span className="h-line line"><span>Built for life</span></span>
          <span className="h-line line"><span><em className="text-lagoon">on the water.</em></span></span>
        </h1>
        <div className="mt-10 flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
          <p className="max-w-md text-mist text-base md:text-lg">
            AQUATOR and RISE yachts, the NERO 75 catamaran, and floating majlis, offices and resorts. Designed and built at our own shipyard.
          </p>
          <div className="h-fade flex flex-wrap gap-3">
            <button onClick={() => scrollToId("fleet")} className="btn btn-light">Explore the fleet</button>
            <button onClick={() => scrollToId("configure")} className="btn btn-ghost">Design your own</button>
          </div>
        </div>
      </div>

      <div className="h-fade absolute bottom-6 left-1/2 z-10 hidden -translate-x-1/2 flex-col items-center gap-2 text-xs text-mist md:flex" aria-hidden="true">
        <span>Scroll</span>
        <span className="block h-10 w-px overflow-hidden bg-white/15"><span className="block h-1/2 w-px animate-[drip_2s_ease-in-out_infinite] bg-bone" /></span>
      </div>
      <style>{`@keyframes drip{0%{transform:translateY(-100%)}100%{transform:translateY(200%)}}`}</style>
    </section>
  );
}
