// @vitest-environment jsdom
import { createElement } from "react";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { Board } from "../board";
import { Outline } from "./outline";

afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
});

class Watcher {
    observe() {}
    disconnect() {}
}

const stops = (page: string) => [...page.matchAll(/data-stop="([^"]+)"/g)].map((m) => m[1]);

describe("the outline", () => {
    it("has every block of the page in the order the page has them, between the top and the sign-off", () => {
        const blocks = [...renderToString(createElement(Board)).matchAll(/<article[^>]* id="([^"]+)"/g)].map((m) => m[1]);
        const list = stops(renderToString(createElement(Outline)));
        expect(blocks.length).toBeGreaterThan(15);
        expect(list.slice(1, -1)).toEqual(blocks);
        expect([list[0], list.at(-1)]).toEqual(["top", "say-hi"]);
    });

    it("has as many beads as links", () => {
        const page = renderToString(createElement(Outline));
        expect(page.match(/data-bead=/g)).toHaveLength(stops(page).length);
    });

    it("is out of reach until the pen is pressed, and escape puts it away", () => {
        vi.stubGlobal("matchMedia", () => ({ matches: true, addEventListener() {}, removeEventListener() {} }));
        vi.stubGlobal("ResizeObserver", Watcher);
        vi.stubGlobal("IntersectionObserver", Watcher);
        const { container } = render(createElement(Outline));
        const list = container.querySelector(".ol-pile")!;
        const pen = screen.getByRole("button", { name: "everything on this page", hidden: true });
        expect(list.hasAttribute("inert")).toBe(true);
        fireEvent.click(pen);
        expect(list.hasAttribute("inert")).toBe(false);
        expect(pen.getAttribute("aria-expanded")).toBe("true");
        fireEvent.keyDown(window, { key: "Escape" });
        expect(list.hasAttribute("inert")).toBe(true);
    });
});
