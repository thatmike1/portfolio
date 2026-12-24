// @vitest-environment jsdom
import { createElement } from "react";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { Board, shelfRows } from "./board";
import { PROJECTS, SHELVES } from "../lib/showcase";
import { FACTS } from "../lib/facts";
import { ageOn, nextSky, rainingAfter, SkyColumn, skyBandAfter } from "./sky-report";
import type { Sky } from "./sky-report";
import { parse } from "./minis/nakup-parse";
import TallyMini from "./minis/tally-mini";
import BeadsideMini from "./minis/beadside-mini";

afterEach(() => {
    cleanup();
    vi.useRealTimers();
});

const SHOWN = PROJECTS.filter((p) => p.shown);

/** the board's server render, and each project's tile as the list should lay it out */
const html = () => renderToString(createElement(Board));

/** the ids of every row on a shelf, the way shelfRows lays them out */
const rowIds = (shelf: string) =>
    shelfRows(shelf as never).map((row) =>
        row
            .map((block) =>
                block.kind === "rooms"
                    ? `rooms(${[...block.rooms, ...block.archive].map((r) => r.id).join(",")})`
                    : block.project.id,
            )
            .join("+"),
    );

describe("the board", () => {
    it("shows every project at once, nothing behind a tab or a hidden panel", () => {
        const page = html();
        expect(page).not.toContain('role="tab"');
        expect(page).not.toContain(" hidden=");
        for (const project of SHOWN) {
            if (project.place?.size === "archive") expect(page, project.id).toContain(project.room);
            else expect(page, project.id).toContain(`id="${project.id}"`);
        }
    });

    it("folds every project behind a button, with all of it still in the page", () => {
        const { container } = render(createElement(Board));
        const tiles = [...container.querySelectorAll<HTMLElement>("article.tile")];
        expect(tiles.length).toBeGreaterThan(14);
        for (const tile of tiles) {
            const more = tile.querySelector<HTMLButtonElement>(".tile-more");
            expect(more?.getAttribute("aria-expanded"), tile.id).toBe("false");
            expect(tile.querySelector(".tile-detail")?.textContent?.length, tile.id).toBeGreaterThan(40);
            if (more) fireEvent.click(more);
            expect(tile.dataset.open, tile.id).toBe("true");
            if (more) fireEvent.click(more);
            expect(tile.dataset.open, tile.id).toBeUndefined();
        }
    });

    it("offers every picture that hides a toy on a phone as a way into it, and back", () => {
        const { container } = render(createElement(Board));
        const tiles = [...container.querySelectorAll<HTMLElement>("article.tile")].filter((t) => t.querySelector(".tile-try"));
        expect(tiles.map((t) => t.id)).toEqual(["beadside", "oneset", "tally", "model-map", "diskzokej", "nakup", "breakbeat"]);
        for (const tile of tiles) {
            const tryIt = tile.querySelector<HTMLButtonElement>(".tile-try")!;
            fireEvent.click(tryIt);
            expect(tile.dataset.playing, tile.id).toBe("true");
            expect(tryIt.textContent, tile.id).toBe("back to the picture");
            fireEvent.click(tryIt);
            expect(tile.dataset.playing, tile.id).toBeUndefined();
        }
    });

    it("shows nothing of a hidden project", () => {
        const page = html();
        for (const project of PROJECTS.filter((p) => !p.shown)) {
            expect(page, project.id).not.toContain(`id="${project.id}"`);
            if (project.line) expect(page, project.id).not.toContain(project.line.mark);
        }
    });

    it("lays each shelf out exactly as the list says, side by side until a row is full", () => {
        expect(rowIds("barkestra-film")).toEqual(["barkestra"]);
        expect(rowIds("paid")).toEqual(["nexiflow+good-cookie", "tapeline+messscribe+apify-actors"]);
        expect(rowIds("the-desk")).toEqual(["beadside+oneset", "tally+t3-code+buzz"]);
        expect(rowIds("the-choosers")).toEqual(["model-map+font-tinder+diskzokej"]);
        expect(rowIds("different-itches")).toEqual([
            "nakup+canisee",
            "breakbeat+powder-lab",
            "posable+rooms(ssscribe,reader,on-task,cc-bench,aw-watcher-git)",
        ]);
    });

    it("fills every row, so no block stands beside a hole", () => {
        for (const shelf of SHELVES)
            for (const row of shelfRows(shelf.id)) expect(row.reduce((sum, block) => sum + block.span, 0), shelf.id).toBe(6);
    });

    it("shows what a project is before anything is unfolded, in whole sentences", () => {
        const { container } = render(createElement(Board));
        for (const tile of container.querySelectorAll<HTMLElement>("article.tile")) {
            const all = tile.querySelector(".tile-detail")!;
            const rest = all.querySelector(".tile-rest")?.textContent ?? "";
            const first = all.textContent!.slice(0, all.textContent!.length - rest.length);
            expect(first, tile.id).toMatch(/[.!?]$/);
            expect(first.length, tile.id).toBeGreaterThanOrEqual(60);
            expect(first.length, tile.id).toBeLessThan(260);
        }
    });

    it("makes the mark in a block's corner a way in, unless the project stays at home", () => {
        const page = html();
        for (const project of SHOWN.filter((p) => !["room", "archive"].includes(p.place!.size))) {
            const head = page.match(new RegExp(`id="name-${project.id}"[\\s\\S]*?</h[23]>`))?.[0] ?? "";
            const href = project.reach === "source" ? project.source : project.address;
            if (project.reach === "private") expect(head, project.id).not.toContain("<a");
            else expect(head, project.id).toContain(`href="${href}"`);
        }
    });

    it("moves a tile when its order changes, with no jsx touched", () => {
        const font = PROJECTS.find((p) => p.id === "font-tinder")!;
        const before = font.place!;
        try {
            // first on the shelf: it leads the row
            font.place = { ...before, order: 5 };
            expect(rowIds("the-choosers")).toEqual(["font-tinder+model-map+diskzokej"]);
            // given the whole row, it stands alone and the others wrap around it
            font.place = { ...before, span: 6 };
            expect(rowIds("the-choosers")).toEqual(["model-map", "font-tinder", "diskzokej"]);
        } finally {
            font.place = before;
        }
    });

    it("says on every tile whether its colour takes dark ink or light, for the minis to key off", () => {
        const page = html();
        for (const project of SHOWN.filter((p) => !["room", "archive"].includes(p.place!.size))) {
            const tag = page.match(new RegExp(`<article[^>]*id="${project.id}"[^>]*>`))?.[0] ?? "";
            expect(tag, project.id).toContain(`data-tone="${project.field!.tone}"`);
        }
    });

    it("hangs every tile and every shelf's header from a string", () => {
        const page = html();
        const strung = page.match(/class="[^"]*\bstrung\b/g) ?? [];
        // buzz's phone has one of its own
        expect(page.match(/class="string-edge"/g)).toHaveLength(strung.length);
        for (const tag of page.match(/<article class="[^"]+"/g) ?? []) expect(tag).toContain("strung");
    });

    it("keeps the real buzz to myself: no link to it, and nothing on it but made-up questions", () => {
        const tile = html().match(/<article[^>]*id="buzz"[\s\S]*?<\/article>/)?.[0] ?? "";
        expect(tile).toContain("stays at home");
        expect(tile).toContain("made-up question");
        expect(tile).not.toContain("<a ");
        expect(html()).not.toContain("buzz.thatmike1.dev");
    });

    it("says what is a picture and what is live", () => {
        const page = html();
        // every leading screenshot says it is a picture, and the day it was taken
        expect(page).toContain('<span class="shot-stamp">picture · 4 dec 2026</span>');
        expect(page).toContain('<span class="shot-stamp">picture · 2 oct 2026</span>');
        // each of the five live windows is stamped live, each toy a miniature
        expect(page.match(/<span class="mini-stamp">live<\/span>/g)).toHaveLength(5);
        expect(page.match(/<span class="mini-stamp">miniature<\/span>/g)).toHaveLength(5);
    });

    it("shows powder lab's live sand where its picture would be", () => {
        const tile = html().match(/<article[^>]*id="powder-lab"[\s\S]*?<\/article>/)?.[0] ?? "";
        expect(tile).toContain("tile-shot tile-window");
        expect(tile).not.toContain("<img");
    });

    it("lists everything for sale with its price, each a way to a tile on the page", () => {
        const page = html();
        const list = page.match(/<ul class="price-list">[\s\S]*?<\/ul>/)?.[0] ?? "";
        const names = [...list.matchAll(/<a href="#([^"]+)">/g)].map((m) => m[1]);
        expect(names).toEqual(["barkestra", "nexiflow", "good-cookie", "tapeline", "messscribe", "apify-actors"]);
        for (const id of names) expect(page.split(`id="${id}"`), id).toHaveLength(2);
    });

    it("plays no film by itself, fetches none of it, and says beside it what was done by hand", () => {
        const tile = html().match(/<article[^>]*id="barkestra"[\s\S]*?<\/article>/)?.[0] ?? "";
        expect(tile).toContain('preload="none"');
        expect(tile).not.toMatch(/autoplay/i);
        const small = tile.match(/<figcaption class="film-small">([\s\S]*?)<\/figcaption>/)?.[1] ?? "";
        expect(small).toMatch(/by hand.*simpler/);
    });

    it("leads the model map with the shot the list names, since the live window draws the chart", () => {
        const tile = html().match(/<article[^>]*id="model-map"[\s\S]*?<\/article>/)?.[0] ?? "";
        expect(tile).toContain("every-row table");
        expect(tile).not.toContain("score-against-cost chart: intelligence");
    });

    it("puts beadside's before and after side by side, each under its day", () => {
        const tile = html().match(/<article[^>]*id="beadside"[\s\S]*?<\/article>/)?.[0] ?? "";
        expect(tile).toContain("the same board, 2 oct 2026 and 4 dec 2026");
        expect(tile).toMatch(/<b>before<\/b> · 2 oct 2026[\s\S]*<b>now<\/b> · 4 dec 2026/);
    });

    it("carries each project's hue on its tile, for the colour blocking", () => {
        const page = html();
        for (const project of SHOWN.filter((p) => !["room", "archive"].includes(p.place!.size))) {
            expect(page, project.id).toMatch(new RegExp(`id="${project.id}"[^>]*style="--tile-hue:${project.hue};--field:${project.field!.colour};--field-dark:${project.field!.dark}"`));
        }
    });

    it("leaves the toys out of the server render, so they cost nothing until someone gets near", () => {
        const page = html();
        expect(page).toContain("mini-wait");
        expect(page).not.toContain("tally-track");
        expect(page).not.toContain("bs-tracks");
        expect(page).not.toContain("os-machine");
        expect(page).not.toContain("nk-sheet");
    });

    it("states the numbers the facts file holds, not ones typed into the copy", () => {
        const page = html();
        expect(page).toContain(`${FACTS.tally.commits} commits`);
        expect(page).toContain(`${FACTS.radio.stations} stations`);
        expect(page).toContain(`${FACTS.models.points} operating points`);
        expect(page).toContain(`${FACTS.breakbeat.combinations} combinations a feel`);
    });
});

describe("the sky column", () => {
    it("works out sora's age the way a person says it", () => {
        expect(ageOn(new Date(2026, 9, 2))).toEqual({ years: 1, months: 2, days: 17 });
        expect(ageOn(new Date(2026, 6, 15))).toEqual({ years: 1, months: 0, days: 0 });
        expect(ageOn(new Date(2026, 7, 3))).toEqual({ years: 1, months: 0, days: 19 });
    });

    it("shows sora's own portrait, never a sticker, whatever the sky is doing", () => {
        vi.stubGlobal("matchMedia", () => ({ matches: false, addEventListener() {}, removeEventListener() {} }));
        for (const theme of ["light", "dusk", "dark"]) {
            document.documentElement.dataset.theme = theme;
            render(createElement(SkyColumn, {}));
            const pic = screen.getByRole("img", { name: /^sora/ });
            expect(pic.getAttribute("src")).toBe("/sora/sora.webp");
            cleanup();
        }
        vi.unstubAllGlobals();
        delete document.documentElement.dataset.theme;
    });

    it("calls it rain from what the clouds let go, and holds the call through a patchy shower", () => {
        expect(rainingAfter(false, [40, 40, 40])).toBe(false);
        expect(rainingAfter(false, [0, 0, 0, 0, 0, 0])).toBe(false);
        expect(rainingAfter(false, [20, 25, 30, 22, 18, 26])).toBe(true);
        // a lull that would not start the rain does not stop it either
        expect(rainingAfter(true, [8, 6, 9, 7, 5, 8])).toBe(true);
        expect(rainingAfter(false, [8, 6, 9, 7, 5, 8])).toBe(false);
        expect(rainingAfter(true, [3, 2, 1, 0, 2, 1])).toBe(false);
    });

    it("holds still on readings that used to flap it every second", () => {
        // a minute of a real shower at 1440, with its gusts and gaps
        const fell = [16, 22, 16, 18, 24, 22, 21, 16, 32, 25, 9, 6, 4, 11, 30, 40, 31, 29, 32, 25, 16, 30];
        const cover = [0.29, 0.31, 0.3, 0.32, 0.28, 0.32, 0.31, 0.3, 0.29, 0.31, 0.32, 0.3, 0.31, 0.29, 0.32];
        let sky: Sky = { hud: null, drops: [], fell: [], readings: 0, raining: false, band: null };
        const said: string[] = [];
        fell.forEach((f, i) => {
            sky = nextSky(sky, { humidity: 0.5, cover: cover[i % cover.length], drops: 900 + (i % 3) * 40, fell: f });
            said.push(`${sky.raining}/${sky.band}`);
        });
        const changes = said.filter((s, i) => i > 0 && s !== said[i - 1]);
        // it starts raining once, and the cover wobbling round a cut never moves the words
        expect(changes).toEqual(["true/1"]);
    });

    it("moves the sky words only once the cover is clearly in the next band", () => {
        expect(skyBandAfter(null, 0.31)).toBe(2);
        expect(skyBandAfter(1, 0.31)).toBe(1);
        expect(skyBandAfter(1, 0.34)).toBe(2);
        expect(skyBandAfter(2, 0.29)).toBe(2);
        expect(skyBandAfter(2, 0.26)).toBe(1);
    });
});

describe("nákup's quantity parser", () => {
    it("reads a leading or trailing count and a unit, and files the thing by aisle", () => {
        expect(parse("2x bananas")).toEqual({ name: "Bananas", qty: "2×", aisle: "fruit and veg" });
        expect(parse("eggs 6×")).toEqual({ name: "Eggs", qty: "6×", aisle: "dairy and eggs" });
        expect(parse("flour 1kg")).toEqual({ name: "Flour", qty: "1 kg", aisle: "pantry" });
        expect(parse("a new kettle")).toEqual({ name: "A new kettle", qty: undefined, aisle: "other" });
        expect(parse("   ")).toBeNull();
    });
});

describe("tally miniature", () => {
    it("splits the meter by session and puts it back with the keyboard", () => {
        vi.stubGlobal("IntersectionObserver", class { observe() {} disconnect() {} });
        vi.stubGlobal("matchMedia", () => ({ matches: true }));
        try {
            render(createElement(TallyMini));
            const track = screen.getByRole("slider");
            expect(track.getAttribute("aria-valuetext")).toContain("59%");
            fireEvent.keyDown(track, { key: "ArrowRight" });
            expect(track.getAttribute("aria-valuetext")).toBe("cart 50%, settings 27%, map 20%, notes 2%");
            fireEvent.keyDown(track, { key: "Enter" });
            expect(track.getAttribute("aria-valuenow")).toBe("0");
        } finally {
            vi.unstubAllGlobals();
        }
    });
});

describe("beadside miniature", () => {
    it("hands a note to the next agent, then lets the visitor change the sign", () => {
        vi.useFakeTimers();
        render(createElement(BeadsideMini));
        for (const sign of ["teapot", "teacup"]) {
            fireEvent.click(screen.getByRole("button", { name: new RegExp(sign) }));
            expect(screen.getByRole("status").textContent).toContain("note sent");
            act(() => { vi.advanceTimersByTime(600); });
            expect(screen.getByRole("status").textContent).toContain(`read your note first and put a ${sign}`);
            fireEvent.click(screen.getByRole("button", { name: /again/ }));
        }
    });
});
