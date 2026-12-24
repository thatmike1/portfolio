import { penAt, reaches, reading } from "../../lib/margin-path";
import { RING, createSway, createWave, heldAt } from "../../lib/string-wave";

/*
 * the pen in the margin. it leans on the red line and rides down it as the page goes
 * past, a little behind, the way a hand is. when a heading comes in with a phrase to
 * underline (or an agent's heading to strike) it leaves the line, which rings, goes over
 * and draws the stroke, and comes back. a page going past too fast for it gets its
 * underlines without the pen. everything is worked out from where things are on screen
 * in that frame, and nothing runs once the pen is still
 */

/** how far the pen presses the line out of true, in px */
const PRESS = 7;
/** half the width of the line's drawing; margin.css hangs it this far over the board */
const HALF = 30;
const PARTS = 40;
/** where on the screen a visitor is reading, from the top */
const EYE = 0.42;
/** px a millisecond: past this the page is being flung, not read */
const FLUNG = 3.2;
/** how many phrases may wait for the pen; the rest underline themselves */
const QUEUE = 3;

/** `strike`: through the words. `sign`: write my name, which is a drawing of its own. otherwise under them */
type Errand = { node: Element; how: "underline" | "strike" | "sign"; from: number; there: number; done: number };
type Spot = { x: number; y: number };

const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

export function runMargin(root: HTMLElement, still: boolean): () => void {
    const find = <T extends Element>(name: string) => root.querySelector<T>(name);
    const inner = find<HTMLElement>("[data-mg=in]");
    const paper = find<SVGPathElement>(".mg-paper");
    const line = find<SVGPathElement>(".mg-string");
    const pen = find<HTMLElement>("[data-mg=pen]");
    const shape = pen?.querySelector<SVGElement>("svg");
    const field = root.parentElement;
    if (!inner || !paper || !line || !pen || !shape || !field) return () => {};
    const links = [...root.querySelectorAll<HTMLAnchorElement>("a[data-stop]")];
    const signed = field.querySelector<SVGSVGElement>("[data-mg=signed]");
    const [name, dot] = signed?.querySelectorAll("path") ?? [];
    const nameLength = name?.getTotalLength?.() ?? 0;

    let reached: number[] = [];
    let knots: number[] = [];
    let end = 0;
    let height = 1;

    const wave = createWave();
    const sway = createSway();
    let swaying = false;
    let let_go = -Infinity;
    let holding = true;

    let at: Spot = { x: 0, y: -60 };
    let speed = 0;
    let goal = 0;
    let turn = 0;
    let errands: Errand[] = [];
    let left_from: Spot = at;

    let inView = false;
    let frame = 0;
    let last = 0;
    let lastTop = window.scrollY;
    let lastScroll = 0;
    let pace = 0;
    let here = -2;
    /** a project picked in the list: it's the one being read once the page has got there, until it moves on */
    let picked: { i: number; y: number; there: boolean } | null = null;

    function measure() {
        const top = window.scrollY;
        const places = links.map((link) => ({
            top: (document.getElementById(link.dataset.stop ?? "")?.getBoundingClientRect().top ?? 0) + top,
        }));
        const foot = field?.querySelector(".signoff")?.getBoundingClientRect().top;
        end = foot === undefined ? document.documentElement.scrollHeight : foot + top;
        reached = reaches(places, end);
        height = inner?.clientHeight || 1;
        const box = inner?.getBoundingClientRect().top ?? 0;
        knots = links.map((link) => {
            const knot = link.getBoundingClientRect();
            return knot.top - box + knot.height / 2;
        });
        read();
        next();
    }

    /** where the reader is: which knots are behind, which one is now, and where that puts the pen */
    function read() {
        let now = reading(window.scrollY + window.innerHeight * EYE, reached, end);
        if (picked) {
            const near = Math.abs(window.scrollY - picked.y) < 60;
            if (near) picked.there = true;
            // three projects can share a row, and the page stops at the same place for all of them
            if (near) now = { here: picked.i, on: 0 };
            else if (picked.there) picked = null;
        }
        goal = penAt(now, knots, height - 18);
        if (now.here === here) return;
        here = now.here;
        links.forEach((link, i) => {
            link.toggleAttribute("data-past", i <= here);
            if (i === here) link.setAttribute("aria-current", "true");
            else link.removeAttribute("aria-current");
        });
    }

    /** how far the line is out of true at `s` down it */
    function bend(s: number, now: number): number {
        const rung = (now - let_go) / 1000;
        return (
            (holding ? heldAt({ x: clamp(at.y, 14, height - 14), y: -PRESS }, s, height) : 0) +
            (rung < RING ? wave.at(s, rung, height) : 0) +
            (swaying ? sway.at(s, height) : 0)
        );
    }

    function drawLine(now: number) {
        let d = "";
        for (let i = 0; i <= PARTS; i++) {
            const s = (height * i) / PARTS;
            d += `${i ? "L" : "M"}${(HALF + bend(s, now)).toFixed(1)} ${s.toFixed(1)}`;
        }
        line?.setAttribute("d", d);
        paper?.setAttribute("d", `${d}V${height}H${HALF * 2}V0Z`);
    }

    /** the stroke an errand draws: from where to where, in the margin's own coordinates */
    function stroke(errand: Errand, box: DOMRect): { from: Spot; to: Spot } | null {
        // a phrase over two lines is underlined on both at once; the pen takes the last one
        const rows = errand.node.getClientRects();
        const row = rows[rows.length - 1];
        if (!row || row.bottom < 0 || row.top > window.innerHeight) return null;
        const y = row.top - box.top + row.height * (errand.how === "strike" ? 0.56 : 0.97);
        return { from: { x: row.left - box.left, y }, to: { x: row.right - box.left, y } };
    }

    /** how much of my name is written, 0 to 1 */
    function write(k: number) {
        if (!name || !dot) return;
        name.style.strokeDasharray = k < 1 ? `${nameLength}` : "";
        name.style.strokeDashoffset = k < 1 ? `${nameLength * (1 - k)}` : "";
        // a stroke this thick shows its round end even when none of it is drawn
        name.style.opacity = k <= 0 ? "0" : "";
        dot.style.opacity = k < 1 ? "0" : "";
    }
    /** where the nib is when that much of it is written */
    function nib(k: number, box: DOMRect): Spot | null {
        const to = name?.getScreenCTM();
        if (!name || !to) return null;
        const p = name.getPointAtLength(nameLength * k);
        return { x: to.a * p.x + to.e - box.left, y: to.d * p.y + to.f - box.top };
    }

    function rideTo(now: number, seconds: number) {
        // a spring a touch short of critical: it lags, and settles with one small nod
        const parts = Math.max(1, Math.ceil(seconds / 0.008));
        const dt = seconds / parts;
        for (let i = 0; i < parts; i++) {
            speed += (150 * (goal - at.y) - 21 * speed) * dt;
            at.y += speed * dt;
        }
        const x = bend(clamp(at.y, 0, height), now);
        // coming back from an errand it closes in on the line and then leans on it again
        at.x += (x - at.x) * (1 - Math.exp(-seconds * 14));
        if (!holding && Math.abs(at.x) < 14) holding = true;
        turn += (clamp(speed * 0.035, -26, 26) - turn) * (1 - Math.exp(-seconds * 12));
    }

    function runErrand(errand: Errand, now: number, box: DOMRect): boolean {
        const sign = errand.how === "sign";
        const start = sign ? nib(0, box) : null;
        const mark = start ? { from: start, to: start } : stroke(errand, box);
        if (!mark || now >= errand.done) {
            if (sign) write(1);
            return false;
        }
        if (now < errand.there) {
            const t = clamp((now - errand.from) / Math.max(1, errand.there - errand.from), 0, 1);
            const k = ease(t);
            at.x = left_from.x + (mark.from.x - left_from.x) * k;
            // it's carried over the words, not dragged through them
            at.y = left_from.y + (mark.from.y - left_from.y) * k - Math.sin(t * Math.PI) * 26;
            turn = Math.sin(t * Math.PI) * -14;
        } else if (sign) {
            const t = clamp((now - errand.there) / (errand.done - errand.there), 0, 1);
            // a hand starts and ends slower than it writes
            const k = t + Math.sin(t * Math.PI * 2) * -0.06;
            write(Math.max(0.001, k));
            at = nib(k, box) ?? at;
            turn = Math.sin(k * 40) * 4;
        } else {
            const t = clamp((now - errand.there) / (errand.done - errand.there), 0, 1);
            // the same curve board.css draws the stroke on
            const k = t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2;
            at.x = mark.from.x + (mark.to.x - mark.from.x) * k;
            at.y = mark.from.y + Math.sin(k * Math.PI * 2) * 1.5;
            turn = 6 * Math.sin(k * Math.PI);
        }
        speed = 0;
        return true;
    }

    function draw(now: number) {
        frame = 0;
        const seconds = Math.min(0.05, (now - last) / 1000);
        last = now;
        if (swaying) swaying = sway.step(seconds);
        if (!swaying) sway.still();
        const box = inner?.getBoundingClientRect() as DOMRect;
        while (errands.length && !runErrand(errands[0], now, box)) {
            errands.shift();
            left_from = { ...at };
        }
        const busy = errands.length > 0;
        if (!busy) rideTo(now, seconds);
        drawLine(now);
        if (pen) pen.style.transform = `translate(${at.x.toFixed(1)}px, ${at.y.toFixed(1)}px)`;
        if (shape) shape.style.transform = `rotate(${turn.toFixed(1)}deg)`;
        const restless =
            busy || swaying || (now - let_go) / 1000 < RING || Math.abs(goal - at.y) > 0.3 || Math.abs(speed) > 2 || !holding || Math.abs(turn) > 0.4 || Math.abs(at.x + PRESS) > 0.6;
        if (inView && restless) next();
    }
    function next() {
        if (frame || !inView) return;
        // after a rest the clock starts again from now, not from the last frame drawn
        if (performance.now() - last > 100) last = performance.now() - 16;
        frame = requestAnimationFrame(draw);
    }

    /** put everything where it belongs in one go, for somebody who asked for less motion */
    function settle() {
        at = { x: -PRESS, y: goal };
        drawLine(performance.now());
        if (pen) pen.style.transform = `translate(${at.x}px, ${at.y.toFixed(1)}px)`;
    }

    /** the pen has somewhere to be, `reach` px away: when it gets there, and when it's done */
    function setOff(node: Element, how: Errand["how"], reach: number, takes: number): Errand {
        const now = performance.now();
        const before = errands.at(-1);
        const from = before ? before.done : now;
        const there = from + (before && how !== "sign" ? 210 : clamp(260 + reach * 0.16, 300, 560));
        if (!before) {
            left_from = { ...at };
            if (holding) {
                // it lets the line go, and the line rings
                holding = false;
                wave.release(clamp(at.y, 20, height - 20), -PRESS * 1.6, height);
                let_go = now;
            }
        }
        const errand = { node, how, from, there, done: there + takes };
        errands.push(errand);
        return errand;
    }

    function onPick(event: MouseEvent) {
        const i = links.indexOf((event.target as Element).closest("a") as HTMLAnchorElement);
        if (i < 0) return;
        const block = document.getElementById(links[i].dataset.stop ?? "");
        if (block) picked = { i, y: block.getBoundingClientRect().top + window.scrollY + 20, there: false };
    }

    function onScroll() {
        const now = performance.now();
        const dy = window.scrollY - lastTop;
        const took = Math.max(8, now - lastScroll);
        pace = took > 200 ? 0 : pace * 0.6 + (Math.abs(dy) / took) * 0.4;
        lastTop = window.scrollY;
        lastScroll = now;
        read();
        if (!inView) return;
        if (still) return settle();
        if (Math.abs(dy) < window.innerHeight) {
            sway.push(dy * 0.4, clamp(at.y / height, 0.2, 0.8));
            swaying = true;
        }
        next();
    }

    /** headings that just came in: the pen goes over to them in reading order */
    function send(nodes: HTMLElement[]) {
        if (still || !inView || pace > FLUNG || document.hidden) return;
        const box = inner?.getBoundingClientRect() as DOMRect;
        const now = performance.now();
        const order = nodes
            .map((node) => ({ node, box: node.getBoundingClientRect() }))
            .filter((n) => n.box.width > 0 && n.box.top < window.innerHeight && n.box.bottom > 0)
            .sort((a, b) => (Math.abs(a.box.top - b.box.top) < 40 ? a.box.left - b.box.left : a.box.top - b.box.top));
        for (const { node, box: rect } of order) {
            if (errands.length >= QUEUE) return;
            const reach = Math.hypot(rect.left - box.left - at.x, rect.top - box.top - at.y);
            const takes = clamp(rect.width * 0.8, 200, 400);
            const { there } = setOff(node, node.classList.contains("tried") ? "strike" : "underline", reach, takes);
            node.style.setProperty("--pen-gets-there", `${Math.round(there - now)}ms`);
            node.style.setProperty("--pen-takes", `${Math.round(takes)}ms`);
        }
        next();
    }

    const arrivals = new MutationObserver((records) => {
        const nodes = records
            .map((r) => r.target as HTMLElement)
            .filter((node) => node.dataset.arrival === "arriving" && node.matches("em, .tried"));
        if (nodes.length) send(nodes);
    });
    arrivals.observe(field, { subtree: true, attributes: true, attributeFilter: ["data-arrival"] });

    // my name is written the first time the foot of the page is reached, once
    const foot = new IntersectionObserver(
        ([entry]) => {
            if (!entry.isIntersecting || !signed) return;
            foot.disconnect();
            if (!inView || document.hidden) return write(1);
            const box = inner.getBoundingClientRect();
            const to = signed.getBoundingClientRect();
            setOff(signed, "sign", Math.hypot(to.left - box.left - at.x, to.top - box.top - at.y), 1500);
            next();
        },
        { threshold: 0.9 },
    );
    if (signed && nameLength && !still && signed.getBoundingClientRect().top > window.innerHeight) {
        write(0);
        foot.observe(signed);
    }

    const seen = new IntersectionObserver(([entry]) => {
        inView = entry.isIntersecting;
        pen.toggleAttribute("data-on", inView);
        if (inView) {
            read();
            if (still) settle();
            else next();
        } else {
            if (errands.some((e) => e.how === "sign")) write(1);
            errands = [];
            cancelAnimationFrame(frame);
            frame = 0;
        }
    });
    seen.observe(root);

    const sizes = new ResizeObserver(measure);
    sizes.observe(field);
    sizes.observe(inner);
    window.addEventListener("scroll", onScroll, { passive: true });
    root.addEventListener("click", onPick);
    measure();
    if (still) settle();

    return () => {
        arrivals.disconnect();
        seen.disconnect();
        foot.disconnect();
        write(1);
        sizes.disconnect();
        window.removeEventListener("scroll", onScroll);
        root.removeEventListener("click", onPick);
        cancelAnimationFrame(frame);
        for (const node of field.querySelectorAll<HTMLElement>("em[data-arrival], .tried")) {
            node.style.removeProperty("--pen-gets-there");
            node.style.removeProperty("--pen-takes");
        }
        pen.removeAttribute("data-on");
        pen.removeAttribute("style");
        shape.removeAttribute("style");
        line.removeAttribute("d");
        paper.removeAttribute("d");
    };
}
