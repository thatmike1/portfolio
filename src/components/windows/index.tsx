import { lazy } from "react";
import type { ComponentType, LazyExoticComponent, ReactNode } from "react";

/**
 * the live windows on the board's tiles, keyed by project id, shaped like the
 * board's TOYS so a tile mounts one through LazyMini: each is its own chunk, fetched
 * only when the reader gets near it, behind a slot of minHeight. they size
 * themselves with container queries on the slot (about 320px to 900px wide) and
 * take every chrome colour from the tile's tokens.
 *
 * - diskzokej: the radio's real dial right now, through /api/dial. no sound
 * - breakbeat: the loom's fast jungle, playable; sound only on a press
 * - posable: the stretching figure, with two partners and a pose to change
 * - powder-lab: the falling-sand world, boxed, spelling "sand"
 * - model-map: the frontier miniature, live through /api/model-map
 */
export type LiveWindow = {
    toy: LazyExoticComponent<ComponentType>;
    /** what the window is, for the slot's label and for anyone without javascript */
    label: string;
    /** reserved height while it loads */
    minHeight: string;
    /** the line before it: what you can do with it, and what it is not */
    caption: ReactNode;
};

export const WINDOWS: Record<"diskzokej" | "breakbeat" | "posable" | "powder-lab" | "model-map", LiveWindow> = {
    diskzokej: {
        toy: lazy(() => import("./dial-window")),
        label: "a live window into diskzokej's dial: its lanes and stations right now, with a needle to move",
        minHeight: "17rem",
        caption: (
            <>
                <b>try it:</b> drag the needle or use the arrow keys. it's my radio's real dial as it
                stands right now, what's on and who's listening; it makes no sound.
            </>
        ),
    },
    breakbeat: {
        toy: lazy(() => import("./beat-window")),
        label: "the breakbeat loom's fast jungle loop, with a play and a stop button",
        minHeight: "15rem",
        caption: (
            <>
                <b>try it:</b> press play for the loom's fast jungle, rendered by its own code. nothing
                plays until you press, and stop is right there the whole time.
            </>
        ),
    },
    posable: {
        toy: lazy(() => import("./posable-window")),
        label: "three figures dancing a move you give them",
        minHeight: "calc(clamp(235px, 58cqi, var(--dance-max)) + 56px)",
        caption: (
            <>
                <b>drag or tap</b> a hand, then press dance. drag the stage to turn them.
            </>
        ),
    },
    "powder-lab": {
        toy: lazy(() => import("./sand-window")),
        label: "a falling-sand toy: the word sand on an island in a lake, under a pixel sky that rains",
        minHeight: "18.75rem",
        caption: (
            <>
                <b>try it:</b> touch the sand, then dig, pour, rain, snow or strike it. the
                falling-sand world that used to open this page, now a smaller cousin of powder lab.
            </>
        ),
    },
    "model-map": {
        toy: lazy(() => import("../minis/model-map-mini")),
        label: "a working miniature of the model map's frontier chart, with today's points",
        minHeight: "31rem",
        caption: (
            <>
                <b>try it:</b> point at a dot and the same model's other efforts light up. the map's
                own public data, live when it answers.
            </>
        ),
    },
};
