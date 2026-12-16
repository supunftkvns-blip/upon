"use client";
import { useEffect, useRef } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

const text = "From a single majlis to a floating resort, every V-Marine is drawn, welded, fitted and launched in one yard in Bahrain, then delivered across the Gulf, the Maldives, Africa and the Americas.";

export default function Manifesto() {
  const root = useRef<HTMLElement>(null);
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const ctx = gsap.context(() => {
      gsap.fromTo(".m-word", { opacity: 0.42 }, {
        opacity: 1, stagger: 0.05, ease: "none",
        scrollTrigger: { trigger: root.current, start: "top 75%", end: "bottom 55%", scrub: true },
      });
    }, root);
    return () => ctx.revert();
  }, []);
  return (
    <section ref={root} className="mx-auto max-w-[1600px] px-5 py-32 md:px-10 md:py-48" aria-label="About V-Marine">
      <p className="eyebrow mb-10">A shipyard for life on the water</p>
      <p className="display max-w-[22ch] text-[clamp(2rem,5.2vw,5.4rem)] leading-[1.02]">
        {text.split(" ").map((w, i) => <span key={i} className="m-word">{w} </span>)}
      </p>
    </section>
  );
}
