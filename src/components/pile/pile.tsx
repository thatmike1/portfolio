import { useEffect } from "react";
import { followHashes, setWay } from "../../lib/go-to";
import { buried, pinAt, seenAt, seenFrom } from "../../lib/sheets";
import type { Sheet } from "../../lib/sheets";
import "./pile.css";

const WIDE = ".rp, .shelf-head, .board-row, .signoff";
/** on a phone every project is a sheet of its own, on a wide screen every row is */
const NARROW = ".rp, .shelf-head, .board-cell, .signoff";
/** how much further a covered sheet drifts, of the way the next one comes over it */
const DRIFT = 0.13;

/**
 * the pile: the first screen and every block after it stop once they have been read,
 * and the next one slides over them. the sticking, the drift and the dimming are css
 * (pile.css); this measures each sheet, tells it where to stop, and takes one out of
 * the pile once it's buried, so nothing under there is painted, animated or reached by a
 * keyboard as if it were on screen
 */
function runPile(main: HTMLElement): () => void {
    const narrow = window.matchMedia("(max-width: 899px)");
    let nodes: HTMLElement[] = [];
    let sheets: Sheet[] = [];
    /** the scroll each one stops at */
    let stops: number[] = [];

    function measure() {
        for (const node of nodes) node.classList.remove("sheet");
        nodes = [...main.querySelectorAll<HTMLElement>(narrow.matches ? NARROW : WIDE)];
        // unstuck, every box is where the page puts it
        sheets = nodes.map((node) => {
            const box = node.getBoundingClientRect();
            const edge = node.querySelector(".string-edge")?.getBoundingClientRect();
            return { top: box.top + window.scrollY, height: box.height, string: edge ? edge.top + edge.height / 2 - box.top : 0 };
        });
        stops = sheets.map((sheet) => Math.max(0, sheet.top - pinAt(sheet, window.innerHeight)));
        nodes.forEach((node, i) => {
            const next = sheets[i + 1];
            const gone = next ? next.top + next.string : stops[i];
            node.style.setProperty("--pin", `${pinAt(sheets[i], window.innerHeight)}px`);
            node.style.setProperty("--from", `${stops[i].toFixed(1)}px`);
            node.style.setProperty("--to", `${gone.toFixed(1)}px`);
            node.style.setProperty("--drift", `${((stops[i] - gone) * DRIFT).toFixed(1)}px`);
            node.classList.add("sheet");
        });
        bury();
        // a link to a block that's stuck or buried would go nowhere: the box is not where the page put it
        setWay((node) => {
            const i = sheetOf(node);
            return i < 0 ? null : seenFrom(sheets[i]);
        });
    }
    function bury() {
        const under = buried(sheets, window.scrollY, 24);
        nodes.forEach((node, i) => {
            node.toggleAttribute("data-buried", under[i]);
            // only the ones about to be covered carry an animation, so a phone holds two or three layers, not twenty
            node.toggleAttribute("data-near", !under[i] && i < nodes.length - 1 && window.scrollY > stops[i] - window.innerHeight);
        });
    }

    const sheetOf = (node: Element) => nodes.findIndex((sheet) => sheet.contains(node) || node.contains(sheet));
    // a keyboard going back up the page lands in a sheet that is under others
    const onFocus = (event: FocusEvent) => {
        // the browser may have scrolled to it already, and a sheet that was buried comes back unburied
        bury();
        const target = event.target as Element;
        const i = sheetOf(target);
        const next = sheets[i + 1];
        if (i < 0 || !next || nodes[i] === target) return;
        const box = target.getBoundingClientRect();
        if (box.bottom < next.top + next.string - window.scrollY - 8) return;
        const down = box.top - nodes[i].getBoundingClientRect().top;
        window.scrollTo({ top: seenAt(sheets[i], down, window.innerHeight), behavior: "instant" });
    };

    // measuring unsticks the whole pile, which a phone feels as a dropped frame or six, and
    // blocks come and go by a hundredth of a pixel as they wake up. only a real change counts
    const sizes = new ResizeObserver(() => {
        if (nodes.some((node, i) => Math.abs(node.getBoundingClientRect().height - sheets[i].height) >= 1)) measure();
    });
    for (const node of main.querySelectorAll(".rp, .shelf-head, .board-cell, .signoff")) sizes.observe(node);
    window.addEventListener("resize", measure);
    window.addEventListener("scroll", bury, { passive: true });
    main.addEventListener("focusin", onFocus);
    document.addEventListener("click", followHashes);
    main.dataset.pile = "";
    measure();
    return () => {
        sizes.disconnect();
        window.removeEventListener("resize", measure);
        window.removeEventListener("scroll", bury);
        main.removeEventListener("focusin", onFocus);
        document.removeEventListener("click", followHashes);
        delete main.dataset.pile;
        for (const node of nodes) {
            node.classList.remove("sheet");
            node.removeAttribute("data-buried");
            node.removeAttribute("data-near");
            for (const name of ["--pin", "--from", "--to", "--drift"]) node.style.removeProperty(name);
        }
        setWay(null);
    };
}

/** somebody who asked for less motion gets the same blocks one after another, and so does a page without javascript */
export function Pile() {
    useEffect(() => {
        const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
        let stop: (() => void) | null = null;
        const read = () => {
            stop?.();
            const main = document.querySelector<HTMLElement>(".fusion");
            stop = main && !motion.matches ? runPile(main) : null;
        };
        read();
        motion.addEventListener("change", read);
        return () => {
            motion.removeEventListener("change", read);
            stop?.();
        };
    }, []);
    return null;
}
