// @vitest-environment jsdom
import { createElement } from "react";
import { renderToString } from "react-dom/server";
import { act, cleanup, fireEvent, render } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { applyGround, GROUNDS } from "../../lib/grounds";
import { AGENTS, LINES, PEN, PHRASES, STET } from "../../lib/red-pen/lines";
import type { DraftLine, Line, QuestionLine } from "../../lib/red-pen/lines";
import { GroundSwitcher } from "../page-bar";
import { RedPen } from "./red-pen";
import { startScene } from "./scene";

/** jsdom has no matchMedia; the first screen asks it about reduced motion and about a phone */
function motion(reduced: boolean, phone = false) {
    vi.stubGlobal("matchMedia", (query: string) => ({
        matches: query.includes("prefers-reduced-motion") ? reduced : phone,
        media: query,
        addEventListener: () => {},
        removeEventListener: () => {},
    }));
}

const part = (root: ParentNode, name: string) => {
    const node = root.querySelector<HTMLElement>(`[data-rp="${name}"]`);
    if (!node) throw new Error(`no ${name}`);
    return node;
};

beforeEach(() => {
    const kept = new Map<string, string>();
    vi.stubGlobal("localStorage", {
        getItem: (key: string) => kept.get(key) ?? null,
        setItem: (key: string, value: string) => void kept.set(key, String(value)),
    });
    delete document.documentElement.dataset.ground;
    delete document.documentElement.dataset.theme;
});

afterEach(() => {
    cleanup();
    vi.useRealTimers();
    vi.unstubAllGlobals();
});

/** run the act on a rendered screen, the way the page does after hydration */
function stage(lines = LINES as ReadonlyArray<Line>, reduced = false, waved = true, phone = false) {
    motion(reduced, phone);
    vi.useFakeTimers();
    const host = document.createElement("div");
    host.innerHTML = renderToString(createElement(RedPen));
    document.body.appendChild(host);
    const root = host.querySelector(".rp") as HTMLElement;
    const before = root.outerHTML;
    const stop = startScene(root, lines, reduced);
    // most of these are about what the agents do once the visitor has waved the first question away
    if (waved) part(root, "visitor-no").click();
    const wait = (ms: number) => vi.advanceTimersByTimeAsync(ms);
    /** wait until something is there, and return it */
    const until = async <T>(find: () => T | null | undefined | false, tries = 600): Promise<T> => {
        for (let i = 0; i < tries; i++) {
            const found = find();
            if (found) return found;
            await wait(100);
        }
        throw new Error("it never came");
    };
    return { root, before, stop, wait, until, end: () => { stop(); host.remove(); } };
}
const drafts = (pick: (line: DraftLine) => boolean) =>
    LINES.filter((l): l is DraftLine => l.kind === "draft" && pick(l)).slice(0, 1).map((l) => ({ ...l, on: true }));
const questions = (pick: (line: QuestionLine) => boolean) =>
    LINES.filter((l): l is QuestionLine => l.kind === "question" && pick(l)).slice(0, 1).map((l) => ({ ...l, on: true }));
const groundQuestion = questions((l) => l.answers === "grounds");
const wrongQuestion = questions((l) => l.answers !== "grounds" && l.answers.some((a) => a.draft));
const flag = (root: HTMLElement) => part(root, "mike-flag").textContent;

describe("the question for whoever is reading", () => {
    it("is there before any script runs, and its first answer is a plain link to /hire", () => {
        const host = document.createElement("div");
        host.innerHTML = renderToString(createElement(RedPen));
        expect(host.querySelector(".rp")?.classList.contains("is-visiting")).toBe(true);
        const panel = part(host, "visitor");
        expect(panel.querySelector("h2")?.textContent).toBe("what brings you here?");
        expect(panel.querySelector('a[href="/hire"]')?.textContent).toBe("i'm hiring");
        expect(panel.querySelectorAll(".rp-pick")).toHaveLength(3);
    });

    it("keeps the agents' questions back until it is waved away, then hands the keyboard to the margin", async () => {
        const { root, wait, until, end } = stage(wrongQuestion, false, false);
        await wait(40_000);
        expect(root.classList.contains("is-visiting")).toBe(true);
        expect(root.classList.contains("is-asking")).toBe(false);
        expect(part(root, "calm").inert).toBe(true);
        part(root, "visitor-no").click();
        expect(root.classList.contains("is-visiting")).toBe(false);
        expect(part(root, "visitor").inert).toBe(true);
        expect(document.activeElement).toBe(part(root, "calm-take"));
        await until(() => root.classList.contains("is-asking"));
        end();
    });

    it("stays put on a phone, where nothing slides over an answer somebody is about to tap", async () => {
        const { root, wait, end } = stage(wrongQuestion, false, false, true);
        part(root, "visitor-no").click();
        await wait(40_000);
        expect(root.classList.contains("is-visiting")).toBe(true);
        expect(root.classList.contains("is-asking")).toBe(false);
        end();
    });
});

describe("the first screen as rendered", () => {
    it("carries my own words as real text before any script runs", () => {
        const container = document.createElement("div");
        container.innerHTML = renderToString(createElement(RedPen));
        const h1 = container.querySelector("h1");
        expect(h1?.getAttribute("aria-label")).toBe("i make stuff.");
        expect(h1?.textContent).toBe("i make stuff.");
        expect(container.querySelector(".rp-lede")?.textContent).toBe(
            "i'm mike, a full-stack product engineer in czechia. i make apps, small tools and the odd singing dog, and i'd rather own the whole slice than half of it. give me enough time and i'll make anything work. except printers.",
        );
        const doors = [...container.querySelectorAll(".rp-doors a")].map((a) => a.getAttribute("href"));
        expect(doors).toEqual(["/hire", "mailto:misa.psencik@gmail.com"]);
        expect(container.querySelector(".rp-doors .rp-cta")?.getAttribute("href")).toBe("/hire");
    });

    it("has every phrase an agent can write at", () => {
        const container = document.createElement("div");
        container.innerHTML = renderToString(createElement(RedPen));
        for (const phrase of PHRASES) expect(container.querySelector(`[data-at="${phrase}"]`)?.textContent, phrase).toBe(phrase);
    });
});

describe("the act", () => {
    it("writes drafts, has mike rule on them, and never touches my words", async () => {
        const { root, wait, end } = stage();
        const words = part(root, "lede").textContent;
        await wait(45_000);
        const struck = [...root.querySelectorAll(".rp-mark.is-struck")];
        expect(struck.length).toBeGreaterThan(0);
        const rulings = new Set(LINES.flatMap((l) => (l.kind === "draft" ? [l.ruling] : [])));
        expect(struck.some((m) => rulings.has(m.querySelector(".rp-ruling")?.textContent ?? ""))).toBe(true);
        expect(part(root, "ruled").children.length).toBeGreaterThan(2);
        expect(part(root, "lede").textContent).toBe(words);
        end();
    });

    it("puts the screen back exactly as it found it when it stops", async () => {
        const { root, before, wait, stop, end } = stage();
        await wait(30_000);
        expect(root.outerHTML === before).toBe(false);
        stop();
        // booleans, so a failure does not print the whole screen twice
        expect(root.outerHTML === before).toBe(true);
        // and nothing it scheduled is left to fire
        expect(vi.getTimerCount()).toBe(0);
        await wait(5_000);
        expect(root.outerHTML === before).toBe(true);
        end();
    });
});

describe("taking the pen", () => {
    const one = drafts((l) => l.at === "above");

    it("a click on a draft strikes it and takes the pen, and i take it back when it lies still", async () => {
        const { root, wait, until, end } = stage(one);
        const draft = await until(() => root.querySelector<HTMLElement>(".rp-mark:not(.is-probe) .rp-draft"));
        fireEvent.pointerDown(draft, { pointerId: 1, button: 0 });
        fireEvent.pointerUp(draft, { pointerId: 1, button: 0 });
        expect(root.classList.contains("has-pen")).toBe(true);
        expect(part(root, "take").textContent).toBe(PEN.giveBack);
        await wait(2_000);
        expect(part(root, "ruled").textContent).toContain(`${one[0].ruling} (you)`);
        await until(() => !root.classList.contains("has-pen"));
        await until(() => flag(root) === PEN.back[0].replace("{n}", "1"));
        end();
    });

    it("leaves the drafts to the visitor while they hold it", async () => {
        const { root, wait, until, end } = stage(one);
        part(root, "take").click();
        const draft = await until(() => root.querySelector<HTMLElement>(".rp-mark:not(.is-probe)"));
        // a moving pointer keeps the pen, so mike has no business here
        for (let i = 0; i < 12; i++) {
            fireEvent.pointerMove(part(root, "sheet"), { pointerId: 1 });
            await wait(1_000);
        }
        expect(root.classList.contains("has-pen")).toBe(true);
        expect(draft.classList.contains("is-struck")).toBe(false);
        fireEvent.keyDown(document, { key: "Escape" });
        expect(root.classList.contains("has-pen")).toBe(false);
        await until(() => draft.classList.contains("is-struck"));
        end();
    });

    it("gives a keyboard the same pen, and puts my own words back when they get crossed out", async () => {
        const { root, until, end } = stage([]);
        part(root, "take").click();
        await until(() => PEN.have.some((words) => words === flag(root)));
        part(root, "strike").click();
        const node = await until(() => root.querySelector<HTMLElement>("[data-at].is-stet"));
        const phrase = node.dataset.at as (typeof PHRASES)[number];
        await until(() => flag(root) === STET[phrase][0]);
        expect(node.textContent).toBe(phrase);
        await until(() => !root.querySelector(".is-stet") && !root.querySelector(".rp-ink"));
        end();
    });
});

describe("an agent needs mike", () => {
    const pick = (root: HTMLElement, words: string) => {
        const found = [...root.querySelectorAll<HTMLButtonElement>(".rp-pick")].find((b) => b.textContent === words);
        if (!found) throw new Error(`no answer ${words}`);
        return found;
    };

    it("asks over the whole margin, and waits a while for the visitor before i answer", async () => {
        const { root, wait, until, end } = stage(wrongQuestion);
        const [line] = wrongQuestion;
        const ask = part(root, "ask");
        expect(ask.hidden).toBe(true);
        await until(() => root.classList.contains("is-asking"));
        expect(ask.textContent).toContain(line.ask);
        expect(part(root, "calm").inert).toBe(true);
        await wait(10_000);
        expect(root.classList.contains("is-asking")).toBe(true);
        await until(() => ask.hidden);
        const mine = line.answers === "grounds" ? "" : line.answers[line.mine as number].say;
        expect(part(root, "ruled").textContent).toContain(`${line.short} ${mine}.`);
        expect(part(root, "ruled").textContent).not.toContain("(you)");
        end();
    });

    it("does the wrong thing when a visitor says so, and i strike it out", async () => {
        const { root, until, end } = stage(wrongQuestion);
        const [line] = wrongQuestion;
        const wrong = line.answers === "grounds" ? undefined : line.answers.find((a) => a.draft);
        await until(() => root.classList.contains("is-asking"));
        pick(root, wrong?.say ?? "").click();
        await until(() => part(root, "ruled").textContent?.includes(wrong?.ruling ?? "?"));
        const mark = root.querySelector(".rp-mark-below");
        expect(mark?.querySelector(".rp-draft")?.textContent).toContain(wrong?.draft);
        expect(mark?.querySelector(".rp-ruling")?.textContent).toBe(wrong?.ruling);
        end();
    });

    it("mike's answer about the ground never undoes a pick the visitor just made", async () => {
        const { root, until, end } = stage(groundQuestion);
        await until(() => root.classList.contains("is-asking"));
        applyGround("obsidian");
        const stored = vi.spyOn(localStorage, "setItem");
        await until(() => part(root, "ask").hidden);
        expect(part(root, "ruled").textContent).toContain("obsidian.");
        expect(document.documentElement.dataset.ground).toBe("obsidian");
        expect(stored).not.toHaveBeenCalled();
        end();
    });

    it("leaves a question alone while a keyboard is on it, and gives the keyboard somewhere to land", async () => {
        const { root, wait, until, end } = stage(groundQuestion);
        await until(() => root.classList.contains("is-asking"));
        const chip = pick(root, GROUNDS[1].label);
        chip.focus();
        await wait(40_000);
        expect(root.classList.contains("is-asking")).toBe(true);
        expect(document.activeElement).toBe(chip);
        chip.click();
        expect(chip.disabled).toBe(false);
        expect(document.documentElement.dataset.ground).toBe(GROUNDS[1].id);
        await wait(2_000);
        expect(part(root, "ask").hidden).toBe(true);
        expect(document.activeElement).toBe(part(root, "calm-take"));
        end();
    });
});

describe("with reduced motion", () => {
    it("is a still proof: struck drafts with their rulings, no carets, and nothing running", async () => {
        const { root, wait, end } = stage(LINES, true);
        await wait(3_000);
        const marks = [...root.querySelectorAll(".rp-mark:not(.is-probe)")];
        expect(marks.length).toBeGreaterThanOrEqual(3);
        for (const mark of marks) {
            expect(mark.classList.contains("is-struck")).toBe(true);
            expect(mark.querySelector(".rp-ruling")?.textContent).toBeTruthy();
        }
        expect(root.querySelectorAll(".rp-caret")).toHaveLength(0);
        expect(part(root, "hint").textContent).toContain("holding still: you asked for less motion");
        const now = root.outerHTML;
        await wait(20_000);
        expect(root.outerHTML === now).toBe(true);
        end();
    });

    it("still lets the visitor answer, one question after the other", async () => {
        const { root, wait, end } = stage(LINES, true);
        await wait(500);
        const sora = part(root, "sora");
        expect(sora.dataset.shown).toBeUndefined();
        part(root, "ask").querySelector<HTMLButtonElement>(".rp-pick")?.click();
        await wait(1_500);
        expect(sora.dataset.shown).toBe("true");
        expect(root.classList.contains("is-asking")).toBe(true);
        end();
    });

    it("holds what i say long enough to read", async () => {
        const { root, wait, end } = stage([], true);
        await wait(100);
        part(root, "take").click();
        await wait(1_000);
        expect(PEN.have.some((words) => words === flag(root))).toBe(true);
        await wait(1_500);
        expect(flag(root)).toBe("mike");
        end();
    });

    it("swaps the act for the still proof when it is switched on mid-visit", async () => {
        let reduced = false;
        let heard: (() => void) | undefined;
        vi.stubGlobal("matchMedia", (query: string) => ({
            get matches() {
                return reduced;
            },
            media: query,
            addEventListener: (_: string, fn: () => void) => void (heard = fn),
            removeEventListener: () => {},
        }));
        vi.useFakeTimers();
        const { container } = render(createElement(RedPen));
        await act(async () => {
            await vi.advanceTimersByTimeAsync(8_000);
        });
        expect(container.querySelectorAll(".rp-caret").length).toBe(AGENTS.length);
        reduced = true;
        await act(async () => {
            heard?.();
            await vi.advanceTimersByTimeAsync(1_000);
        });
        expect(container.querySelectorAll(".rp-caret")).toHaveLength(0);
        expect(container.querySelectorAll(".rp-mark.is-struck").length).toBeGreaterThanOrEqual(3);
    });
});

describe("the ground switcher", () => {
    it("offers every ground and presses the one that is on", async () => {
        motion(false);
        const { container } = render(createElement(GroundSwitcher));
        const buttons = [...container.querySelectorAll("button")];
        expect(buttons.map((b) => b.textContent)).toEqual(GROUNDS.map((g) => g.label));
        expect(buttons.filter((b) => b.getAttribute("aria-pressed") === "true").map((b) => b.textContent)).toEqual(["paper"]);
        await act(async () => {
            fireEvent.click(buttons[2]);
        });
        expect(document.documentElement.dataset.ground).toBe("obsidian");
        expect(document.documentElement.dataset.theme).toBe("dark");
        expect(localStorage.getItem("ground")).toBe("obsidian");
        expect(buttons[2].getAttribute("aria-pressed")).toBe("true");
        expect(buttons[0].getAttribute("aria-pressed")).toBe("false");
    });
});
