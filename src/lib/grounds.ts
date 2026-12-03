/**
 * the grounds: what the page is written on. the visitor picks one in the
 * switcher at the top of the first screen (or by answering the agents' question
 * about it) and the pick is kept for the next visit.
 *
 * this list is the one place a ground is named. its colours are the block of the
 * same name in src/styles.css (`:root[data-ground='…']`), and a test checks that
 * every ground here has a block there and that every block defines the same tokens.
 * to drop a ground, delete its line here and its block there; to make another the
 * default, change DEFAULT_GROUND.
 */
export type Ground = {
    id: string;
    /** the word on the switcher and in the agents' question */
    label: string;
    /** whether the ground is light or dark, for everything that only cares about that */
    scheme: "light" | "dark";
    /** a note for mike, not shown anywhere */
    note: string;
};

export const GROUNDS = [
    { id: "paper", label: "paper", scheme: "light", note: "the default: a warm sheet, cobalt ink" },
    { id: "cobalt", label: "cobalt", scheme: "dark", note: "kept for now; mike wonders whether cobalt has become an ai default" },
    { id: "night", label: "night", scheme: "dark", note: "the dark one" },
    { id: "pad", label: "legal pad", scheme: "light", note: "new on 4 dec 2026: could replace paper" },
    { id: "bottle", label: "bottle", scheme: "dark", note: "new on 4 dec 2026: could replace cobalt" },
] as const satisfies ReadonlyArray<Ground>;

export type GroundId = (typeof GROUNDS)[number]["id"];

export const DEFAULT_GROUND: GroundId = "paper";

/** the localStorage key the pick is kept under */
export const GROUND_KEY = "ground";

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
    try {
        localStorage.setItem(GROUND_KEY, ground.id);
    } catch {
        // private mode etc., the switcher still works for this visit
    }
    for (const listener of listeners) listener(ground.id);
}

/**
 * the script that runs in the head before first paint, so a saved ground never
 * flashes the default first. built from the list, so a new ground needs no edit here
 */
export const GROUND_INIT = `(function(){var s=${JSON.stringify(
    Object.fromEntries(GROUNDS.map((g) => [g.id, g.scheme])),
)},g=${JSON.stringify(DEFAULT_GROUND)};try{var v=localStorage.getItem(${JSON.stringify(GROUND_KEY)});if(v&&Object.prototype.hasOwnProperty.call(s,v))g=v}catch(e){}var r=document.documentElement;r.dataset.ground=g;r.dataset.theme=s[g]})()`;
