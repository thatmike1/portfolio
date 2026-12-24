import { reducedMotion } from "./arrival";
import { PROJECTS } from "./showcase";

/** every project with a block of its own, for "pick one for me" */
const BLOCKS = PROJECTS.filter((p) => p.shown && p.place && !["room", "archive"].includes(p.place.size)).map((p) => p.id);

/** any one of them */
export const anyProject = () => BLOCKS[Math.floor(Math.random() * BLOCKS.length)];

/** down to a block on the front page, and over to the front page first when this is another one */
export function goTo(id: string) {
    const node = document.getElementById(id);
    if (!node) {
        window.location.assign(`/#${id}`);
        return;
    }
    node.scrollIntoView({ behavior: reducedMotion() ? "auto" : "smooth" });
    // a keyboard carries on from where the page went
    if (!node.hasAttribute("tabindex")) node.setAttribute("tabindex", "-1");
    node.focus({ preventScroll: true });
    history.replaceState(history.state, "", `#${id}`);
}
