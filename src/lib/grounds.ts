/**
 * the grounds: the page is bright or dark. the visitor picks in the switcher at the
 * top of the first screen (or by answering the agents' question about it) and the
 * pick is kept for the next visit.
 *
 * this list is the one place a ground is named. its colours are the block of the
 * same name in src/styles.css (`:root[data-ground='…']`), and a test checks that
 * both have a block there defining the same tokens. a project's own two colours are
 * `field` on its entry in showcase.ts. RETIRED says where a visitor lands who had
 * picked a ground that is gone; to make dark the default, change DEFAULT_GROUND.
 */
export type Ground = {
    id: string;
    /** the word on the switcher and in the agents' question */
    label: string;
    /** whether the ground is light or dark, for everything that only cares about that */
    scheme: "light" | "dark";
    /** the page's colour as a hex, for the phone's own bar over it (theme-color takes no oklch everywhere) */
    bar: string;
    /** a note for mike, not shown anywhere */
    note: string;
};

export const GROUNDS = [
    { id: "bright", label: "bright", scheme: "light", bar: "#f8f3e6", note: "the default: the warm white sheet, an orange headline (mike's pick, 4 dec 2026), and the projects in their bright colours" },
    { id: "dark", label: "dark", scheme: "dark", bar: "#0c0b11", note: "the same page with the lights off: near-black, and the projects in the deep version of the same colours" },
] as const satisfies ReadonlyArray<Ground>;

export type GroundId = (typeof GROUNDS)[number]["id"];

export const DEFAULT_GROUND: GroundId = "bright";

/** the localStorage key the pick is kept under */
export const GROUND_KEY = "ground";

/**
 * grounds that were offered once and are gone, and where a visitor who picked one
 * lands instead: the light ones on bright, the others on dark (paper, aubergine and
 * obsidian became these two on 24 dec 2026). anything else unknown lands on
 * the default. the head script reads this, and rewrites the saved pick on the way
 */
export const RETIRED: Readonly<Record<string, GroundId>> = {
    paper: "bright",
    pad: "bright",
    bottle: "bright",
    aubergine: "dark",
    obsidian: "dark",
    night: "dark",
    cobalt: "dark",
};

export const isGround = (v: unknown): v is GroundId =>
    typeof v === "string" && GROUNDS.some((g) => g.id === v);

export const groundById = (id: GroundId): Ground => GROUNDS.find((g) => g.id === id) ?? GROUNDS[0];

/** the ground the pre-paint head script put on the root; the default if it is missing */
export function readGround(): GroundId {
    if (typeof document === "undefined") return DEFAULT_GROUND;
    const g = document.documentElement.dataset.ground;
    return isGround(g) ? g : DEFAULT_GROUND;
}

const listeners = new Set<(ground: GroundId) => void>();

/** hear every change of ground, whoever made it; returns the way to stop listening */
export function onGround(listener: (ground: GroundId) => void): () => void {
    listeners.add(listener);
    return () => {
        listeners.delete(listener);
    };
}

/**
 * put a ground on the root and remember it. data-theme goes on beside it as light
 * or dark, which is all the older stylesheets ask about
 */
export function applyGround(id: GroundId): void {
    const ground = groundById(id);
    const root = document.documentElement;
    root.dataset.ground = ground.id;
    root.dataset.theme = ground.scheme;
    for (const meta of document.querySelectorAll<HTMLMetaElement>("meta[name=theme-color]")) meta.content = ground.bar;
    try {
        localStorage.setItem(GROUND_KEY, ground.id);
    } catch {
        // private mode etc., the switcher still works for this visit
    }
    for (const listener of listeners) listener(id);
}

/**
 * the same, seen happening: the new page comes up over the old one from the foot of the
 * screen behind a string, like every block does (styles.css, ground-rise). a browser
 * without view transitions, or somebody who asked for less motion, gets it at once
 */
export function turnGround(id: GroundId): void {
    const still = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    if (id === readGround() || still || !document.startViewTransition) return applyGround(id);
    const string = document.createElement("div");
    string.className = "ground-string";
    document.body.append(string);
    document.startViewTransition(() => applyGround(id)).finished.finally(() => string.remove());
}

/**
 * the script that runs in the head before first paint, so a saved ground never
 * flashes the default first. built from the list, so a new ground needs no edit here.
 * a retired ground is moved to its stand-in and the stand-in is saved
 */
export const GROUND_INIT = `(function(){var s=${JSON.stringify(
    Object.fromEntries(GROUNDS.map((g) => [g.id, g.scheme])),
)},b=${JSON.stringify(Object.fromEntries(GROUNDS.map((g) => [g.id, g.bar])))},o=${JSON.stringify(RETIRED)},h=Object.prototype.hasOwnProperty,g=${JSON.stringify(DEFAULT_GROUND)};try{var v=localStorage.getItem(${JSON.stringify(GROUND_KEY)});if(v&&h.call(o,v)){v=o[v];try{localStorage.setItem(${JSON.stringify(GROUND_KEY)},v)}catch(e){}}if(v&&h.call(s,v))g=v}catch(e){}var r=document.documentElement;r.dataset.ground=g;r.dataset.theme=s[g];document.querySelectorAll("meta[name=theme-color]").forEach(function(m){m.content=b[g]})})()`;
