# V-Marine — website concept

A redesign concept for [v-marine.com](https://v-marine.com): luxury yachts and Floating Properties, built in Bahrain.
Benchmarked against Sunseeker, Azimut (Awwwards Honorable Mention, by APART) and Princess Yachts.

![Hero](docs/screenshots/01-hero.jpg)

## Idea

The big builders sell one thing: boats. V-Marine sells two: yachts **and** buildings that float. The concept leans on that difference.

| Reference | What they do well | What this concept takes further |
| --- | --- | --- |
| Princess | Cinematic hero film tells the story before any spec | Same film-first hero, which then shrinks into a framed window as you scroll |
| Sunseeker | Fleet split into clear ranges | AQUATOR / RISE / NERO 75 as a pinned horizontal "fleet" with model chips |
| Azimut | Restrained type, animated typography, interactive 3D | A **live 3D configurator** for Floating Properties (type, size, cladding, light) |

## Sections

1. Intro (first visit, desktop only) → **hero film** with split-line headline
2. Manifesto lit word by word on scroll
3. **Fleet**: pinned horizontal scroll on desktop, stacked on mobile; lazy video loops; model switcher
4. **Design your own**: React Three Fiber scene, custom water shader, procedural majlis / office / sea chalet, Day · Dusk · Night
5. Delivered Custom Line projects (staggered grid, clip-path reveals)
6. Shipyard: yard film, animated stats, ISO 9001:2015 (Bureau Veritas)
7. Delivery record: countries, map, snap rail
8. Future projects accordion · clients marquee · next event
9. Enquiry form + WhatsApp · footer

## Rise 60 Studio (`/rise-60/studio`)

A client designs their own Rise 60 in five steps: **Exterior → Main deck → Flybridge → Equipment → Final view**.

![Finished boat](docs/screenshots/12-studio-final.jpg)

- **Select**: finishes, furniture, equipment and drive, or one of three ready designs
- **Install**: drag an item onto the boat, or tap it and tap a place. Each place accepts only the items that fit it. Equipment inside the hulls shows through them
- **See**: seven views, day / sunset / night, at anchor or under way, a short film, compare with the standard boat, numbered deck plans, and a build sheet that goes to V-Marine by WhatsApp. A design code reopens the design later

| File | Role |
| --- | --- |
| `src/studio/catalog.ts` | **The offer.** Places, items, finishes, presets and the design code. Edit this file to change what clients can choose |
| `src/studio/Studio.tsx`, `studio.css` | Interface |
| `src/studio/three/` | Scene: hull and decks (`boat.ts`), furniture, sea and sky, cameras |
| `scripts/build-preview.mjs` | `npm run preview:studio` builds a static copy for a preview link |

The model is procedural, set out from V-Marine's general arrangement; it is a concept visual, not a construction model.
Each choice has a `status`: `included`, `option`, or `request`. **`request` items are proposals that V-Marine has not confirmed**; check them before the page goes to clients. No prices are shown.
Append new items to the end of their list: design codes store positions, so reordering breaks old codes.

Phones get a smaller reflection and shadow size; any device that falls below about 30 fps drops resolution. Without WebGL the page shows a render and every choice still works.
Checked with axe (WCAG 2.2 AA: no violations) and Lighthouse desktop (accessibility, best practices and SEO 100, LCP 0.3 s, CLS 0). Blocking time was measured only with software rendering, so check it on a real GPU.

## Design system

- Colour: ink `#0b1214`, bone `#f1ece4`, lagoon `#6fd3c6` (Gulf/Maldives shallows, from their own footage), teak `#a87b55` (cabin timber)
- Type: Instrument Serif (display, italic accents) + Manrope (UI/body)
- Motion: GSAP + ScrollTrigger, Lenis smooth scroll; everything static under `prefers-reduced-motion`

## Stack & performance

Next.js 16 (App Router) · React 19 · TypeScript · Tailwind CSS 4 · three / @react-three/fiber / drei · GSAP · Lenis

- three.js is code-split and only loaded when the configurator nears the viewport; render loop pauses off-screen
- Low-power devices (≤4 cores, ≤4 GB, phones): DPR 1, no shadows, lighter water mesh; no WebGL → photo fallback
- Section videos load only on screen, poster only with Save-Data or reduced motion

Lighthouse (local production build):

| | Performance | Accessibility | Best practices | SEO |
| --- | --- | --- | --- | --- |
| Desktop | 95 | 97 | 100 | 100 |
| Mobile (devtools throttling) | 68 · LCP 1.9 s · CLS 0 · TBT 1.0 s | | | |

Mobile TBT (hydration under 4× CPU throttle) is the open item before production.

## Content & media

All copy, figures and media come from v-marine.com (Dec 2026); files in `public/media` are V-Marine's own assets.
Configurator dimensions use published sizes (Majlis 12 × 4.8 m, Office 16 × 8 m, Sea Chalet 30–200 m²); geometry is concept massing.
The enquiry form is not wired to a backend in this concept.

## Run

```bash
npm install
npm run dev     # http://localhost:3000
npm run build && npm start
```

## Not yet done

Arabic (RTL) version, model detail pages, CMS, real GLTF models of the yachts (Draco/KTX2) once V-Marine shares CAD.
