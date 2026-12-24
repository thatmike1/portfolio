import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { contrast } from "./contrast";
import { asFilm, asRoom, asTile, FOR_SALE, HIRE_ALSO, HIRE_PICKS, PROJECTS, SHELVES, shownOn } from "./showcase";
import type { Project } from "./showcase";

const SHOWN = PROJECTS.filter((p) => p.shown);
const TILE_SIZES = ["wide", "full", "half", "phones", "film", "buzz"];

/** every piece of copy a project carries, links' labels included, minus urls and images */
function copyOf(value: unknown): string[] {
    if (typeof value === "string") return [value];
    if (Array.isArray(value)) return value.flatMap(copyOf);
    if (value && typeof value === "object") {
        return Object.entries(value).flatMap(([key, field]) =>
            ["href", "image", "address", "source", "taken", "field"].includes(key) ? [] : copyOf(field),
        );
    }
    return [];
}

/** every address a project points at: its own, its links', and the ones inside its profile line */
function hrefsOf(project: Project): string[] {
    return [
        project.address,
        project.source,
        project.profile?.href ?? undefined,
        ...project.links.map((link) => link.href),
        ...[...(project.profile?.text ?? "").matchAll(/\]\(([^)]+)\)/g)].map((m) => m[1]),
    ].filter((href): href is string => Boolean(href));
}

/** the circular distance between two hue angles */
const hueGap = (a: number, b: number) => Math.min(Math.abs(a - b), 360 - Math.abs(a - b));

describe("the project list", () => {
    it("keeps ids unique, since each one is a fragment on the page", () => {
        const ids = PROJECTS.map((p) => p.id);
        expect(new Set(ids).size).toBe(ids.length);
    });

    it("gives every shown project a place, and what its size needs", () => {
        for (const project of SHOWN) {
            expect(project.place, project.id).toBeDefined();
            if (TILE_SIZES.includes(project.place!.size)) {
                expect(() => asTile(project), project.id).not.toThrow();
                // a tile shows a picture, or a live window or buzz's phone in its place
                expect(project.shots.length > 0 || project.window === "live" || project.place!.size === "buzz", project.id).toBe(true);
                for (const shot of project.shots) expect(shot.alt.length, project.id).toBeGreaterThan(20);
            } else {
                expect(() => asRoom(project), project.id).not.toThrow();
            }
        }
    });

    it("says why a hidden project is hidden, and never says it of a shown one", () => {
        for (const project of PROJECTS) {
            if (project.shown) expect(project.hiddenBecause, project.id).toBeUndefined();
            else expect(project.hiddenBecause?.length ?? 0, project.id).toBeGreaterThan(10);
        }
    });

    it("never shows a project that is still coming", () => {
        expect(PROJECTS.filter((p) => p.state === "coming" && p.shown).map((p) => p.id)).toEqual([]);
    });

    it("dates every shot with the day it was taken", () => {
        for (const project of PROJECTS) {
            for (const shot of project.shots) {
                expect(shot.taken, project.id).toMatch(/^\d{4}-\d{2}-\d{2}$/);
                expect(Number.isNaN(Date.parse(shot.taken)), project.id).toBe(false);
            }
        }
    });

    it("sends links over https or to a path on this site", () => {
        for (const project of PROJECTS) {
            for (const href of hrefsOf(project)) expect(href, project.id).toMatch(/^(https:\/\/|\/)/);
        }
    });

    it("leaves no doubt about the order on a shelf, hidden places included", () => {
        const seen = new Set<string>();
        for (const project of PROJECTS.filter((p) => p.place)) {
            const key = `${project.place!.shelf}:${project.place!.order}`;
            expect(seen.has(key), `${project.id} shares ${key}`).toBe(false);
            seen.add(key);
        }
    });

    it("leaves no doubt about the order on the profile and on /hire either", () => {
        const profile = PROJECTS.filter((p) => p.profile).map((p) => `${p.profile!.section}:${p.profile!.order}`);
        expect(new Set(profile).size).toBe(profile.length);
        const hire = PROJECTS.filter((p) => p.hire).map((p) => `${p.hire!.list}:${p.hire!.order}`);
        expect(new Set(hire).size).toBe(hire.length);
    });

    it("keeps every hue off the site's raspberry, and neighbours on the page apart", () => {
        for (const project of PROJECTS) {
            expect(project.hue, project.id).toBeGreaterThanOrEqual(0);
            expect(project.hue, project.id).toBeLessThan(360);
            expect(hueGap(project.hue, 357), project.id).toBeGreaterThan(12);
        }
        const page = SHELVES.flatMap((shelf) => shownOn(shelf.id));
        for (let i = 1; i < page.length; i += 1) {
            expect(hueGap(page[i].hue, page[i - 1].hue), `${page[i - 1].id} → ${page[i].id}`).toBeGreaterThanOrEqual(40);
        }
    });

    it("paints every tile in a colour its text reads on: prose and small print at least 4.5:1", () => {
        // the inks are board.css's own; its light tone tints them with the tile's hue
        const css = readFileSync(join(process.cwd(), "src/components/board.css"), "utf8");
        const inks = (tone: string) => {
            const block = css.slice(css.indexOf(`.board [data-tone='${tone}']`)).split("\n}")[0];
            return [...block.matchAll(/--(ink|ink-2|muted|rasp-deep): ([^;]+);/g)].map((m) => [m[1], m[2]] as const);
        };
        for (const project of SHOWN.filter((p) => TILE_SIZES.includes(p.place!.size))) {
            const { colour, dark, tone } = project.field!;
            // on the dark page every block takes light ink, and its line and links wear its
            // bright colour, or a tint of its hue where the bright page's block is dark too
            const lent = tone === "light" ? colour : css.match(/--head: (oklch\([^;]+\));/)![1];
            const pages = [
                ["bright", colour, inks(tone)],
                ["dark", dark, inks("dark").map(([name, ink]) => [name, name === "rasp-deep" ? lent : ink] as const)],
            ] as const;
            for (const [page, field, named] of pages) {
                expect(named).toHaveLength(4);
                for (const [name, ink] of named) {
                    const ratio = contrast(ink.replace("var(--tile-hue)", String(project.hue)), field);
                    expect(ratio, `${project.id} ${page} ${name} ${ratio.toFixed(2)}`).toBeGreaterThanOrEqual(4.5);
                }
            }
        }
    });

    it("points a board's lead shot and a before and after at shots that exist", () => {
        for (const project of PROJECTS) {
            const picks = [project.place?.shot, project.progress?.before, project.progress?.after];
            for (const index of picks.filter((i) => i !== undefined)) {
                expect(project.shots[index!], project.id).toBeDefined();
            }
        }
    });

    it("gives every film tile its film and a still", () => {
        for (const project of SHOWN.filter((p) => p.place!.size === "film")) {
            expect(() => asFilm(project), project.id).not.toThrow();
            expect(project.film!.play, project.id).toMatch(/sound/);
        }
    });

    it("says the same price on the price list and on the tile", () => {
        for (const project of FOR_SALE) {
            const amounts = project.price!.match(/[$€][\d.]+|\d+ kč/g) ?? [];
            expect(amounts.length, project.id).toBeGreaterThan(0);
            for (const amount of amounts) expect(project.use, project.id).toContain(amount);
        }
    });

    it("calls nexiflow a partnership, and claims no more than that", () => {
        const words = copyOf({ ...PROJECTS.find((p) => p.id === "nexiflow"), note: undefined }).join(" ");
        expect(words).toContain("i'm a partner in this one");
        expect(words).not.toMatch(/co-?founder|co-?owner|owner|equity|a share|\d ?%/);
    });

    it("marks the projects that get a live window", () => {
        const live = PROJECTS.filter((p) => p.window === "live").map((p) => p.id);
        expect(live.sort()).toEqual(["breakbeat", "diskzokej", "model-map", "posable", "powder-lab"]);
    });

    it("says what is invented wherever the real thing is private", () => {
        for (const project of SHOWN.filter((p) => p.reach === "private" && p.shots.length)) {
            expect(project.invented, project.id).toBeTruthy();
        }
    });

    it("names no place in czechia in canisee's words", () => {
        const words = copyOf(PROJECTS.find((p) => p.id === "canisee")).join(" ").toLowerCase();
        for (const place of ["czech", "česk", "praha", "prague", "petřín", "petrin", "brno", "ostrava", "beskyd"]) {
            expect(words).not.toContain(place);
        }
    });
});

describe("project copy", () => {
    it("is lowercase all the way through, names, alt text and notes included", () => {
        // code keeps its own case: appendChild is a function name, not shouting
        const CODE = /\b[a-z]+(?:[A-Z][a-z]*)+\b/g;
        const shouting = [...PROJECTS, ...SHELVES]
            .flatMap(copyOf)
            .filter((text) => text.replace(CODE, "") !== text.replace(CODE, "").toLowerCase());
        expect(shouting).toEqual([]);
    });
});

describe("/hire", () => {
    it("leads with the tools first and the product last", () => {
        expect(HIRE_PICKS.map((project) => project.id)).toEqual([
            "beadside",
            "oneset",
            "tally",
            "font-tinder",
            "t3-code",
            "diskzokej",
            "model-map",
            "good-cookie",
        ]);
    });

    it("names the smaller things once at the bottom, in the order it always has", () => {
        expect(HIRE_ALSO.map((item) => item.id)).toEqual([
            "barkestra",
            "tapeline",
            "messscribe",
            "apify-actors",
            "breakbeat",
            "nakup",
            "powder-lab",
            "ssscribe",
            "reader",
        ]);
    });

    it("only names things the homepage has a target for", () => {
        for (const item of [...HIRE_PICKS, ...HIRE_ALSO]) {
            expect(PROJECTS.find((p) => p.id === item.id)?.shown, item.id).toBe(true);
        }
    });
});
