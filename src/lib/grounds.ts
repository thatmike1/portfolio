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
export type LabModel = "Codex" | "Gemini Neon";

export type Ground = {
    id: string;
    /** the word on the switcher and in the agents' question */
    label: string;
    /** whether the ground is light or dark, for everything that only cares about that */
    scheme: "light" | "dark";
    /** a note for mike, not shown anywhere */
    note: string;
    model?: LabModel;
};

export const GROUNDS = [
    { id: "paper", label: "paper", scheme: "light", note: "the default: a warm sheet, cobalt ink" },
    { id: "cobalt", label: "cobalt", scheme: "dark", note: "kept for now; mike wonders whether cobalt has become an ai default" },
    { id: "night", label: "night", scheme: "dark", note: "the dark one" },
    { id: "pad", label: "legal pad", scheme: "light", note: "new on 4 dec 2026: could replace paper" },
    { id: "bottle", label: "bottle", scheme: "dark", note: "new on 4 dec 2026: could replace cobalt" },
    { id: "marigold", model: "Codex", label: "marigold", scheme: "light", note: "a golden orange print sheet with espresso ink and a wine-raspberry strike" },
    { id: "absinthe", model: "Codex", label: "absinthe", scheme: "light", note: "a sharp yellow-green with black olive ink and a distinctly pink pen" },
    { id: "pool-enamel", model: "Codex", label: "pool enamel", scheme: "light", note: "an almost electric swimming-pool blue with blue-black ink and a mulberry strike" },
    { id: "carbon-copy", model: "Codex", label: "carbon copy", scheme: "dark", note: "a blue-grey graphite sheet with warm white ink and an electric pink strike" },
    { id: "aubergine", model: "Codex", label: "aubergine", scheme: "dark", note: "black-plum printer’s ink with eggshell type and an almost neon raspberry mark" },
    { id: "kiln", model: "Codex", label: "kiln", scheme: "dark", note: "deep iron-red clay with pale chalk type and a cool pink mark that stays separate from the ground" },
    { id: "iris", model: "Gemini Neon", label: "iris", scheme: "dark", note: "royal dioxazine violet with warm ivory ink" },
    { id: "prussian", model: "Gemini Neon", label: "prussian", scheme: "dark", note: "steel prussian slate-blue with the tone of risograph ink" },
    { id: "espresso", model: "Gemini Neon", label: "espresso", scheme: "dark", note: "roasted walnut with parchment ink and burnished copper chip shadows" },
    { id: "obsidian", model: "Gemini Neon", label: "obsidian", scheme: "dark", note: "gallery-black vinyl with bone-white type and electric violet chip shadows" },
    { id: "kraft", model: "Gemini Neon", label: "kraft", scheme: "light", note: "raw unbleached cardstock with deep espresso ink and an editorial berry pen" },
    { id: "zinc", model: "Gemini Neon", label: "zinc", scheme: "light", note: "cool architectural mineral stock with bold royal dioxazine-violet ink" },
    { id: "zinc-blue", model: "Gemini Neon", label: "zinc blue", scheme: "light", note: "zinc with paper’s headline ink" },
] as const satisfies ReadonlyArray<Ground>;

export type GroundId = (typeof GROUNDS)[number]["id"];

export const DEFAULT_GROUND: GroundId = "paper";

/** the portfolio controls show the original choices and the candidate on the page */
export function groundChoices(id: GroundId): ReadonlyArray<(typeof GROUNDS)[number]> {
    const originals = GROUNDS.filter((ground) => !("model" in ground));
    const picked = GROUNDS.find((ground) => ground.id === id && "model" in ground);
    return picked ? [...originals, picked] : originals;
}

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
    for (const listener of listeners) listener(id);
}

/**
 * the pre-paint script. a lab link overrides the visible ground for this load
 * without replacing the saved pick. both values are checked against the list.
 */
export const GROUND_INIT = `(function () {
    var schemes = ${JSON.stringify(Object.fromEntries(GROUNDS.map((ground) => [ground.id, ground.scheme])))};
    var ground = ${JSON.stringify(DEFAULT_GROUND)};
    function known(id) {
        return id && Object.prototype.hasOwnProperty.call(schemes, id);
    }
    try {
        var saved = localStorage.getItem(${JSON.stringify(GROUND_KEY)});
        if (known(saved)) ground = saved;
    } catch (e) {}
    if (location.pathname === "/" || location.pathname === "/lab/sample") {
        var sample = new URLSearchParams(location.search).get("ground");
        if (known(sample)) ground = sample;
    }
    var root = document.documentElement;
    root.dataset.ground = ground;
    root.dataset.theme = schemes[ground];
})()`;
