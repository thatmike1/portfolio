// @vitest-environment jsdom
import { createElement } from "react";
import { renderToString } from "react-dom/server";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { PROJECTS } from "../../lib/showcase";
import { BuzzPhone } from "../buzz/buzz-phone";
import { BUZZ_QUESTIONS } from "../buzz/questions";
import { DayDial, STOPS } from "./day-dial";
import { heroOf } from "./hero-switch";
import { LettersHero, WORDS } from "./letters-hero";

const motion = (reduced: boolean) =>
    vi.stubGlobal("matchMedia", (query: string) => ({
        matches: reduced && query.includes("reduced-motion"),
        addEventListener: () => {},
        removeEventListener: () => {},
    }));

/** everything observed is on screen */
class Seen {
    constructor(private tell: (entries: Array<{ isIntersecting: boolean; boundingClientRect: { top: number } }>) => void) {}
    observe() {
        this.tell([{ isIntersecting: true, boundingClientRect: { top: 0 } }]);
    }
    unobserve() {}
    disconnect() {}
}

beforeEach(() => {
    motion(false);
    vi.stubGlobal("IntersectionObserver", Seen);
    vi.useFakeTimers();
});
afterEach(() => {
    cleanup();
    vi.useRealTimers();
    vi.unstubAllGlobals();
});

const SHOWN = new Set(PROJECTS.filter((p) => p.shown).map((p) => p.id));

describe("the headline", () => {
    it("spells it, in letters that are each a different project shown on the page", () => {
        expect(WORDS.map((word) => word.map((l) => l.char).join(""))).toEqual(["imake", "stuff."]);
        const ids = WORDS.flat().map((l) => l.id);
        expect(new Set(ids).size).toBe(ids.length);
        for (const id of ids) expect(SHOWN.has(id), id).toBe(true);
    });

    it("says my own words as real text, and every letter is a way down, before any script runs", () => {
        const host = document.createElement("div");
        host.innerHTML = renderToString(createElement(LettersHero));
        expect(host.querySelector("h1")?.textContent).toBe("i make stuff.");
        const lede = host.querySelector(".lh-lede")?.textContent ?? "";
        expect(lede).toContain("i'm mike, a full-stack product engineer in czechia.");
        expect(lede.trim().endsWith("except printers.")).toBe(true);
        expect([...host.querySelectorAll(".lh-doors a")].map((a) => a.getAttribute("href"))).toEqual(["/hire", "mailto:misa.psencik@gmail.com"]);
        const links = [...host.querySelectorAll("a.lh-letter")];
        expect(links.map((a) => a.getAttribute("href"))).toEqual(WORDS.flat().slice(0, -1).map((l) => `#${l.id}`));
        for (const link of links) expect(link.getAttribute("aria-label")?.length).toBeGreaterThan(10);
    });

    it("lets the letters take turns, and holds still for a reader who asked for less motion", async () => {
        const { container, unmount } = render(createElement(LettersHero));
        await act(async () => void (await vi.advanceTimersByTimeAsync(1100)));
        expect(container.querySelectorAll("[data-play]")).toHaveLength(1);
        unmount();
        motion(true);
        const still = render(createElement(LettersHero)).container;
        await act(async () => void (await vi.advanceTimersByTimeAsync(9000)));
        expect(still.querySelectorAll("[data-play]")).toHaveLength(0);
    });

    it("asks what brings you here when the full stop is pressed, and escape goes back to it", async () => {
        const { container } = render(createElement(LettersHero));
        const stop = screen.getByRole("button", { name: /full stop/ });
        fireEvent.click(stop);
        const dialog = screen.getByRole("dialog", { name: "what brings you here?" });
        expect(dialog.querySelector('a[href="/hire"]')?.textContent).toBe("i'm hiring");
        expect(container.querySelector(".lh-page")?.hasAttribute("inert")).toBe(true);
        fireEvent.keyDown(window, { key: "Escape" });
        await act(async () => void (await vi.advanceTimersByTimeAsync(10)));
        expect(screen.queryByRole("dialog")).toBeNull();
        expect(document.activeElement).toBe(stop);
    });
});

describe("buzz's toy", () => {
    it("asks, holds an answer for six seconds, and undo brings the question back", async () => {
        const { container } = render(createElement(BuzzPhone));
        expect(container.textContent).toContain("nothing needs mike.");
        await act(async () => void (await vi.advanceTimersByTimeAsync(1700)));
        const first = BUZZ_QUESTIONS[0];
        expect(container.textContent).toContain(first.ask);
        fireEvent.click(screen.getByRole("button", { name: first.answers[0] }));
        await act(async () => void (await vi.advanceTimersByTimeAsync(400)));
        expect(container.textContent).toContain("goes out in 6");
        fireEvent.click(screen.getByRole("button", { name: "undo" }));
        expect(container.textContent).toContain(first.ask);
        fireEvent.click(screen.getByRole("button", { name: first.answers[1] }));
        for (let i = 0; i < 7; i++) await act(async () => void (await vi.advanceTimersByTimeAsync(1000)));
        expect(container.textContent).toContain(first.said[1]);
    });

    it("has something to say to every answer, and fits its buttons", () => {
        for (const q of BUZZ_QUESTIONS) {
            expect(q.said, q.ask).toHaveLength(q.answers.length);
            for (const text of [q.ask, q.why, ...q.answers, ...q.said]) expect(text).toBe(text.toLowerCase());
            for (const answer of q.answers) expect(answer.length).toBeLessThanOrEqual(24);
        }
    });
});

describe("the other first screens", () => {
    it("knows its two, and nothing else", () => {
        expect(["ask", "day", "letters", 3, undefined].map(heroOf)).toEqual(["ask", "day", undefined, undefined, undefined]);
    });

    it("turns the dial to a thing i really made, until it is a printer", () => {
        render(createElement(DayDial));
        const dial = screen.getByRole("slider");
        STOPS.forEach((stop, i) => {
            fireEvent.change(dial, { target: { value: String(i) } });
            expect(screen.getByRole("heading").textContent?.replace(/\s+/g, " ")).toBe(`give me ${stop.time} and i'll make ${stop.thing}.`);
            if (stop.id) expect(SHOWN.has(stop.id)).toBe(true);
        });
        expect(STOPS.at(-1)?.thing).toBe("a printer work");
    });
});
