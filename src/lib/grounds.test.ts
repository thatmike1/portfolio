// @vitest-environment jsdom
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { DEFAULT_GROUND, GROUNDS, GROUND_INIT, GROUND_KEY, RETIRED, applyGround, isGround, onGround, readGround } from "./grounds";

// vitest runs from the repo root; under jsdom import.meta.url is not a file url
const css = readFileSync(join(process.cwd(), "src/styles.css"), "utf8");

/** the custom properties a ground's block in styles.css sets, by name */
function tokensOf(ground: string): Map<string, string> {
    const at = css.indexOf(`:root[data-ground='${ground}'] {`);
    if (at === -1) throw new Error(`styles.css has no block for the ground ${ground}`);
    const body = css.slice(css.indexOf("{", at) + 1, css.indexOf("\n}", at));
    const out = new Map<string, string>();
    for (const m of body.matchAll(/(--[a-z0-9-]+):\s*([^;]+);/g)) out.set(m[1], m[2].trim());
    return out;
}

/** oklch(l c h) to linear srgb, then the wcag relative luminance */
function luminance(oklch: string): number {
    const m = oklch.match(/oklch\(([\d.]+) ([\d.]+) ([\d.]+)\)/);
    if (!m) throw new Error(`not a plain oklch colour: ${oklch}`);
    const [L, C, H] = [Number(m[1]), Number(m[2]), (Number(m[3]) * Math.PI) / 180];
    const a = C * Math.cos(H);
    const b = C * Math.sin(H);
    const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3;
    const mm = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3;
    const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
    const clamp = (v: number) => Math.min(1, Math.max(0, v));
    const r = clamp(4.0767416621 * l - 3.3077115913 * mm + 0.2309699292 * s);
    const g = clamp(-1.2684380046 * l + 2.6097574011 * mm - 0.3413193965 * s);
    const bl = clamp(-0.0041960863 * l - 0.7034186147 * mm + 1.707614701 * s);
    return 0.2126 * r + 0.7152 * g + 0.0722 * bl;
}
const contrast = (x: string, y: string) => {
    const [hi, lo] = [luminance(x), luminance(y)].sort((p, q) => q - p);
    return (hi + 0.05) / (lo + 0.05);
};

describe("the grounds", () => {
    it("defaults to paper, and offers aubergine and obsidian beside it", () => {
        expect(DEFAULT_GROUND).toBe("paper");
        expect(GROUNDS.map((g) => g.id)).toEqual(["paper", "aubergine", "obsidian"]);
    });

    it("sends every retired ground to one that exists, and none of them is still offered", () => {
        expect(RETIRED).toEqual({ night: "obsidian", cobalt: "aubergine", pad: "paper", bottle: "paper" });
        for (const [gone, to] of Object.entries(RETIRED)) {
            expect(isGround(gone), gone).toBe(false);
            expect(isGround(to), to).toBe(true);
        }
    });

    it("has a block in styles.css for every ground, each defining the same tokens as paper", () => {
        const paper = [...tokensOf("paper").keys()].filter((k) => !k.startsWith("--font") && k !== "--ease-out").sort();
        expect(paper.length).toBeGreaterThan(25);
        for (const ground of GROUNDS) {
            const mine = [...tokensOf(ground.id).keys()].filter((k) => !k.startsWith("--font") && k !== "--ease-out").sort();
            expect(mine, ground.id).toEqual(paper);
        }
    });

    it("says light or dark the way its block does", () => {
        for (const ground of GROUNDS) {
            const at = css.indexOf(`:root[data-ground='${ground.id}'] {`);
            const scheme = css.slice(at).match(/color-scheme:\s*(light|dark)/)?.[1];
            expect(scheme, ground.id).toBe(ground.scheme);
        }
    });

    it("keeps text readable on every ground: ink 7:1, quiet text and the pen as text 4.5:1", () => {
        for (const ground of GROUNDS) {
            const t = tokensOf(ground.id);
            const bg = t.get("--bg") ?? "";
            expect(contrast(t.get("--ink") ?? "", bg), `${ground.id} ink`).toBeGreaterThanOrEqual(7);
            expect(contrast(t.get("--ink-2") ?? "", bg), `${ground.id} ink-2`).toBeGreaterThanOrEqual(7);
            expect(contrast(t.get("--muted") ?? "", bg), `${ground.id} muted`).toBeGreaterThanOrEqual(4.5);
            expect(contrast(t.get("--rasp-deep") ?? "", bg), `${ground.id} pen text`).toBeGreaterThanOrEqual(4.5);
            // the lede: 4.5:1 where it is small, 3:1 from 1408px where it is 24px and up.
            // a ground that writes it in its own ink passes on the ink's 7:1
            const ink = (name: string) => {
                const v = t.get(name) ?? "";
                return v === "var(--ink)" ? (t.get("--ink") ?? "") : v;
            };
            expect(contrast(ink("--lede-ink"), bg), `${ground.id} lede`).toBeGreaterThanOrEqual(4.5);
            expect(contrast(ink("--lede-ink-large"), bg), `${ground.id} large lede`).toBeGreaterThanOrEqual(3);
            // a caret's flag and a pressed answer: the ink that sits on the pen and on each agent's ink
            expect(contrast(t.get("--on-pen") ?? "", t.get("--rasp") ?? ""), `${ground.id} on pen`).toBeGreaterThanOrEqual(4.5);
            for (const a of ["--a1", "--a2", "--a3", "--a4"]) {
                expect(contrast(t.get(a) ?? "", bg), `${ground.id} ${a} on the ground`).toBeGreaterThanOrEqual(4.5);
                expect(contrast(t.get("--on-agent") ?? "", t.get(a) ?? ""), `${ground.id} on ${a}`).toBeGreaterThanOrEqual(4.5);
            }
        }
    });
});

describe("picking a ground", () => {
    beforeEach(() => {
        // node 26 ships a localStorage global of its own that is undefined without a
        // flag and hides jsdom's, so the tests bring a plain one
        const kept = new Map<string, string>();
        vi.stubGlobal("localStorage", {
            getItem: (key: string) => kept.get(key) ?? null,
            setItem: (key: string, value: string) => void kept.set(key, String(value)),
            removeItem: (key: string) => void kept.delete(key),
            clear: () => kept.clear(),
        });
        delete document.documentElement.dataset.ground;
        delete document.documentElement.dataset.theme;
    });

    it("puts the ground and its light-or-dark on the root and remembers it", () => {
        applyGround("aubergine");
        expect(document.documentElement.dataset.ground).toBe("aubergine");
        expect(document.documentElement.dataset.theme).toBe("dark");
        expect(localStorage.getItem(GROUND_KEY)).toBe("aubergine");
        expect(readGround()).toBe("aubergine");
        applyGround("paper");
        expect(document.documentElement.dataset.theme).toBe("light");
    });

    it("tells whoever is listening, until they stop", () => {
        const heard = vi.fn();
        const stop = onGround(heard);
        applyGround("obsidian");
        stop();
        applyGround("paper");
        expect(heard.mock.calls).toEqual([["obsidian"]]);
    });

    it("still switches when storage is closed", () => {
        vi.stubGlobal("localStorage", {
            getItem: () => null,
            setItem: () => {
                throw new Error("denied");
            },
        });
        applyGround("obsidian");
        expect(readGround()).toBe("obsidian");
    });

    it("reads paper off a root nobody has set, or one set to nonsense", () => {
        expect(readGround()).toBe("paper");
        document.documentElement.dataset.ground = "plaid";
        expect(readGround()).toBe("paper");
        expect(isGround("plaid")).toBe(false);
    });

    it("the head script restores a saved ground, and falls back to paper on anything else", () => {
        const boot = () => new Function(GROUND_INIT)();
        localStorage.setItem(GROUND_KEY, "obsidian");
        boot();
        expect(document.documentElement.dataset.ground).toBe("obsidian");
        expect(document.documentElement.dataset.theme).toBe("dark");
        for (const junk of ["plaid", "constructor", "__proto__", ""]) {
            localStorage.setItem(GROUND_KEY, junk);
            boot();
            expect(document.documentElement.dataset.ground, junk).toBe("paper");
            expect(document.documentElement.dataset.theme, junk).toBe("light");
        }
        localStorage.clear();
        boot();
        expect(document.documentElement.dataset.ground).toBe("paper");
    });

    it("the head script moves a visitor off a retired ground and saves where they landed", () => {
        const boot = () => new Function(GROUND_INIT)();
        for (const [gone, to] of [["night", "obsidian"], ["cobalt", "aubergine"], ["pad", "paper"], ["bottle", "paper"]]) {
            localStorage.setItem(GROUND_KEY, gone);
            boot();
            expect(document.documentElement.dataset.ground, gone).toBe(to);
            expect(localStorage.getItem(GROUND_KEY), gone).toBe(to);
        }
    });

    it("still lands a retired ground on its stand-in when storage refuses the write", () => {
        vi.stubGlobal("localStorage", {
            getItem: () => "night",
            setItem: () => {
                throw new Error("denied");
            },
        });
        new Function(GROUND_INIT)();
        expect(document.documentElement.dataset.ground).toBe("obsidian");
        expect(document.documentElement.dataset.theme).toBe("dark");
    });
});
