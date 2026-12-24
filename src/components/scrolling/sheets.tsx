import { useEffect } from "react";
import { followHashes, setWay } from "../../lib/go-to";
import { onScrolling, readScrolling } from "../../lib/scrolling";
import { buried, pinAt, seenAt, seenFrom } from "../../lib/sheets";
import type { Sheet } from "../../lib/sheets";
import "./sheets.css";

/**
 * the pile: the board's blocks stop and let the next one slide over them. the sticking
 * is css (sheets.css); this measures each sheet, tells it where to stop, and takes one
 * out of the pile once it's buried, so nothing under there is painted, animated or
 * reached by a keyboard as if it were on screen. on a phone every project is a sheet of
 * its own, on a wide screen every row is
 */
function runSheets(field: HTMLElement): () => void {
    const narrow = window.matchMedia("(max-width: 899px)");
    let nodes: HTMLElement[] = [];
    let sheets: Sheet[] = [];

    function measure() {
        for (const node of nodes) node.classList.remove("sheet");
        nodes = [
            ...field.querySelectorAll<HTMLElement>(narrow.matches ? ".shelf-head, .board-cell, .signoff" : ".shelf-head, .board-row, .signoff"),
        ];
        // unstuck, every box is where the page puts it
        sheets = nodes.map((node) => {
            const box = node.getBoundingClientRect();
            const edge = node.querySelector(".string-edge")?.getBoundingClientRect();
            return { top: box.top + window.scrollY, height: box.height, string: edge ? edge.top + edge.height / 2 - box.top : 0 };
        });
        nodes.forEach((node, i) => {
            node.style.setProperty("--pin", `${pinAt(sheets[i], window.innerHeight)}px`);
            node.classList.add("sheet");
        });
        bury();
    }
    function bury() {
        const under = buried(sheets, window.scrollY, 24);
        nodes.forEach((node, i) => node.toggleAttribute("data-buried", under[i]));
    }

    const sheetOf = (node: Element) => nodes.findIndex((sheet) => sheet.contains(node) || node.contains(sheet));
    // a link to a block that's stuck or buried would go nowhere: the box is not where the page put it
    setWay((node) => {
        const i = sheetOf(node);
        return i < 0 ? null : seenFrom(sheets[i]);
    });
    // a keyboard going back up the page lands in a sheet that is under others
    const onFocus = (event: FocusEvent) => {
        const target = event.target as Element;
        const i = sheetOf(target);
        const next = sheets[i + 1];
        if (i < 0 || !next) return;
        const box = target.getBoundingClientRect();
        if (box.bottom < next.top + next.string - window.scrollY - 8) return;
        const down = box.top - nodes[i].getBoundingClientRect().top;
        window.scrollTo({ top: seenAt(sheets[i], down, window.innerHeight), behavior: "instant" });
    };

    const sizes = new ResizeObserver(measure);
    for (const node of field.querySelectorAll(".shelf-head, .board-cell, .signoff")) sizes.observe(node);
    window.addEventListener("resize", measure);
    window.addEventListener("scroll", bury, { passive: true });
    field.addEventListener("focusin", onFocus);
    document.addEventListener("click", followHashes);
    measure();
    return () => {
        setWay(null);
        sizes.disconnect();
        window.removeEventListener("resize", measure);
        window.removeEventListener("scroll", bury);
        field.removeEventListener("focusin", onFocus);
        document.removeEventListener("click", followHashes);
        for (const node of nodes) {
            node.classList.remove("sheet");
            node.removeAttribute("data-buried");
            node.style.removeProperty("--pin");
        }
    };
}

export function Sheets() {
    useEffect(() => {
        let stop: (() => void) | null = null;
        const read = () => {
            stop?.();
            stop = null;
            const field = document.querySelector<HTMLElement>(".field");
            if (field && readScrolling() === "sheets") stop = runSheets(field);
        };
        read();
        const off = onScrolling(read);
        return () => {
            off();
            stop?.();
        };
    }, []);
    return null;
}
