/**
 * Rise 60 Studio: everything a client can choose, and where on the boat it can go.
 *
 * `status` is what the client sees, and it follows V-Marine's own Rise 60 documents:
 *  - "included": in the standard specification or the general arrangement
 *  - "option":   on V-Marine's Rise 60 option list, quoted separately
 *  - "request":  a proposal that V-Marine has NOT confirmed yet
 * No prices are kept here. Change the offer in this file only: the 3D scene, thumbnails,
 * design codes and build sheet all follow it.
 *
 * Boat axes in metres: x to the bow (0 = midships, transom at -9.15), y up from the waterline,
 * z to starboard. Drawing coordinates convert as x = X - 9.15, y = Z - 0.70, z = -Y.
 */
export type Deck = "main" | "fly" | "systems";
export type Status = "included" | "option" | "request";

export interface Zone {
  id: string;
  name: string;
  deck: Deck;
  at: [number, number, number];
  /** width along the item's own x axis, depth from its back to its front */
  size: [number, number];
  /** rotation about y. An item's back faces its local -z. */
  yaw: number;
  mirror?: boolean;
}

export interface Item {
  id: string;
  name: string;
  note: string;
  zones: string[];
  seats?: number;
  status: Status;
  /** only one of these on the boat: placing it again moves it */
  unique?: boolean;
}

export const MAIN_Y = 1.09;
export const FLY_Y = 3.53;
export const TOP_Y = 5.62;
const HALF = Math.PI / 2;

export const ZONES: Zone[] = [
  { id: "saloon-port", name: "Saloon, port side", deck: "main", at: [3.7, MAIN_Y, -1.42], size: [3.3, 2], yaw: 0 },
  { id: "saloon-centre", name: "Saloon, centre", deck: "main", at: [3.65, MAIN_Y, -0.3], size: [1.5, 0.8], yaw: 0 },
  { id: "saloon-stbd", name: "Saloon, starboard side", deck: "main", at: [3.75, MAIN_Y, 1.9], size: [2.9, 1], yaw: Math.PI },
  { id: "master", name: "Master suite", deck: "main", at: [-4.45, MAIN_Y, -1.15], size: [2.3, 2.1], yaw: HALF },
  { id: "cabin", name: "Captain's cabin", deck: "main", at: [-6.07, MAIN_Y, -0.6], size: [2.1, 0.88], yaw: -HALF },
  { id: "bow", name: "Bow cockpit", deck: "main", at: [7.55, MAIN_Y, 0], size: [4.2, 2.2], yaw: -HALF },
  { id: "aft-port", name: "Aft deck, port", deck: "main", at: [-8.02, MAIN_Y, -2.3], size: [1.05, 1.5], yaw: 0 },
  { id: "aft-stbd", name: "Aft deck, starboard", deck: "main", at: [-8.02, MAIN_Y, 2.2], size: [1.05, 1.6], yaw: Math.PI },
  { id: "stern", name: "Stern platform", deck: "main", at: [-9.75, 0.75, 0], size: [2.6, 1.3], yaw: HALF },
  { id: "fly-aft", name: "Flybridge, aft", deck: "fly", at: [-6.5, FLY_Y, 0.45], size: [3.5, 1.75], yaw: HALF },
  { id: "fly-port", name: "Flybridge, port side", deck: "fly", at: [-3.53, FLY_Y, -2.15], size: [3, 1.6], yaw: 0 },
  { id: "fly-stbd", name: "Flybridge, starboard side", deck: "fly", at: [-3.53, FLY_Y, 2.15], size: [3, 1.6], yaw: Math.PI, mirror: true },
  { id: "fly-mid", name: "Flybridge, under the hardtop", deck: "fly", at: [-0.45, FLY_Y, 0], size: [2.7, 2], yaw: HALF },
  { id: "raft-port", name: "Flybridge locker, port", deck: "fly", at: [-7.0, 4.16, -2.62], size: [1.4, 0.6], yaw: 0 },
  { id: "raft-stbd", name: "Flybridge locker, starboard", deck: "fly", at: [-7.0, 4.16, 2.62], size: [1.4, 0.6], yaw: Math.PI },
  { id: "roof", name: "Hardtop roof", deck: "systems", at: [-1.1, TOP_Y, 0], size: [4.8, 3.7], yaw: 0 },
  { id: "mast-fwd", name: "Hardtop, forward edge", deck: "systems", at: [1.65, TOP_Y, 0], size: [0.6, 0.8], yaw: 0 },
  { id: "mast-aft", name: "Hardtop, aft edge", deck: "systems", at: [-3.85, TOP_Y, 0], size: [0.6, 0.8], yaw: 0 },
  { id: "lights-stern", name: "Underwater, across the stern", deck: "systems", at: [-9.1, -0.2, 0], size: [0.3, 5.6], yaw: 0 },
  { id: "lights-side", name: "Underwater, along both hulls", deck: "systems", at: [-1, -0.2, 3.1], size: [11, 0.3], yaw: 0 },
];

export const ITEMS: Item[] = [
  { id: "sofa-u", name: "U-shaped sofa", note: "Two chaises, faces the sea", zones: ["saloon-port"], seats: 7, status: "included" },
  { id: "sofa-long", name: "Long sofa", note: "Completes the conversation circle", zones: ["saloon-stbd"], seats: 4, status: "included" },
  { id: "majlis", name: "Majlis seating", note: "Low floor seating with bolsters", zones: ["saloon-port", "fly-aft"], seats: 8, status: "request" },
  { id: "dining", name: "Dining table for six", note: "Timber top, six chairs", zones: ["saloon-port", "fly-aft", "fly-port", "fly-stbd"], seats: 6, status: "request" },
  { id: "media", name: "Media wall", note: "Screen on a timber console", zones: ["saloon-stbd"], status: "request" },
  { id: "desk", name: "Work desk", note: "Desk, chair and shelf", zones: ["saloon-stbd", "cabin"], seats: 1, status: "request" },
  { id: "table-wood", name: "Timber coffee table", note: "Dark timber with a tray top", zones: ["saloon-centre"], status: "included" },
  { id: "table-glass", name: "Glass coffee table", note: "Folded clear glass", zones: ["saloon-centre"], status: "request" },
  { id: "ottomans", name: "Round ottomans", note: "A pair, for feet or trays", zones: ["saloon-centre"], seats: 2, status: "request" },
  { id: "bed-queen", name: "Queen bed", note: "Padded headboard, two side tables", zones: ["master"], status: "included" },
  { id: "bed-twin", name: "Twin beds", note: "Two singles with a shared table", zones: ["master"], status: "request" },
  { id: "office", name: "Private office", note: "Desk and seating in place of the master cabin", zones: ["master"], seats: 3, status: "option" },
  { id: "berth", name: "Captain's berth", note: "Single berth", zones: ["cabin"], status: "included" },
  { id: "bunks", name: "Bunk beds", note: "Turns the cabin into a kids' room", zones: ["cabin"], status: "request" },
  { id: "bow-lounge", name: "Bow lounge", note: "Wraparound bench around a timber table", zones: ["bow"], seats: 8, status: "included" },
  { id: "bow-sunpad", name: "Bow sunpad", note: "Tables away, one flat sunbathing area", zones: ["bow"], status: "request" },
  { id: "spa", name: "Spa pool", note: "Bow only: a full pool is heavy, so it stays low. Needs a stability check.", zones: ["bow"], seats: 4, status: "request", unique: true },
  { id: "aft-sunpad", name: "Aft sunpad", note: "Cushioned top over a locker", zones: ["aft-port", "aft-stbd"], status: "request" },
  { id: "grill", name: "Grill station", note: "Grill, sink and worktop", zones: ["aft-port", "aft-stbd", "fly-port", "fly-stbd"], status: "request" },
  { id: "watersports", name: "Watersports rack", note: "Paddle boards and dive bottles", zones: ["aft-port", "aft-stbd"], status: "request" },
  { id: "tender", name: "Tender and davit", note: "Small boat carried across the stern", zones: ["stern"], status: "option" },
  { id: "raft", name: "Life raft", note: "In the cradle space, with jackets and safety pack", zones: ["raft-port", "raft-stbd"], status: "option" },
  { id: "fly-sunpad", name: "Flybridge sunpad", note: "Four loungers side by side", zones: ["fly-aft"], status: "included" },
  { id: "loungers", name: "Sun loungers", note: "A pair with adjustable backs", zones: ["fly-aft", "fly-port", "fly-stbd"], status: "request" },
  { id: "fly-lounge", name: "Corner lounge", note: "L-shaped sofa, timber table", zones: ["fly-port", "fly-stbd"], seats: 5, status: "included" },
  { id: "fly-bar", name: "Flybridge bar", note: "U-shaped bar with seven stools", zones: ["fly-mid"], seats: 7, status: "included" },
  { id: "fly-club", name: "Shaded club lounge", note: "Two sofas around low ottomans", zones: ["fly-mid"], seats: 6, status: "request" },
  { id: "solar", name: "Solar hardtop", note: "Panels, lithium battery bank and inverter", zones: ["roof"], status: "option" },
  { id: "radar", name: "Radar", note: "Open-array or dome type to be agreed", zones: ["mast-fwd", "mast-aft"], status: "request", unique: true },
  { id: "satdome", name: "Satellite dome", note: "Internet and TV offshore", zones: ["mast-fwd", "mast-aft"], status: "request", unique: true },
  { id: "lights", name: "Underwater lights", note: "A set of 10. Choose where they shine.", zones: ["lights-stern", "lights-side"], status: "included", unique: true },
];

export type FinishKey = "hull" | "accent" | "cladding" | "deck" | "wood" | "fabric" | "stone";
export interface Swatch { id: string; name: string; hex: string; status: Status }
export interface FinishGroup { key: FinishKey; name: string; where: "exterior" | "interior"; options: Swatch[] }

export const FINISHES: FinishGroup[] = [
  { key: "hull", name: "Hull and roof", where: "exterior", options: [
    { id: "white", name: "Gloss white", hex: "#f3f4f2", status: "included" },
    { id: "pearl", name: "Pearl sand", hex: "#d8ccb8", status: "request" },
    { id: "silver", name: "Silver grey", hex: "#a3abb0", status: "request" },
    { id: "navy", name: "Gulf navy", hex: "#16293f", status: "request" },
  ] },
  { key: "accent", name: "Hardtop and trim", where: "exterior", options: [
    { id: "graphite", name: "Graphite", hex: "#39424d", status: "included" },
    { id: "black", name: "Black", hex: "#15181a", status: "request" },
    { id: "bronze", name: "Bronze", hex: "#6b5644", status: "request" },
    { id: "match", name: "White", hex: "#eceeec", status: "request" },
  ] },
  { key: "cladding", name: "Side cladding", where: "exterior", options: [
    { id: "slate", name: "Black slats", hex: "#1c1f22", status: "included" },
    { id: "wenge", name: "Dark timber slats", hex: "#3b2a21", status: "included" },
    { id: "teak", name: "Teak slats", hex: "#94623b", status: "request" },
  ] },
  { key: "deck", name: "Decking", where: "exterior", options: [
    { id: "driftwood", name: "Grey composite", hex: "#a39a8f", status: "included" },
    { id: "teak", name: "Synthetic teak", hex: "#b98a5b", status: "option" },
    { id: "charcoal", name: "Charcoal", hex: "#4d4f50", status: "request" },
  ] },
  { key: "wood", name: "Joinery", where: "interior", options: [
    { id: "walnut", name: "Walnut", hex: "#8a5230", status: "included" },
    { id: "oak", name: "Light oak", hex: "#c39a69", status: "request" },
    { id: "wenge", name: "Smoked wenge", hex: "#46332a", status: "request" },
  ] },
  { key: "fabric", name: "Upholstery", where: "interior", options: [
    { id: "sand", name: "Sand", hex: "#cbbfac", status: "included" },
    { id: "stone", name: "Stone grey", hex: "#96968f", status: "included" },
    { id: "cognac", name: "Cognac", hex: "#9c5c34", status: "included" },
    { id: "lagoon", name: "Deep lagoon", hex: "#24545a", status: "included" },
  ] },
  { key: "stone", name: "Counters", where: "interior", options: [
    { id: "corian", name: "White Corian", hex: "#eceae5", status: "included" },
    { id: "nero", name: "Polished black stone", hex: "#17181a", status: "request" },
    { id: "travertine", name: "Travertine", hex: "#cbb596", status: "request" },
  ] },
];

export const DRIVES: { id: string; name: string; note: string; status: Status }[] = [
  { id: "outboard", name: "Twin outboards", note: "With steering system. Cruises at 10 to 12 knots.", status: "included" },
  { id: "electric", name: "Solar-electric", note: "V-Marine can design this in. Speed and range are set by the naval architects.", status: "request" },
];

/** Equipment with a fixed place on board. Boxes follow the preliminary tank and equipment plan. */
export interface Extra {
  id: string; name: string; note: string; where: string; status: Status;
  /** centre and size, boat axes */
  at: [number, number, number]; size: [number, number, number];
}
export const EXTRAS: Extra[] = [
  { id: "thruster", name: "Bow thruster and joystick", note: "Easier docking in tight marinas", where: "Forward in the port hull", status: "option", at: [6.2, -0.05, -2.1], size: [0.45, 0.5, 0.9] },
  { id: "genset", name: "Larger generator, 18 kW", note: "Replaces the standard 13.5 kVA set", where: "Aft in the starboard hull", status: "option", at: [-7.18, 0.1, 2.15], size: [1.05, 0.6, 0.62] },
  { id: "watermaker", name: "Watermaker", note: "Makes fresh water from the sea", where: "Starboard hull, forward of the fresh water tank", status: "option", at: [3.1, 0.05, 2.15], size: [0.8, 0.5, 0.5] },
  { id: "av", name: "AIS, VHF and audio-visual pack", note: "Seen by ships, heard on deck", where: "Helm and saloon", status: "option", at: [2.3, 4.75, 0.55], size: [0.3, 0.28, 0.5] },
];

export interface Build {
  finish: Record<FinishKey, string>;
  placed: Record<string, string | null>;
  drive: string;
  extras: string[];
}

const STANDARD_PLACED: Record<string, string | null> = {
  "saloon-port": "sofa-u", "saloon-centre": "table-wood", "saloon-stbd": "sofa-long",
  master: "bed-queen", cabin: "berth", bow: "bow-lounge", "aft-port": null, "aft-stbd": null, stern: null,
  "fly-aft": "fly-sunpad", "fly-port": "fly-lounge", "fly-stbd": "fly-lounge", "fly-mid": "fly-bar",
  "raft-port": null, "raft-stbd": null, roof: null, "mast-fwd": null, "mast-aft": null, "lights-stern": "lights", "lights-side": null,
};

export const STANDARD: Build = {
  finish: { hull: "white", accent: "graphite", cladding: "slate", deck: "driftwood", wood: "walnut", fabric: "sand", stone: "corian" },
  placed: STANDARD_PLACED,
  drive: "outboard",
  extras: [],
};

export const PRESETS: { id: string; name: string; note: string; build: Build }[] = [
  { id: "standard", name: "As designed", note: "V-Marine's standard layout", build: STANDARD },
  { id: "family", name: "Family", note: "Bunks, dining and watersports", build: {
    ...STANDARD, extras: ["thruster", "watermaker"], finish: { ...STANDARD.finish, deck: "teak", wood: "oak", fabric: "stone" },
    placed: { ...STANDARD_PLACED, cabin: "bunks", "fly-port": "dining", "aft-stbd": "watersports", bow: "bow-sunpad", "saloon-stbd": "media", "saloon-centre": "ottomans", stern: "tender", "raft-port": "raft", roof: "solar" },
  } },
  { id: "host", name: "Majlis", note: "Built around hosting", build: {
    ...STANDARD, extras: ["genset", "av"], finish: { ...STANDARD.finish, hull: "pearl", accent: "bronze", cladding: "teak", fabric: "cognac", stone: "travertine" },
    placed: { ...STANDARD_PLACED, "saloon-port": "majlis", "saloon-centre": "ottomans", "fly-aft": "majlis", "fly-mid": "fly-club", "fly-stbd": "grill", roof: "solar", "mast-aft": "satdome" },
  } },
];

export const SPECS = [["Length", "18.3 m"], ["Beam", "6.5 m"], ["Draft", "0.70 m"], ["Guests", "Up to 30"]] as const;

export const zoneById = (id: string) => ZONES.find((z) => z.id === id)!;
export const itemById = (id: string) => ITEMS.find((i) => i.id === id)!;
export const swatch = (key: FinishKey, id: string) => {
  const g = FINISHES.find((f) => f.key === key)!;
  return g.options.find((o) => o.id === id) ?? g.options[0];
};
export const itemsFor = (zoneId: string) => ITEMS.filter((i) => i.zones.includes(zoneId));
export const countSeats = (b: Build) => 4 /* saloon bar stools */ +
  Object.values(b.placed).reduce((n, id) => n + (id ? itemById(id).seats ?? 0 : 0), 0);

/** Puts an item in a zone. Unique items move. */
export function place(b: Build, zoneId: string, itemId: string | null): Build {
  const placed = { ...b.placed };
  if (itemId && itemById(itemId).unique) for (const z in placed) if (placed[z] === itemId) placed[z] = null;
  placed[zoneId] = itemId;
  return { ...b, placed };
}

/* ---- Design code: letters and digits only, so it also works as a URL hash ---- */
const A = "0123456789abcdefghijklmnopqrstuvwxyz";
const VERSION = "a";

export function encode(b: Build): string {
  const f = FINISHES.map((g) => A[Math.max(0, g.options.findIndex((o) => o.id === b.finish[g.key]))]).join("");
  const p = ZONES.map((z) => A[b.placed[z.id] ? itemsFor(z.id).findIndex((i) => i.id === b.placed[z.id]) + 1 : 0]).join("");
  const x = EXTRAS.reduce((n, e, i) => n + (b.extras.includes(e.id) ? 1 << i : 0), 0);
  return `r60${VERSION}-${f}-${p}-${DRIVES.findIndex((d) => d.id === b.drive)}${x.toString(36)}`;
}

export function decode(code: string): Build | null {
  const m = /^r60a-([0-9a-z]+)-([0-9a-z]+)-([0-9])([0-9a-z]+)$/.exec(code.trim().toLowerCase().replace(/^#/, ""));
  if (!m || m[1].length !== FINISHES.length || m[2].length !== ZONES.length || !DRIVES[+m[3]]) return null;
  const finish = {} as Build["finish"];
  for (const [i, g] of FINISHES.entries()) {
    const o = g.options[A.indexOf(m[1][i])];
    if (!o) return null;
    finish[g.key] = o.id;
  }
  const placed: Build["placed"] = {};
  for (const [i, z] of ZONES.entries()) {
    const n = A.indexOf(m[2][i]);
    const it = itemsFor(z.id)[n - 1];
    if (n && !it) return null;
    placed[z.id] = n ? it.id : null;
  }
  const x = parseInt(m[4], 36);
  return { finish, placed, drive: DRIVES[+m[3]].id, extras: EXTRAS.filter((_, i) => x & (1 << i)).map((e) => e.id) };
}

/** Plain-text build sheet, for WhatsApp, email and copy. */
export function describe(b: Build): string {
  const lines = ["RISE 60: my design", `Design code: ${encode(b)}`, ""];
  for (const g of FINISHES) lines.push(`${g.name}: ${swatch(g.key, b.finish[g.key]).name}`);
  lines.push(`Drive: ${DRIVES.find((d) => d.id === b.drive)!.name}`, "");
  for (const z of ZONES) if (b.placed[z.id]) lines.push(`${z.name}: ${itemById(b.placed[z.id]!).name}`);
  for (const e of EXTRAS) if (b.extras.includes(e.id)) lines.push(`${e.where}: ${e.name}`);
  return lines.join("\n");
}
