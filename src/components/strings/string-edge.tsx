import { useEffect, useRef } from "react";
import { reducedMotion } from "../../lib/arrival";
import { REACH, RING, createWave, heldAt, stringPath } from "../../lib/string-wave";
import type { Held } from "../../lib/string-wave";
import "./string-edge.css";

/** half the drawing's height; the rest line runs through the middle. string-edge.css holds the same number */
export const MID = 44;

type Live = {
    /** the string's box on screen right now */
    rect: () => DOMRect;
    move: (x: number, y: number, last: number | null) => void;
    let: () => void;
};

/*
 * one listener for every string on the page. a pointer that crosses a string catches
 * it: the string bends with the pointer until it is stretched as far as it goes, and
 * then it slips off and rings. only strings on screen are asked
 */
const live = new Set<Live>();
let lastY: number | null = null;
function onMove(event: PointerEvent) {
    if (event.pointerType === "touch") return;
    for (const string of live) string.move(event.clientX, event.clientY, lastY);
    lastY = event.clientY;
}
function onDown(event: PointerEvent) {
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
        window.addEventListener("pointermove", onMove, { passive: true });
        window.addEventListener("pointerdown", onDown, { passive: true });
        document.documentElement.addEventListener("pointerleave", onLeave);
        window.addEventListener("scroll", onScroll, { passive: true });
    }
    live.add(string);
}
/** the page moved under a still pointer: what it was crossing is no longer known, and nothing stays caught */
function onScroll() {
    lastY = null;
    for (const string of live) string.let();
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
 * lies still until something touches it, rings for a couple of seconds and lies still
 * again, so it costs nothing while you read. decoration only, and under reduced
 * motion it is a straight line. `pluck` is a number that rings it when it changes
 */
export function StringEdge({ pluck }: { pluck?: number }) {
    const ref = useRef<SVGSVGElement>(null);
    const ring = useRef<((x: number, h: number) => void) | null>(null);

    useEffect(() => {
        const svg = ref.current;
        if (!svg || typeof IntersectionObserver === "undefined" || typeof ResizeObserver === "undefined") return;
        const [ground, line] = svg.querySelectorAll("path");
        const wave = createWave();
        let width = svg.clientWidth || 1;
        let held: Held | null = null;
        let struck = -Infinity;
        let frame = 0;

        const draw = () => {
            frame = 0;
            const t = (performance.now() - struck) / 1000;
            const ringing = !held && t < RING;
            const pull = held;
            const d = stringPath(
                width,
                MID,
                pull ? (x) => heldAt(pull, x, width) : ringing ? (x) => wave.at(x, t, width) : null,
            );
            line.setAttribute("d", d);
            ground.setAttribute("d", `${d}V${MID * 2 + 1}H0Z`);
            if (ringing && live.has(me)) frame = requestAnimationFrame(draw);
        };
        const next = () => {
            if (!frame) frame = requestAnimationFrame(draw);
        };
        const release = (x: number, h: number) => {
            if (reducedMotion()) return;
            wave.release(x, h, width);
            struck = performance.now();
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
                    next();
                }
            },
            { rootMargin: "0px 0px -6% 0px" },
        );
        io.observe(svg);
        const ro = new ResizeObserver(() => {
            width = svg.clientWidth || 1;
            next();
        });
        ro.observe(svg);
        draw();
        return () => {
            io.disconnect();
            ro.disconnect();
            part(me);
            cancelAnimationFrame(frame);
            ring.current = null;
        };
    }, []);

    useEffect(() => {
        if (pluck) ring.current?.((ref.current?.clientWidth ?? 600) * 0.31, 34);
    }, [pluck]);

    // without javascript the same drawing stretches to any width: a straight line and a
    // plain fill look the same however they are scaled
    return (
        <svg className="string-edge" ref={ref} aria-hidden="true" focusable="false">
            <path className="string-ground" d={`M0 ${MID}H9999V${MID * 2 + 1}H0Z`} />
            <path className="string-line" d={`M0 ${MID}H9999`} />
        </svg>
    );
}
