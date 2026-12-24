import { readFileSync } from "node:fs";
import sharp from "sharp";
import { describe, expect, it } from "vitest";
import { PROJECTS } from "../src/lib/showcase";
import { compare, pixels } from "./picture-compare.mjs";
import { KEPT, MANUAL, RECIPES } from "./picture-recipes.mjs";
import { dateShot } from "./pictures.mjs";

/** a drawn page: a dark bar, some lines of text and, on request, something else in a corner */
const page = (extra = "", down = 0) =>
    pixels(
        Buffer.from(
            `<svg xmlns="http://www.w3.org/2000/svg" width="640" height="360"><rect width="640" height="360" fill="#fff"/>
            <g transform="translate(0 ${down})"><rect width="640" height="40" fill="#222"/>
            ${[90, 130, 170, 210].map((y) => `<rect x="40" y="${y}" width="260" height="10" fill="#333"/>`).join("")}</g>${extra}</svg>`,
        ),
    );
const card = (x, colour = "#d33") => `<rect x="${x}" y="80" width="160" height="200" fill="${colour}"/>`;

describe("telling whether a page still looks like its picture", () => {
    it("says same for the same page, and for one that sits a pixel off", async () => {
        expect(compare(await page(), [await page()]).verdict).toBe("same");
        expect(compare(await page(), [await page("", 1)]).verdict).toBe("same");
    });

    it("says old when a block of it is new", async () => {
        expect(compare(await page(), [await page(card(400))]).verdict).toBe("old");
    });

    it("leaves out what moves between the frames, and what the recipe ignores", async () => {
        const moving = [await page(card(400)), await page(card(400, "#3d3"))];
        expect(compare(await page(), moving).verdict).toBe("same");
        const box = { x: 0.6, y: 0.2, width: 0.3, height: 0.6 };
        expect(compare(await page(), [await page(card(400))], [box]).verdict).toBe("same");
    });

    it("doesn't pretend to know when almost nothing holds still", async () => {
        const all = { x: 0, y: 0, width: 1, height: 0.9 };
        expect(compare(await page(), [await page()], [all]).verdict).toBe("unsure");
    });

    it("reads any image at one size", async () => {
        const big = await sharp({ create: { width: 2560, height: 1440, channels: 3, background: "#abc" } }).png().toBuffer();
        expect(await pixels(big)).toMatchObject({ width: 640, height: 360 });
    });
});

describe("the recipes", () => {
    const idOf = (shot) => shot.image.src.replace(/^.*\/|-\d+\.webp$/g, "");

    it("cover every picture on the site, or say why one is done by hand", () => {
        for (const project of PROJECTS) {
            const known = [...(RECIPES[project.id] ?? []).map((r) => r.image), ...Object.keys(KEPT)];
            for (const shot of project.shots) {
                expect(project.id in MANUAL || known.includes(idOf(shot)), `${project.id}: ${idOf(shot)}`).toBe(true);
            }
        }
    });

    it("name only projects and pictures that exist", () => {
        for (const id of [...Object.keys(RECIPES), ...Object.keys(MANUAL)]) {
            const project = PROJECTS.find((p) => p.id === id);
            expect(project, id).toBeDefined();
            for (const { image } of RECIPES[id] ?? []) expect(project.shots.map(idOf), id).toContain(image);
        }
    });
});

describe("dating a picture", () => {
    const source = `/** one day */
const DAY_1 = "2026-10-01";
/** another */
const DAY_2 = "2026-10-02";
    { image: SHOWCASE_IMAGES.tally, alt: "a, b", taken: DAY_1, },
    { image: SHOWCASE_IMAGES["tally-timeline"], alt: "c", taken: DAY_2, },
    { image: SHOWCASE_IMAGES.fonts, alt: "d", taken: DAY_2, },
`;

    it("changes that picture's date and nobody else's", () => {
        const dated = dateShot(source, "tally-timeline", "2026-12-24");
        expect(dated).toBe(source.replace('"c", taken: DAY_2', '"c", taken: "2026-12-24"'));
    });

    it("drops a named day nothing uses any more, since an unused one fails the type check", () => {
        const dated = dateShot(source, "tally", "2026-12-24");
        expect(dated).not.toContain("DAY_1");
        expect(dated).not.toContain("one day");
        expect(dated).toContain("/** another */\nconst DAY_2");
    });

    it("finds every picture that has a recipe in the real file", () => {
        const real = readFileSync(new URL("../src/lib/showcase.ts", import.meta.url), "utf8");
        for (const { image } of Object.values(RECIPES).flat()) {
            expect(dateShot(real, image, "2099-01-01"), image).toContain('taken: "2099-01-01"');
        }
    });
});
