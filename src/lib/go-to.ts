import { reducedMotion } from "./arrival";
import { PROJECTS } from "./showcase";

/** every project with a block of its own, for "pick one for me" */
const BLOCKS = PROJECTS.filter((p) => p.shown && p.place && !["room", "archive"].includes(p.place.size)).map((p) => p.id);

/** any one of them */
export const anyProject = () => BLOCKS[Math.floor(Math.random() * BLOCKS.length)];

type Way = (node: Element) => number | null;
let way: Way | null = null;
const listeners = new Set<() => void>();

/** somebody who moves blocks around (the pile) says where to scroll to see a node; null hands it back to the browser */
export function setWay(to: Way | null) {
    way = to;
    for (const listener of listeners) listener();
}

/** hear when the blocks have been laid out anew; returns the way to stop listening */
export function onWay(listener: () => void): () => void {
    listeners.add(listener);
    return () => {
        listeners.delete(listener);
    };
}

/** where to scroll to see a node from its start, wherever it is stuck right now */
export function placeOf(node: Element): number {
    const top = way?.(node) ?? node.getBoundingClientRect().top + window.scrollY - (parseFloat(getComputedStyle(node).scrollMarginTop) || 0);
    return Math.max(0, Math.min(top, document.documentElement.scrollHeight - window.innerHeight));
}

/** down to a block on the front page, and over to the front page first when this is another one. returns where the page is going */
export function goTo(id: string): number | null {
    const node = document.getElementById(id);
    if (!node) {
        window.location.assign(`/#${id}`);
        return null;
    }
    const top = placeOf(node);
    window.scrollTo({ top, behavior: reducedMotion() ? "instant" : "smooth" });
    // a keyboard carries on from where the page went
    if (!node.hasAttribute("tabindex")) node.setAttribute("tabindex", "-1");
    node.focus({ preventScroll: true });
    history.replaceState(history.state, "", id === "top" ? window.location.pathname + window.location.search : `#${id}`);
    return top;
}

/** links to a block on this page go the same way, so they land where goTo does */
export function followHashes(event: MouseEvent) {
    if (!way || event.defaultPrevented || event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const link = (event.target as Element).closest?.<HTMLAnchorElement>('a[href^="#"]');
    if (!link) return;
    event.preventDefault();
    goTo(link.hash.slice(1));
}

/**
 * all the way back up, slower than the browser would, so the pile is seen coming off
 * sheet by sheet. a wheel, a finger or a key takes the page back at once
 */
export function toTop() {
    const from = window.scrollY;
    const done = () => {
        const top = document.getElementById("top");
        top?.setAttribute("tabindex", "-1");
        top?.focus({ preventScroll: true });
        history.replaceState(history.state, "", window.location.pathname + window.location.search);
    };
    if (reducedMotion()) {
        window.scrollTo({ top: 0, behavior: "instant" });
        return done();
    }
    const takes = Math.min(2200, 500 + from * 0.12);
    const start = performance.now();
    let frame = 0;
    const stop = () => {
        cancelAnimationFrame(frame);
        for (const type of ["wheel", "touchstart", "keydown"]) window.removeEventListener(type, stop);
    };
    for (const type of ["wheel", "touchstart", "keydown"]) window.addEventListener(type, stop, { passive: true });
    const step = (now: number) => {
        const t = Math.min(1, Math.max(0, (now - start) / takes));
        const k = t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2;
        window.scrollTo({ top: from * (1 - k), behavior: "instant" });
        if (t < 1) {
            frame = requestAnimationFrame(step);
            return;
        }
        stop();
        done();
    };
    frame = requestAnimationFrame(step);
}
