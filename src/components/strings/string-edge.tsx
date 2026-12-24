import { useEffect, useRef, useState } from "react";
import { reducedMotion } from "../../lib/arrival";
import { REACH, RING, createSway, createWave, heldAt, stringPath } from "../../lib/string-wave";
import type { Held } from "../../lib/string-wave";
import { GLASS, hooks, lights } from "../../lib/lights";
import { lightsAreUp } from "../../lib/season";
import "./string-edge.css";

/** half the drawing's height; the rest line runs through the middle. string-edge.css holds the same number */
export const MID = 44;

/** the christmas lights: how far apart they hang on a phone and on a big screen */
const APART = [56, 104];
/** px a millisecond: how fast a pluck runs along the string, turning every light it passes to its next colour */
const RUNS = 1.1;

/** the points along a string that say whether it has moved enough to draw again */
const PEEK = [0.13, 0.31, 0.5, 0.72, 0.89];

type Live = {
    /** the string's box on screen right now */
    rect: () => DOMRect;
    move: (x: number, y: number, last: number | null) => void;
    let: () => void;
    /** the page scrolled by `dy`, with the pointer or the finger last seen at `x` */
    drag: (dy: number, x: number) => void;
};

/*
 * one listener for every string on the page. a pointer that crosses a string catches
 * it: the string bends with the pointer until it is stretched as far as it goes, and
 * then it slips off and rings. only strings on screen are asked
 */
const live = new Set<Live>();
let lastY: number | null = null;
let lastX = -1;
let lastTop = 0;
let lastScroll = 0;
/** px a millisecond */
const FLUNG = 2.6;
function onMove(event: PointerEvent) {
    lastX = event.clientX;
    if (event.pointerType === "touch") return;
    for (const string of live) string.move(event.clientX, event.clientY, lastY);
    lastY = event.clientY;
}
function onDown(event: PointerEvent) {
    lastX = event.clientX;
    if (event.pointerType !== "touch") return;
    for (const string of live) {
        const box = string.rect();
        const off = event.clientY - (box.top + MID);
        if (Math.abs(off) < 26 && event.clientX > box.left && event.clientX < box.right) string.move(event.clientX, box.top + MID + 24, box.top);
        string.let();
    }
}
function onLeave() {
    lastY = null;
    for (const string of live) string.let();
}
function join(string: Live) {
    if (!live.size) {
        lastTop = window.scrollY;
        window.addEventListener("pointermove", onMove, { passive: true });
        window.addEventListener("pointerdown", onDown, { passive: true });
        document.documentElement.addEventListener("pointerleave", onLeave);
        window.addEventListener("scroll", onScroll, { passive: true });
    }
    live.add(string);
}
/** the page moved: what a still pointer was crossing is no longer known, nothing stays caught, and every string in view lags behind */
function onScroll() {
    lastY = null;
    const dy = window.scrollY - lastTop;
    const now = performance.now();
    const pace = Math.abs(dy) / Math.max(8, now - lastScroll);
    lastTop = window.scrollY;
    lastScroll = now;
    // further than a screen in one go is a jump to somewhere else, not a scroll
    const far = Math.abs(dy) > window.innerHeight;
    for (const string of live) {
        string.let();
        // nobody can see a string bend in a page flung past this fast, and nine of them
        // redrawn every frame cost a big screen one frame in seven. they swing as it slows
        if (!far && pace < FLUNG) string.drag(dy, lastX);
    }
}
function part(string: Live) {
    live.delete(string);
    if (live.size) return;
    window.removeEventListener("pointermove", onMove);
    window.removeEventListener("pointerdown", onDown);
    document.documentElement.removeEventListener("pointerleave", onLeave);
    window.removeEventListener("scroll", onScroll);
}

/**
 * the top edge of a block: a string, with the block's own colour hanging from it. it
 * lies still until something touches it or the page moves, rings for a couple of seconds and lies still
 * again, so it costs nothing while you read. decoration only, and under reduced
 * motion it is a straight line. `pluck` is a number that rings it when it changes
 */
export function StringEdge({ pluck }: { pluck?: number }) {
    const ref = useRef<SVGSVGElement>(null);
    const ring = useRef<((x: number, h: number) => void) | null>(null);
    const hang = useRef<(() => void) | null>(null);
    // known after the page is up: the server can't tell what day it is for a page it cached
    const [lit, setLit] = useState(false);

    useEffect(() => {
        const svg = ref.current;
        if (!svg || typeof IntersectionObserver === "undefined" || typeof ResizeObserver === "undefined") return;
        const [ground, line] = svg.querySelectorAll("path");
        const wave = createWave();
        const sway = createSway();
        let swaying = false;
        let last = 0;
        let width = svg.clientWidth || 1;
        let held: Held | null = null;
        let struck = -Infinity;
        let frame = 0;
        /** where a loose string was last drawn, at a few points along it */
        let drawn: number[] | null = null;
        let bulbs: SVGPathElement[] = [];
        let spots: number[] = [];
        let size = 1;
        let turns = 0;
        let struckAt = 0;
        /** the lights hang where the string is */
        const light = (y: ((x: number) => number) | null) => {
            if (!bulbs.length) return;
            const run = (performance.now() - struck) * RUNS;
            const { back, glass } = lights(spots, MID, y, (i) => i + turns - (Math.abs(spots[i] - struckAt) > run ? 1 : 0), size);
            bulbs[0].setAttribute("d", back);
            glass.forEach((d, i) => bulbs[i + 1].setAttribute("d", d));
        };
        hang.current = () => {
            bulbs = [...svg.querySelectorAll<SVGPathElement>(".string-lights path")];
            const phone = window.innerWidth < 900;
            size = phone ? 0.86 : window.innerWidth < 1700 ? 1 : 1.25;
            spots = hooks(width, APART[phone ? 0 : 1]);
            drawn = null;
            light(null);
        };

        const draw = () => {
            frame = 0;
            const now = performance.now();
            const t = (now - struck) / 1000;
            const ringing = !held && t < RING;
            const pull = held;
            if (swaying) swaying = sway.step(Math.min(0.05, (now - last) / 1000));
            if (!swaying) sway.still();
            last = now;
            const loose = (x: number) => {
                const y = (ringing ? wave.at(x, t, width) : 0) + (swaying ? sway.at(x, width) : 0);
                return Math.max(-REACH, Math.min(REACH, y));
            };
            // nine strings can be in view on a big screen, and under a steady scroll each one
            // just leans: one that has hardly moved since it was drawn is not drawn again
            const seen = !pull && (ringing || swaying) ? PEEK.map((p) => loose(p * width)) : null;
            const moved = !seen || !drawn || seen.some((y, i) => Math.abs(y - (drawn as number[])[i]) > 0.7);
            if (moved) {
                const y = pull ? (x: number) => heldAt(pull, x, width) : seen ? loose : null;
                const d = stringPath(width, MID, y, ringing || pull ? 48 : 20);
                light(y);
                line.setAttribute("d", d);
                ground.setAttribute("d", `${d}V${MID * 2 + 1}H0Z`);
                drawn = seen;
            }
            if ((ringing || swaying) && live.has(me)) frame = requestAnimationFrame(draw);
        };
        const next = () => {
            if (!frame) frame = requestAnimationFrame(draw);
        };
        const release = (x: number, h: number) => {
            if (reducedMotion()) return;
            wave.release(x, h, width);
            struck = performance.now();
            struckAt = x;
            turns++;
            next();
        };
        ring.current = release;

        const me: Live = {
            rect: () => svg.getBoundingClientRect(),
            let: () => {
                if (!held) return;
                const { x, y } = held;
                held = null;
                release(x, y);
            },
            drag: (dy, px) => {
                if (reducedMotion() || !dy) return;
                const box = px < 0 ? 0.4 : (px - svg.getBoundingClientRect().left) / width;
                sway.push(dy, Math.min(0.85, Math.max(0.15, box)));
                if (!swaying) last = performance.now();
                swaying = true;
                next();
            },
            move: (px, py, last) => {
                if (reducedMotion()) return;
                const box = svg.getBoundingClientRect();
                const x = px - box.left;
                const y = py - box.top - MID;
                const inside = x > 0 && x < box.width;
                if (held) {
                    if (!inside || Math.abs(y) > REACH) return me.let();
                    held = { x: Math.min(width - 8, Math.max(8, x)), y };
                    return next();
                }
                if (!inside || last === null) return;
                const before = last - box.top - MID;
                if (Math.sign(before) === Math.sign(y) || Math.abs(before - y) < 0.5) return;
                // a slow hand catches it; a fast one is already past, so it is plucked on the way
                if (Math.abs(y) <= REACH) held = { x: Math.min(width - 8, Math.max(8, x)), y };
                else return release(x, Math.sign(y) * REACH * 0.8);
                next();
            },
        };

        let greeted = false;
        const io = new IntersectionObserver(
            ([entry]) => {
                if (entry.isIntersecting) {
                    join(me);
                    // the first time it comes up the page it is already ringing, once
                    if (!greeted && entry.boundingClientRect.top > window.innerHeight * 0.4) release(width * 0.3, 22);
                    greeted = true;
                } else {
                    held = null;
                    part(me);
                    struck = -Infinity;
                    swaying = false;
                    next();
                }
            },
            { rootMargin: "0px 0px -6% 0px" },
        );
        io.observe(svg);
        const ro = new ResizeObserver(() => {
            width = svg.clientWidth || 1;
            hang.current?.();
            next();
        });
        ro.observe(svg);
        setLit(lightsAreUp(new Date(), window.location.search));
        draw();
        return () => {
            io.disconnect();
            ro.disconnect();
            part(me);
            cancelAnimationFrame(frame);
            ring.current = null;
            hang.current = null;
        };
    }, []);

    useEffect(() => hang.current?.(), [lit]);

    useEffect(() => {
        if (pluck) ring.current?.((ref.current?.clientWidth ?? 600) * 0.31, 34);
    }, [pluck]);

    // without javascript the same drawing stretches to any width: a straight line and a
    // plain fill look the same however they are scaled
    return (
        <svg className="string-edge" ref={ref} aria-hidden="true" focusable="false">
            <path className="string-ground" d={`M0 ${MID}H9999V${MID * 2 + 1}H0Z`} />
            <path className="string-line" d={`M0 ${MID}H9999`} />
            {lit ? (
                <g className="string-lights">
                    <path />
                    {GLASS.map((colour) => (
                        <path key={colour} fill={colour} />
                    ))}
                </g>
            ) : null}
        </svg>
    );
}
