// @vitest-environment jsdom
import { createElement } from "react";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { FilmPlayer } from "./film-player";
import { asFilm, projectById } from "../lib/showcase";

const project = asFilm(projectById("barkestra"));
const play = vi.fn(() => Promise.resolve());
const pause = vi.fn();

beforeEach(() => {
    vi.spyOn(HTMLMediaElement.prototype, "play").mockImplementation(play);
    vi.spyOn(HTMLMediaElement.prototype, "pause").mockImplementation(pause);
    vi.spyOn(HTMLMediaElement.prototype, "load").mockImplementation(() => {});
});

afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
    play.mockClear();
    pause.mockClear();
});

function mount() {
    const { container } = render(
        createElement(FilmPlayer, { film: project.film, still: project.shots[0], sizes: "100vw" }),
    );
    return container.querySelector("video") as HTMLVideoElement;
}

describe("the film", () => {
    it("is silent until it is pressed, and says it has sound before that", () => {
        const video = mount();
        expect(play).not.toHaveBeenCalled();
        expect(video.getAttribute("src")).toBeNull();
        expect(video.muted).toBe(false);
        expect(screen.getByRole("button", { name: /with sound/ })).toBeTruthy();
    });

    it("keeps the still up until it is really playing, then offers pause in the same place", () => {
        const video = mount();
        fireEvent.click(screen.getByRole("button"));
        expect(play).toHaveBeenCalledOnce();
        expect(video.getAttribute("src")).toBe("/video/barkestra-sora.mp4");
        expect(video.dataset.seen).toBe("false");
        fireEvent.playing(video);
        expect(video.dataset.seen).toBe("true");
        fireEvent.click(screen.getByRole("button", { name: /^pause/ }));
        expect(pause).toHaveBeenCalledOnce();
    });

    it("pauses when the tab is hidden and does not start again by itself", () => {
        const video = mount();
        fireEvent.click(screen.getByRole("button"));
        fireEvent.playing(video);
        vi.spyOn(document, "hidden", "get").mockReturnValue(true);
        fireEvent(document, new Event("visibilitychange"));
        expect(pause).toHaveBeenCalledOnce();
        fireEvent.pause(video);
        expect(screen.getByRole("button", { name: /^keep playing/ })).toBeTruthy();
        expect(play).toHaveBeenCalledOnce();
    });

    it("offers another go at the end, and after a load that failed", async () => {
        const video = mount();
        fireEvent.click(screen.getByRole("button"));
        fireEvent.playing(video);
        fireEvent.ended(video);
        expect(screen.getByRole("button", { name: /^play it again/ })).toBeTruthy();
        play.mockImplementationOnce(() => Promise.reject(new DOMException("no", "NotSupportedError")));
        await act(async () => {
            fireEvent.click(screen.getByRole("button"));
        });
        expect(screen.getByRole("button", { name: /try again/ })).toBeTruthy();
    });
});
