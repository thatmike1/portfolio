import { onWay, placeOf, goTo } from "../../lib/go-to";
import { dwell, pageAt, penAt, reaches, reading } from "../../lib/outline";

/*
 * the pen at the edge of the screen. it lies in the gutter, level with the project being
 * read, and rides down as the page goes past, a little behind, the way a hand is. when a
 * heading comes in with a phrase to underline (or an agent's heading to strike) it goes
 * over, draws the stroke and comes back; a page going past too fast for it gets its
 * underlines without the pen. dragged, it takes the page with it. pressed, it opens the
 * outline. everything is worked out from where things are on screen in that frame, and
 * nothing runs once the pen is still
 */

/** where on the screen a visitor is reading, from the top */
const EYE = 0.42;
/** px a millisecond: past this the page is being flung, not read */
const FLUNG = 3.2;
/** how many phrases may wait for the pen; the rest underline themselves */
const QUEUE = 3;
/** the beads stay out this long after the page has stopped, in ms */
const LINGER = 1300;
/** what the pen says for itself, the first time somebody meets it: how long, in ms, and the key that says they have */
const HINT = 3400;
const MET = "met-the-pen";
/** a finger that moves less than this has pressed the pen, not dragged it */
const SLIP = 6;

/** `strike`: through the words. `sign`: write my name, which is a drawing of its own. otherwise under them */
type Errand = { node: Element; how: "underline" | "strike" | "sign"; from: number; there: number; done: number };
type Spot = { x: number; y: number };

const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

export type Pen = { stop: () => void; open: (on: boolean) => void };

/** x is counted from the right edge of the screen, so everything on it is below nought; y from the top */
export function runPen(root: HTMLElement, still: boolean): Pen {
    const find = <T extends Element>(name: string) => root.querySelector<T>(`[data-ol=${name}]`);
    const pen = find<HTMLElement>("pen");
    const handle = find<HTMLElement>("handle");
    const strip = find<HTMLElement>("strip");
    const flag = find<HTMLElement>("flag");
    const word = flag?.querySelector<HTMLElement>("b");
    const shape = pen?.querySelector<SVGElement>("svg");
    const main = root.parentElement;
    if (!pen || !handle || !strip || !flag || !word || !shape || !main) return { stop: () => {}, open: () => {} };
    const beads = [...root.querySelectorAll<HTMLElement>("[data-bead]")];
    const links = [...root.querySelectorAll<HTMLAnchorElement>("a[data-stop]")];
    const signed = main.querySelector<SVGSVGElement>(".signed");
    const [name, dot] = signed?.querySelectorAll("path") ?? [];
    const nameLength = name?.getTotalLength?.() ?? 0;

    /** the scroll each stop is reached at, and how far down the screen its bead is */
    let reached: number[] = [];
    /** the scroll each stop is seen from: the ones side by side share it */
    let places: number[] = [];
    let spots: number[] = [];
    let end = 1;
    let foot = 1;
    /** where the pen lies when it has nothing to do */
    let rest = -22;

    let at: Spot = { x: 12, y: 0 };
    let speed = 0;
    let goal = 0;
    let turn = 0;
    let errands: Errand[] = [];
    let left_from: Spot = at;
    /** the pen lies on the opened list, at this height */
    let lying: number | null = null;

    let on = false;
    let frame = 0;
    let last = 0;
    let lastTop = window.scrollY;
    let lastScroll = 0;
    let pace = 0;
    let here = -1;
    let sleepy: ReturnType<typeof setTimeout> | undefined;
    let hinting: ReturnType<typeof setTimeout> | undefined;
    let met = false;
    try {
        met = localStorage.getItem(MET) === "1";
    } catch {
        // private mode: treat everybody as new
    }
    /** a stop picked in the outline: it's the one being read once the page has got there, until it moves on */
    let picked: { i: number; y: number; there: boolean } | null = null;
    /** a finger or a mouse on the pen: how far from the nib it took hold, and where it has got to */
    let held: { off: number; from: number; y: number; page: number; moved: boolean } | null = null;
    /** it was dragged, so the click that ends it isn't a press */
    let dragged = false;

    function measure() {
        const view = window.innerHeight;
        const box = root.getBoundingClientRect();
        end = document.documentElement.scrollHeight - view;
        places = links.map((link) => {
            const node = document.getElementById(link.dataset.stop ?? "");
            return node ? placeOf(node) : 0;
        });
        reached = reaches(
            places.map((top) => ({ top })),
            end,
        );
        spots = beads.map((bead) => {
            const spot = bead.getBoundingClientRect();
            return (spot.top + spot.bottom) / 2 - box.top;
        });
        foot = spots.at(-1) ?? 1;
        rest = parseFloat(getComputedStyle(root).getPropertyValue("--pen-x")) || -22;
        read();
        next();
    }

    function mark(i: number) {
        if (i === here) return;
        here = i;
        beads.forEach((bead, n) => {
            bead.toggleAttribute("data-past", n <= i);
            bead.toggleAttribute("data-here", n === i);
            // they come out from the pen, and go back in to it
            bead.style.setProperty("--late", `${Math.abs(n - i) * 14}ms`);
        });
        links.forEach((link, n) => {
            if (n === i) link.setAttribute("aria-current", "true");
            else link.removeAttribute("aria-current");
        });
    }

    /** where the reader is: which stops are behind, which one is now, and where that puts the pen */
    function read() {
        const top = window.scrollY;
        // it comes in with the board, and never lies over the first screen's own pen
        show(top > (reached[1] ?? 0) - window.innerHeight * 0.55);
        if (held?.moved) return;
        // the last screen has no room to scroll its own start up to the eye
        const eye = window.innerHeight * EYE;
        let now = reading(Math.min(top + eye, end + eye - 1), reached, end + eye);
        if (picked) {
            const near = Math.abs(top - picked.y) < 60;
            if (near) picked.there = true;
            // three projects can share a row, and the page stops at the same place for all of them
            if (near) now = { here: picked.i, on: 0 };
            else if (picked.there) picked = null;
        }
        goal = penAt(now, spots, foot);
        mark(now.here);
    }

    function show(yes: boolean) {
        if (yes === on) return;
        on = yes;
        root.toggleAttribute("data-on", on);
        if (on) {
            at = { x: 16, y: goal };
            if (still) settle();
            else next();
            return;
        }
        if (errands.some((e) => e.how === "sign")) write(1);
        errands = [];
        cancelAnimationFrame(frame);
        frame = 0;
    }

    /** the beads come out while the page moves, and go back in when it has been still for a moment */
    function wake() {
        root.toggleAttribute("data-awake", true);
        root.removeAttribute("data-hint");
        clearTimeout(sleepy);
        sleepy = setTimeout(() => {
            if (held?.moved || root.hasAttribute("data-over")) return wake();
            root.removeAttribute("data-awake");
            hint();
        }, LINGER);
    }

    /** nobody would guess it can be pulled, so it says so once, to each visitor, when the page has come to rest */
    function hint() {
        if (met || lying !== null || errands.length) return;
        meet();
        if (!flag || !word) return;
        flag.dataset.stop = "hint";
        word.textContent = "pull me";
        word.style.cssText = "--field:#ffd84d;--field-dark:#ffd84d;--tile-hue:90";
        word.dataset.tone = "light";
        word.dataset.hint = "";
        flag.style.transform = `translateY(${clamp(goal, 26, foot + 6).toFixed(1)}px)`;
        root.toggleAttribute("data-hint", true);
        hinting = setTimeout(() => root.removeAttribute("data-hint"), HINT);
    }
    function meet() {
        met = true;
        clearTimeout(hinting);
        root.removeAttribute("data-hint");
        try {
            localStorage.setItem(MET, "1");
        } catch {
            // private mode: it says so again next time
        }
    }

    /** the stroke an errand draws: from where to where, from the right edge of the screen */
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

    function rideTo(seconds: number) {
        const to = held?.moved ? held.y : (lying ?? goal);
        // a spring a touch short of critical: it lags, and settles with one small nod. in
        // somebody's hand it keeps up
        const pull = held?.moved ? 900 : 150;
        const drag = held?.moved ? 56 : 21;
        const parts = Math.max(1, Math.ceil(seconds / 0.008));
        const dt = seconds / parts;
        for (let i = 0; i < parts; i++) {
            speed += (pull * (to - at.y) - drag * speed) * dt;
            at.y += speed * dt;
        }
        at.x += (rest - at.x) * (1 - Math.exp(-seconds * 13));
        const lean = held?.moved ? 14 : 26;
        turn += (clamp(speed * 0.035, -lean, lean) - turn) * (1 - Math.exp(-seconds * 12));
    }

    /** the page follows the pen: the stop nearest to it is the one the flag names */
    function riffle(seconds: number) {
        if (!held?.moved) return;
        const to = pageAt(dwell(held.y, spots, foot), spots, places, end, foot);
        held.page += (to - held.page) * (1 - Math.exp(-seconds * 20));
        window.scrollTo({ top: held.page, behavior: "instant" });
        const i = nearest(held.y);
        if (i !== here) navigator.vibrate?.(7);
        mark(i);
        nameIt(i, held.y);
    }
    const nearest = (y: number) => spots.reduce((best, spot, i) => (Math.abs(spot - y) < Math.abs(spots[best] - y) ? i : best), 0);

    /** the flag: a stop's name in its own colours, at `y` */
    function nameIt(i: number, y: number) {
        if (!word || !flag) return;
        if (flag.dataset.stop !== String(i)) {
            flag.dataset.stop = String(i);
            word.textContent = links[i].textContent;
            word.style.cssText = links[i].style.cssText;
            word.dataset.tone = links[i].dataset.tone;
            delete word.dataset.hint;
        }
        flag.style.transform = `translateY(${clamp(y, 26, foot + 6).toFixed(1)}px)`;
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

    function place() {
        if (!pen || !handle) return;
        pen.style.transform = `translate(${at.x.toFixed(1)}px, ${at.y.toFixed(1)}px)`;
        // on an errand the pen is away, and where it belongs stays the place to press
        handle.style.transform = `translateY(${(errands.length ? goal : at.y).toFixed(1)}px)`;
    }

    function draw(now: number) {
        frame = 0;
        const seconds = clamp((now - last) / 1000, 0.001, 0.05);
        last = now;
        // asked for only on an errand: reading a box makes the browser lay the page out again
        while (errands.length && !runErrand(errands[0], now, root.getBoundingClientRect())) {
            errands.shift();
            left_from = { ...at };
        }
        const busy = errands.length > 0;
        if (!busy) rideTo(seconds);
        riffle(seconds);
        place();
        if (shape) shape.style.transform = `rotate(${turn.toFixed(1)}deg)`;
        const to = lying ?? goal;
        const restless = busy || held?.moved || Math.abs(to - at.y) > 0.3 || Math.abs(speed) > 2 || Math.abs(turn) > 0.4 || Math.abs(at.x - rest) > 0.5;
        if (on && restless) next();
    }
    function next() {
        if (frame || !on || still) return;
        // after a rest the clock starts again from now, not from the last frame drawn
        if (performance.now() - last > 100) last = performance.now() - 16;
        frame = requestAnimationFrame(draw);
    }

    /** put everything where it belongs in one go, for somebody who asked for less motion */
    function settle() {
        at = { x: rest, y: held?.moved ? held.y : (lying ?? goal) };
        place();
        riffle(1);
    }

    /** the pen has somewhere to be, `reach` px away: when it gets there, and when it's done */
    function setOff(node: Element, how: Errand["how"], reach: number, takes: number): Errand {
        const now = performance.now();
        const before = errands.at(-1);
        const from = before ? before.done : now;
        const there = from + (before && how !== "sign" ? 210 : clamp(260 + reach * 0.16, 300, 560));
        if (!before) left_from = { ...at };
        const errand = { node, how, from, there, done: there + takes };
        errands.push(errand);
        return errand;
    }

    /** off to a stop from the outline, the strip or the end of a drag */
    function pick(i: number) {
        const y = goTo(links[i].dataset.stop ?? "");
        if (y === null) return;
        picked = { i, y, there: false };
        read();
        next();
    }

    function onScroll() {
        const now = performance.now();
        const dy = window.scrollY - lastTop;
        const took = Math.max(8, now - lastScroll);
        pace = took > 200 ? 0 : pace * 0.6 + (Math.abs(dy) / took) * 0.4;
        lastTop = window.scrollY;
        lastScroll = now;
        read();
        if (!on) return;
        wake();
        if (still) return settle();
        next();
    }

    /* ───── the pen in somebody's hand ───── */

    function onDown(event: PointerEvent) {
        if (event.button) return;
        meet();
        if (lying !== null) return;
        handle?.setPointerCapture(event.pointerId);
        dragged = false;
        held = { off: at.y - event.clientY, from: event.clientY, y: at.y, page: window.scrollY, moved: false };
    }
    function onDrag(event: PointerEvent) {
        if (!held) return;
        if (!held.moved && Math.abs(event.clientY - held.from) < SLIP) return;
        if (!held.moved) {
            held.moved = true;
            dragged = true;
            picked = null;
            errands = [];
            held.page = window.scrollY;
            root.toggleAttribute("data-held", true);
            wake();
        }
        held.y = clamp(event.clientY + held.off, spots[0], foot);
        if (still) settle();
        else next();
    }
    function onUp() {
        if (!held) return;
        const { moved, y } = held;
        held = null;
        if (!moved) return;
        root.removeAttribute("data-held");
        // it lands on what the flag said
        pick(nearest(y));
    }
    function onClick(event: MouseEvent) {
        if (!dragged) return;
        dragged = false;
        event.stopImmediatePropagation();
        event.preventDefault();
    }
    function onPick(event: MouseEvent) {
        const i = links.indexOf((event.target as Element).closest("a") as HTMLAnchorElement);
        if (i < 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
        event.preventDefault();
        pick(i);
    }

    /* ───── a mouse resting on the edge: the beads come out and say who they are ───── */

    function onOver(event: PointerEvent) {
        if (event.pointerType === "touch") return;
        const i = nearest(event.clientY);
        root.toggleAttribute("data-over", true);
        wake();
        beads.forEach((bead, n) => bead.toggleAttribute("data-aimed", n === i));
        nameIt(i, spots[i]);
    }
    function onOut() {
        root.removeAttribute("data-over");
        for (const bead of beads) bead.removeAttribute("data-aimed");
    }
    function onStrip(event: MouseEvent) {
        pick(nearest(event.clientY));
    }

    /** headings that just came in: the pen goes over to them in reading order */
    function send(nodes: HTMLElement[]) {
        if (still || !on || held || lying !== null || pace > FLUNG || document.hidden) return;
        const box = root.getBoundingClientRect();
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
    arrivals.observe(main, { subtree: true, attributes: true, attributeFilter: ["data-arrival"] });

    // my name is written the first time the foot of the page is reached, once
    const seen = new IntersectionObserver(
        ([entry]) => {
            if (!entry.isIntersecting || !signed) return;
            seen.disconnect();
            if (!on || document.hidden || lying !== null) return write(1);
            const box = root.getBoundingClientRect();
            const to = signed.getBoundingClientRect();
            setOff(signed, "sign", Math.hypot(to.left - box.left - at.x, to.top - box.top - at.y), 1500);
            next();
        },
        { threshold: 0.9 },
    );
    if (signed && nameLength && !still && signed.getBoundingClientRect().top > window.innerHeight) {
        write(0);
        seen.observe(signed);
    }

    const sizes = new ResizeObserver(measure);
    sizes.observe(main);
    sizes.observe(root);
    const offWay = onWay(measure);
    window.addEventListener("scroll", onScroll, { passive: true });
    root.addEventListener("click", onPick);
    handle.addEventListener("pointerdown", onDown);
    handle.addEventListener("pointermove", onDrag);
    handle.addEventListener("pointerup", onUp);
    handle.addEventListener("pointercancel", onUp);
    handle.addEventListener("click", onClick, { capture: true });
    strip.addEventListener("pointermove", onOver);
    strip.addEventListener("pointerleave", onOut);
    strip.addEventListener("click", onStrip);
    measure();
    if (still) settle();

    return {
        open(yes) {
            const band = links[here]?.getBoundingClientRect();
            lying = yes && band ? band.top + band.height / 2 - root.getBoundingClientRect().top : null;
            if (yes) {
                errands = [];
                meet();
            }
            onOut();
            if (still) settle();
            else next();
        },
        stop() {
            arrivals.disconnect();
            seen.disconnect();
            write(1);
            sizes.disconnect();
            offWay();
            clearTimeout(sleepy);
            clearTimeout(hinting);
            window.removeEventListener("scroll", onScroll);
            root.removeEventListener("click", onPick);
            handle.removeEventListener("pointerdown", onDown);
            handle.removeEventListener("pointermove", onDrag);
            handle.removeEventListener("pointerup", onUp);
            handle.removeEventListener("pointercancel", onUp);
            handle.removeEventListener("click", onClick, { capture: true });
            strip.removeEventListener("pointermove", onOver);
            strip.removeEventListener("pointerleave", onOut);
            strip.removeEventListener("click", onStrip);
            cancelAnimationFrame(frame);
            for (const node of main.querySelectorAll<HTMLElement>("em[data-arrival], .tried")) {
                node.style.removeProperty("--pen-gets-there");
                node.style.removeProperty("--pen-takes");
            }
            for (const name of ["data-on", "data-awake", "data-held", "data-over", "data-hint"]) root.removeAttribute(name);
            for (const node of [pen, shape, handle]) node.removeAttribute("style");
        },
    };
}
