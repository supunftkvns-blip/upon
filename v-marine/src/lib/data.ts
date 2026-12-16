// Content sourced from v-marine.com (Dec 2026). Media files in /public/media are V-Marine's own assets.

export type Model = { name: string; length: string; image: string };
export type Series = {
  id: string;
  name: string;
  kicker: string;
  range: string;
  copy: string;
  video: string;
  poster: string;
  models: Model[];
};

export const series: Series[] = [
  {
    id: "aquator",
    name: "AQUATOR",
    kicker: "Hotel yachts",
    range: "33 – 50 ft",
    copy: "Timber-clad cabins, flybridge terraces and calm, wide decks. A floating suite that can leave the berth.",
    video: "/media/aquator-loop.mp4",
    poster: "/media/aquator-loop-poster.webp",
    models: [
      { name: "AQUATOR 33", length: "33 ft", image: "/media/aq33-loop-poster.webp" },
      { name: "AQUATOR 40", length: "40 ft", image: "/media/aq40-hero.webp" },
      { name: "AQUATOR 40+", length: "40 ft", image: "/media/aq40-hero.webp" },
      { name: "AQUATOR 50", length: "50 ft", image: "/media/aq50-hero.webp" },
    ],
  },
  {
    id: "rise",
    name: "RISE",
    kicker: "Motor yachts",
    range: "60 – 80 ft",
    copy: "Built in Bahrain, running from the reefs of the Maldives to the Arabian Gulf. Space for a day, a week, a season.",
    video: "/media/rise60-loop.mp4",
    poster: "/media/rise60-built.webp",
    models: [
      { name: "RISE 60", length: "60 ft", image: "/media/rise60-built.webp" },
      { name: "RISE 70", length: "70 ft", image: "/media/rise70-running.webp" },
      { name: "RISE 80", length: "80 ft", image: "/media/rise80-built.webp" },
    ],
  },
  {
    id: "nero",
    name: "NERO 75",
    kicker: "New flagship catamaran",
    range: "75 ft",
    copy: "Two hulls, one horizon. The flagship of the fleet, with the stability and deck area only a catamaran gives.",
    video: "/media/nero75-loop.mp4",
    poster: "/media/nero75-loop-poster.webp",
    models: [{ name: "NERO 75", length: "75 ft", image: "/media/nero75-loop-poster.webp" }],
  },
];

export type Space = { name: string; spec: string; place: string; image: string; copy: string };

export const spaces: Space[] = [
  { name: "Solar Floating Majlis", spec: "12 × 4.8 m · solar-electric · 12 guests", place: "Doha, Qatar", image: "/media/majlis-day.webp", copy: "Traditional hospitality on the water. Silent, zero emissions, and able to cruise under its own power." },
  { name: "Riva Floating Office", spec: "16 × 8 m · 128 m²", place: "Dubai, UAE", image: "/media/office-bespoke-night.webp", copy: "Reception, glass-walled lounge, private offices and a meeting room under a curved canopy." },
  { name: "Lamborghini Floating Showroom", spec: "Showroom on the water", place: "The Pearl, Doha", image: "/media/delivered-lamborghini-lusail.webp", copy: "Built to present Lamborghini's latest models with the marina all around." },
  { name: "AAA Floating Office", spec: "16 × 8 m · 128 m²", place: "Abu Dhabi, UAE", image: "/media/office-aaa-dusk.webp", copy: "Timber-clad, a glass-walled lounge behind sliding doors, and a deck all round." },
  { name: "Sea Chalet", spec: "Suites on the water · 30 – 200 m²", place: "For hotels & resorts", image: "/media/sea-chalet.webp", copy: "A Maldives-style stay in calm water, without building on land." },
  { name: "Private Jetties", spec: "Jetties & gangways", place: "Amwaj, Bahrain", image: "/media/delivered-jetty-amwaj.webp", copy: "Marine-grade mooring built for long life and easy maintenance." },
];

export const stats = [
  { value: 12000, suffix: " m²", label: "Shipyard in Bahrain" },
  { value: 150, suffix: "", label: "Marine specialists" },
  { value: 50, suffix: "+", label: "Projects delivered" },
  { value: 16, suffix: "+ yrs", label: "Building on water" },
];

export const delivered = [
  { name: "RISE 60", place: "Maldives", tag: "Charter", image: "/media/delivered-rise-60-maldives.webp" },
  { name: "Floating Office", place: "Emirates Palace, Abu Dhabi", tag: "Office", image: "/media/delivered-office-emirates-palace.webp" },
  { name: "AQUATOR 50", place: "Kuwait", tag: "Charter", image: "/media/delivered-aquator-50-kuwait.webp" },
  { name: "Solar Floating Majlis", place: "Doha, Qatar", tag: "Private", image: "/media/delivered-solar-majlis-doha.webp" },
  { name: "RISE 70", place: "Jubail, Saudi Arabia", tag: "Private", image: "/media/delivered-rise-70-jubail.webp" },
  { name: "Lamborghini Showroom", place: "The Pearl, Qatar", tag: "Showroom", image: "/media/delivered-lamborghini-lusail.webp" },
];

export const countries = ["Bahrain", "Saudi Arabia", "UAE", "Qatar", "Kuwait", "Maldives", "Nigeria", "USA"];

export const future = [
  { name: "Floating Resort", copy: "Overwater villas behind floor-to-ceiling glass, timber promenades to a central garden pavilion, yachts arriving at the door." },
  { name: "Floating Hotel", copy: "The service of a five-star hotel, set on the water, every suite facing out through panoramic windows." },
  { name: "Floating Villa", copy: "Two storeys on the water in full-height glass, with a private pool, sun deck and shaded terraces." },
  { name: "Floating Spa & Resort", copy: "Treatment pavilions around a central deck, linked to shore by a jetty." },
  { name: "Floating Theatre", copy: "Marine-grade prefabricated modules: quick to assemble, easy to scale, possible to relocate." },
];

export const clients = ["Durrat Al Bahrain", "The Ritz-Carlton", "Four Seasons", "GFH", "Kuwait Finance House", "Bahrain Bay", "Diyar Al Muharraq", "Amwaj Islands", "Al Saraya Properties", "Southern Tourism", "KOKO Beach Hotels & Resorts", "NG9 Holding"];

export const contact = {
  phone: "+973 3702 9000",
  tel: "tel:+97337029000",
  email: "info@v-marine.com",
  whatsapp: "https://wa.me/97337029000",
  address: "Plot A37, Building 1978, Road 1527, Bahrain Investment Wharf, Al Hidd 115, Kingdom of Bahrain",
};
