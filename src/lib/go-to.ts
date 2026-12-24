import { reducedMotion } from "./arrival";
import { PROJECTS } from "./showcase";

/** every project with a block of its own, for "pick one for me" */
const BLOCKS = PROJECTS.filter((p) => p.shown && p.place && !["room", "archive"].includes(p.place.size)).map((p) => p.id);

/** any one of them */
export const anyProject = () => BLOCKS[Math.floor(Math.random() * BLOCKS.length)];

type Way = (node: Element) => number | null;
let way: Way | null = null;

/** somebody who moves blocks around (the sheets) says where a node really is on the page; null hands it back to the browser */
export function setWay(to: Way | null) {
    way = to;
}

/** down to a block on the front page, and over to the front page first when this is another one */
export function goTo(id: string) {
    const node = document.getElementById(id);
    if (!node) {
        window.location.assign(`/#${id}`);
        return;
    }
    const behavior = reducedMotion() ? "auto" : "smooth";
    const top = way?.(node);
    if (top == null) node.scrollIntoView({ behavior });
    else window.scrollTo({ top, behavior });
    // a keyboard carries on from where the page went
    if (!node.hasAttribute("tabindex")) node.setAttribute("tabindex", "-1");
    node.focus({ preventScroll: true });
    history.replaceState(history.state, "", `#${id}`);
}

/** links to a block on this page go the same way, so they land where goTo does */
export function followHashes(event: MouseEvent) {
    if (!way || event.defaultPrevented || event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const link = (event.target as Element).closest?.<HTMLAnchorElement>('a[href^="#"]');
    if (!link) return;
    event.preventDefault();
    goTo(link.hash.slice(1));
}
