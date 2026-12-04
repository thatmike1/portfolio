// @vitest-environment jsdom
import { createElement } from "react";
import { renderToString } from "react-dom/server";
import { act, cleanup, fireEvent, render } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { GROUNDS } from "../../lib/grounds";
import { inPlay } from "../../lib/red-pen/deck";
import { LINES } from "../../lib/red-pen/lines";
import { GroundSwitcher, RedPen } from "./red-pen";
import { startScene } from "./scene";

/** jsdom has no matchMedia; the first screen only asks it about reduced motion */
function motion(reduced: boolean) {
    vi.stubGlobal("matchMedia", (query: string) => ({
        matches: reduced && query.includes("prefers-reduced-motion"),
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

describe("the first screen as rendered", () => {
    it("carries my own words as real text before any script runs", () => {
        const container = document.createElement("div");
        container.innerHTML = renderToString(createElement(RedPen));
        const h1 = container.querySelector("h1");
        expect(h1?.getAttribute("aria-label")).toBe("i make stuff.");
        expect(h1?.textContent).toBe("i make stuff.");
        const lede = container.querySelector(".rp-lede")?.textContent ?? "";
        expect(lede).toContain("i'm mike, a full-stack product engineer in czechia.");
        expect(lede).toContain("node underneath, and i'd rather own the whole slice");
        expect(lede.trim().endsWith("probably.")).toBe(true);
        const doors = [...container.querySelectorAll(".rp-doors a")].map((a) => a.getAttribute("href"));
        expect(doors).toEqual(["#things-i-made", "/hire", "#say-hi"]);
    });
});

describe("with reduced motion", () => {
    it("is a still proof: three struck drafts, nothing running, and no carets", () => {
        motion(true);
        const { container } = render(createElement(RedPen));
        expect(container.querySelectorAll(".rp-draft.is-struck")).toHaveLength(3);
        expect(container.querySelectorAll(".rp-caret")).toHaveLength(0);
        expect(part(container, "ruled").children).toHaveLength(3);
        expect(part(container, "hint").textContent).toContain("holding still: you asked for less motion");
        // the proof goes up after the first paint, so none of it may sit in the sentence
        expect(part(container, "lede").querySelectorAll(".rp-draft")).toHaveLength(0);
    });

    it("still lets the visitor answer: the dog arrives, and the ground changes", async () => {
        motion(true);
        const { container } = render(createElement(RedPen));
        const boxes = [...container.querySelectorAll<HTMLElement>(".rp-q")];
        expect(boxes).toHaveLength(2);
        const sora = part(container, "sora");
        expect(sora.dataset.shown).toBeUndefined();
        await act(async () => {
            fireEvent.click(boxes[0].querySelectorAll("button")[0]);
        });
        expect(sora.dataset.shown).toBe("true");

        const grounds = [...boxes[1].querySelectorAll("button")];
        expect(grounds.map((b) => b.textContent)).toEqual(GROUNDS.map((g) => g.label));
        await act(async () => {
            fireEvent.click(grounds[1]);
        });
        expect(document.documentElement.dataset.ground).toBe(GROUNDS[1].id);
        expect(document.documentElement.dataset.theme).toBe(GROUNDS[1].scheme);
        expect(container.querySelectorAll(".rp-you")).toHaveLength(2);
    });
});

describe("the act", () => {
    it("types drafts, has mike rule on them, and never touches my words", async () => {
        motion(false);
        vi.useFakeTimers();
        const { container } = render(createElement(RedPen));
        await act(async () => {
            await vi.advanceTimersByTimeAsync(45_000);
        });
        expect(container.querySelectorAll(".rp-caret").length).toBeGreaterThanOrEqual(4);
        expect(Number(part(container, "ruled-count").textContent)).toBeGreaterThan(4);
        // every ruling on the list is one of the shipped lines'
        const rulings = new Set(inPlay(LINES).flatMap((l) => (l.kind === "draft" ? [l.ruling] : l.answers === "grounds" ? GROUNDS.map((g) => `${g.label}.`) : l.answers.map((a) => `${a}.`))));
        for (const em of part(container, "ruled").querySelectorAll("em")) expect(rulings.has(em.textContent ?? "")).toBe(true);
        expect(container.querySelector(".rp-lede")?.textContent).toContain("give me enough time and i'll make it work.");
    });

    it("hands the visitor the pen: a click strikes a draft and the list says who did it", async () => {
        motion(false);
        vi.useFakeTimers();
        const { container } = render(createElement(RedPen));
        let draft: HTMLElement | null = null;
        for (let i = 0; i < 200 && !draft; i++) {
            await act(async () => {
                await vi.advanceTimersByTimeAsync(100);
            });
            draft = container.querySelector<HTMLElement>(".rp-draft:not(.is-struck)");
        }
        expect(draft).not.toBeNull();
        await act(async () => {
            fireEvent.click(draft as HTMLElement);
            await vi.advanceTimersByTimeAsync(1_500);
        });
        expect(container.querySelector(".rp-you")?.textContent).toBe("you");
        expect((draft as HTMLElement).isConnected).toBe(false);
    });

    it("puts the screen back exactly as it found it when it stops", async () => {
        motion(false);
        vi.useFakeTimers();
        const host = document.createElement("div");
        host.innerHTML = renderToString(createElement(RedPen));
        document.body.appendChild(host);
        const root = host.querySelector(".rp") as HTMLElement;
        const before = root.outerHTML;
        const stop = startScene(root, LINES, false);
        await vi.advanceTimersByTimeAsync(30_000);
        expect(root.querySelectorAll(".rp-caret").length).toBeGreaterThan(0);
        expect(root.outerHTML === before).toBe(false);
        stop();
        // a boolean, so a failure does not print the whole screen twice
        expect(root.outerHTML === before).toBe(true);
        // and nothing it scheduled is left to fire
        expect(vi.getTimerCount()).toBe(0);
        await vi.advanceTimersByTimeAsync(5_000);
        expect(root.outerHTML === before).toBe(true);
        host.remove();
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
        expect(document.documentElement.dataset.ground).toBe("night");
        expect(document.documentElement.dataset.theme).toBe("dark");
        expect(localStorage.getItem("ground")).toBe("night");
        expect(buttons[2].getAttribute("aria-pressed")).toBe("true");
        expect(buttons[0].getAttribute("aria-pressed")).toBe("false");
    });
});
