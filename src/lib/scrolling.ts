/**
 * how the page behaves under a scroll. two ideas are up for mike to pick from
 * (24 dec 2026), with plain beside them to compare against:
 *
 * - margin: the margin of the first screen runs on down the whole page, with a knot for
 *   every project, and the pen rides in it and marks the headings it passes
 * - sheets: every block is a sheet that stops when it has been read, and the next one
 *   slides up over it by its string
 * - plain: neither, the page scrolls
 *
 * the pick sits on the root as data-scrolling before first paint, because the margin
 * takes room from the blocks. when mike has picked, delete the other one, this list and
 * the switch
 */
export const SCROLLINGS = ["margin", "sheets", "plain"] as const;
export type Scrolling = (typeof SCROLLINGS)[number];

/** what a visitor gets who has never touched the switch */
export const DEFAULT_SCROLLING: Scrolling = "margin";

const KEY = "scrolling";

const isScrolling = (v: unknown): v is Scrolling => SCROLLINGS.includes(v as Scrolling);

export function readScrolling(): Scrolling {
    if (typeof document === "undefined") return "plain";
    const v = document.documentElement.dataset.scrolling;
    return isScrolling(v) ? v : "plain";
}

const listeners = new Set<(scrolling: Scrolling) => void>();

export function onScrolling(listener: (scrolling: Scrolling) => void): () => void {
    listeners.add(listener);
    return () => {
        listeners.delete(listener);
    };
}

export function applyScrolling(scrolling: Scrolling): void {
    document.documentElement.dataset.scrolling = scrolling;
    try {
        localStorage.setItem(KEY, scrolling);
    } catch {
        // private mode, the switch still works for this visit
    }
    for (const listener of listeners) listener(scrolling);
}

/** runs in the head before first paint: ?scroll=sheets wins, then what was picked last, then the default */
export const SCROLLING_INIT = `(function(){var a=${JSON.stringify(SCROLLINGS)},v=null;try{v=new URLSearchParams(location.search).get("scroll")||localStorage.getItem(${JSON.stringify(KEY)})}catch(e){}document.documentElement.dataset.scrolling=a.indexOf(v)<0?${JSON.stringify(DEFAULT_SCROLLING)}:v})()`;
