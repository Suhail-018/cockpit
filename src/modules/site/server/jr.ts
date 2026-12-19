import "server-only";
import { type LiveJourneyDetail } from "./catalog";
import { ADDIS, DEST, PRESENTATION, type Presentation, type RoutePoint } from "../journeys-presentation";

/*
 * Maps one journey's cockpit record + its presentation extras onto the shape the detail template expects
 * (the `JR` object in src/modules/site/legacy/trip.html). The template renders every section from this; the
 * bridge (adapter/bridge.js, trip()) drops it in place of the page's own literal for a generated journey.
 *
 * Content (name, price, nights, departures, highlights, itinerary, inclusions) comes from the Journeys desk.
 * Visual extras (gallery, per-day images, map) come from journeys-presentation.ts, or sensible defaults when
 * absent, so every live journey renders a complete page. The UAE Circuit is never mapped here — it keeps its
 * own approved page.
 */

/** The template's JR shape. Tuples match how trip.html destructures each list. */
export interface JR {
  id: string; name: string; nights: number; price: number; deposit: number;
  cities: string; img: string; to: string;
  departures: { d: string; label: string; seats: number }[];
  gallery: [string, string][];
  deck: [string, string, string][];
  dayImg: string[];
  glance: [string, string, string][];
  highlights: [string, string, string, string][];
  route: RoutePoint[];
  days: [string, string, string, string[], string, string][];
  inc: [string, string, string, string][];
  exc: string[];
  faq: [string, string][];
}

// icon rings and a colour palette — reused across sections so a generated page looks composed, not random
const DAY_ICONS = ["i-plane", "i-pillar", "i-car", "i-bank", "i-sun2", "i-beach", "i-compass"];
const HL_ICONS = ["i-pillar", "i-bank", "i-sun2", "i-beach", "i-compass", "i-users"];
const INC_ICONS = ["i-plane", "i-bed", "i-pass", "i-sun2", "i-users", "i-car"];
const COLORS = ["#00897b", "#1e88e5", "#ef6c00", "#00a5bd", "#7e57c2", "#e5394f"];
const at = <T>(a: T[], i: number): T => a[i % a.length] as T;

/** "B D" → "Breakfast · Dinner"; "—"/empty → "—". */
function meals(m?: string): string {
  const map: Record<string, string> = { B: "Breakfast", L: "Lunch", D: "Dinner" };
  const parts = String(m ?? "").trim().split(/\s+/).filter(Boolean).map((x) => map[x]).filter(Boolean);
  return parts.length ? parts.join(" · ") : "—";
}

/** The image slug the template uses in `img/<slug>.webp`: strip any folder and extension. */
function slug(img: string | null, fallback = "j-uae"): string {
  if (!img) return fallback;
  return img.replace(/^.*\//, "").replace(/\.\w+$/, "");
}

const DEFAULT_FAQ: [string, string][] = [
  ["How do I pay?", "Reserve with a deposit and pay the balance before departure; the due date is on your written quote. You can pay by Telebirr, Chapa or bank transfer."],
  ["Can I customise this trip?", "Yes — tap “Customise this trip” and tell us what to add or change, and we will send you an updated quote."],
  ["Can I travel solo?", "Yes. Prices are per person on a twin-share basis; a single room is available with a supplement we confirm in your quote."],
  ["Is travel insurance included?", "Check what’s included below. If insurance isn’t listed, ask your advisor and we’ll help arrange cover."],
];

export function recordToJR(j: LiveJourneyDetail, pres: Presentation = PRESENTATION[j.id] ?? {}): JR {
  const nights = Number(j.nights ?? 0);
  const price = Number(j.price ?? 0);
  const hero = slug(j.img);
  const dest = j.dest ? DEST[j.dest] : undefined;

  // departures: the ones the website can still sell, else any that haven't gone (same rule as the catalogue)
  let deps = j.deps.filter((d) => d.onSale);
  if (!deps.length) deps = j.deps.filter((d) => !d.past);
  const departures = deps.map((d) => ({ d: d.date, label: d.label || "Group departure", seats: Math.max(0, d.left) }));

  // itinerary: [title, desc, icon, bullets, overnight, meals]
  const days = j.days.map((d, i): [string, string, string, string[], string, string] =>
    [String(d.t ?? `Day ${i + 1}`), String(d.b ?? ""), at(DAY_ICONS, i), [], d.stay || "—", meals(d.m)]);

  const cities = Array.from(new Set(j.days.map((d) => d.stay).filter((s): s is string => !!s && s !== "—"))).join(" · ")
    || j.region || j.name;

  const route: RoutePoint[] = pres.route ?? [
    ADDIS,
    [dest?.name || j.region || "Destination", nights ? `Days 1–${nights}` : "Your trip", dest?.lat ?? 15.0, dest?.lon ?? 42.0, nights],
    ["Addis Ababa", "Fly home", 9.0, 38.7, 0],
  ];

  const glance: [string, string, string][] = [
    ["Departure", "Addis Ababa (ADD)", "i-plane"],
    ["Duration", nights ? `${nights} nights / ${nights + 1} days` : "On request", "i-timer"],
    ["Stay", j.basis || "Hotels with breakfast", "i-bed"],
    ["Departures", departures.length ? "Group dates" : "Dates on request", "i-users"],
    ["Visa", "Visa support included", "i-pass"],
    ["To reserve", "50% deposit", "i-card"],
  ];

  return {
    id: j.id, name: j.name, nights, price, deposit: 0.5, cities, img: hero, to: dest?.iata || "",
    departures,
    gallery: pres.gallery ?? [[hero, j.name]],
    deck: pres.deck ?? [[hero, j.region || j.name, j.tagline || j.name]],
    dayImg: pres.dayImg ?? days.map(() => hero),
    glance,
    highlights: j.highlights.map((h, i): [string, string, string, string] => [String(h), "", at(HL_ICONS, i), at(COLORS, i)]),
    route,
    days,
    inc: j.inc.map((t, i): [string, string, string, string] => [String(t), "", at(INC_ICONS, i), at(COLORS, i)]),
    exc: j.exc.map(String),
    faq: DEFAULT_FAQ,
  };
}

/**
 * The static UAE chrome the template hard-codes (title, hero, SEO, breadcrumb, save button) → this journey's
 * words, applied server-side by renderPage for a generated journey. Anchored to unique strings so it can
 * never touch the UAE page (which is served without any of this) or the wrong element.
 */
export function chromeReplacements(jr: JR): [string, string][] {
  const name = jr.name;
  const desc = `${name} from Addis Ababa${jr.nights ? `: ${jr.nights} nights` : ""}${jr.price ? `, from ${jr.price.toLocaleString("en-US")} Br per person` : ""}. Group departures, prices and seats from the Four Winds team.`;
  // the UAE-specific description prose is identical in <meta name="description"> and og:description — one entry replaces both
  const uaeDesc = "UAE Circuit from Addis Ababa: 7 nights in Abu Dhabi, Dubai and Ras Al Khaimah with return flights, 5★ hotels with breakfast and the UAE tourist visa. From 117,999 Br per person.";
  return [
    ["<title>UAE Circuit · Four Winds</title>", `<title>${esc(name)} · Four Winds</title>`],
    [uaeDesc, esc(desc)],
    [`content="UAE Circuit from Addis Ababa · Four Winds"`, `content="${esc(name)} from Addis Ababa · Four Winds"`],
    // hero heading: "UAE" + italic "Circuit" across two animated lines → the journey name on one line
    [`<h1><span class="ln"><span style="--dl:.15s">UAE</span></span><span class="ln"><em><span style="--dl:.3s">Circuit</span></em></span></h1>`,
      `<h1><span class="ln"><span style="--dl:.15s">${esc(name)}</span></span></h1>`],
    [`aria-label="Save UAE Circuit"`, `aria-label="Save ${esc(name)}"`],
    [`<span aria-current="page">UAE Circuit</span>`, `<span aria-current="page">${esc(name)}</span>`],
    ["Be the first to review UAE Circuit after your trip.", `Be the first to review ${esc(name)} after your trip.`],
    ["The journey detail page for UAE Circuit on the Four Winds travel agency", `The journey detail page for ${esc(name)} on the Four Winds travel agency`],
    [`"@type":"ListItem","position":3,"name":"UAE Circuit"`, `"@type":"ListItem","position":3,"name":"${esc(name)}"`],
    [`"@type":"TouristTrip","name":"UAE Circuit"`, `"@type":"TouristTrip","name":"${esc(name)}"`],
  ];
}

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
