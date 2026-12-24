import { GROUNDS, applyGround, readGround } from "../../lib/grounds";
import { createDeck, createMeter } from "../../lib/red-pen/deck";
import { crossed, inkPath, slashPoints, strikePoints, thin } from "../../lib/red-pen/ink";
import type { Box, Point } from "../../lib/red-pen/ink";
import { AGENTS, CALM, MOODS, PEN, PHRASES, STET, STET_AGAIN } from "../../lib/red-pen/lines";
import type { AgentName, Answer, DraftLine, Line, Mood, Phrase, QuestionLine } from "../../lib/red-pen/lines";
import { createString } from "./string";

/*
 * the red pen act itself. my words are set double-spaced, like a manuscript sent
 * out for marking, and four scripted agents write between the lines. there is one
 * pen. i go round with it, striking what they write and writing why; a visitor can
 * take it and draw through anything, my own words included, and those i put back.
 * now and then an agent gets stuck, and its question slides in over the margin.
 *
 * react renders the screen once, with my real words in it; from then on this
 * driver owns everything that moves. a draft is always laid over the sheet, never
 * into my text, so nothing of mine can move. it puts back exactly what it found when
 * it stops, and every wait in it goes through one clock that pauses while the screen
 * is out of sight. the rules it plays by are in src/lib/red-pen, where the tests are
 */

type Stopped = { stopped: true };
const STOPPED: Stopped = { stopped: true };

/** who is holding the pen, and so who struck something */
type Hand = "mike" | "you";

type Caret = { el: HTMLElement; target: (() => Box | null) | null; travelling: boolean };

type Agent = {
    name: AgentName;
    ink: number;
    index: number;
    caret: Caret;
    busy: boolean;
    asking: boolean;
    /** what a visitor's wrong answer told it to do, ahead of everything else */
    orders: DraftLine[];
};

/** one draft on the sheet, from its first letter until its row is needed again */
type Mark = {
    line: DraftLine;
    row: string;
    el: HTMLElement;
    draft: HTMLElement;
    ruling: HTMLElement;
    state: "writing" | "waiting" | "struck";
    since: number;
    /** struck: nobody else may strike it */
    over: boolean;
    /** the strokes across it, and whether they were drawn by hand in the sheet's own coordinates */
    inks: SVGSVGElement[];
    byHand: boolean;
    /** a visitor's wrong answer: i rule on this one whoever has the pen */
    mine: boolean;
    done: () => void;
    finished: Promise<void>;
};

type Ask = {
    line: QuestionLine;
    agent: Agent;
    answers: ReadonlyArray<Answer>;
    chips: HTMLButtonElement[];
    over: boolean;
    done: () => void;
    finished: Promise<void>;
};

type Unit = { cost: number; add: (into: HTMLElement) => void };

const RESET_SECONDS = 7;
/** a struck draft keeps its row at least this long, so its ruling can be read */
const KEEP_MS = 5200;
/** how long a draft stands before i get to it: a visitor's chance to be first */
const HEAD_START_MS = 1500;
/** how long a question waits for a visitor */
const ASK_MS = 13_000;
/** how long the pen lies still before i take it back */
const IDLE_MS = 9000;

const rand = (a: number, b: number) => a + Math.random() * (b - a);
const SVG = "http://www.w3.org/2000/svg";

function el<K extends keyof HTMLElementTagNameMap>(tag: K, className?: string, text?: string): HTMLElementTagNameMap[K] {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
}

function deferred(): { finished: Promise<void>; done: () => void } {
    let done: () => void = () => {};
    const finished = new Promise<void>((resolve) => {
        done = resolve;
    });
    return { finished, done };
}

/** typed text arrives a few characters at a time, the way a model streams */
function textUnits(text: string): Unit[] {
    const out: Unit[] = [];
    const chars = Array.from(text);
    let i = 0;
    while (i < chars.length) {
        const n = 1 + Math.floor(Math.random() * 4);
        const piece = chars.slice(i, i + n).join("");
        out.push({ cost: piece.length, add: (into) => into.appendChild(document.createTextNode(piece)) });
        i += n;
    }
    return out;
}

function barsUnits(): Unit[] {
    const units: Unit[] = [];
    const rows: Array<[string, number]> = [
        ["react", 9],
        ["typescript", 8],
        ["synergy", 10],
    ];
    for (const [word, filled] of rows) {
        let track: HTMLElement | null = null;
        units.push({
            cost: word.length,
            add: (into) => {
                const row = el("span", "rp-bar-row", word);
                track = el("span", "rp-bar-track");
                row.appendChild(track);
                into.appendChild(row);
            },
        });
        for (let i = 0; i < 10; i++)
            units.push({ cost: 0.5, add: () => track?.appendChild(el("span", i < filled ? "rp-sq" : "rp-sq rp-sq-off")) });
    }
    return units;
}

const unitsFor = (line: DraftLine): Unit[] => (line.act === "bars" ? barsUnits() : textUnits(line.draft));

/**
 * start the act on a rendered first screen. `reduce` is the visitor's
 * reduced-motion setting: with it nothing runs by itself, and the screen is a
 * marked-up proof whose pen and questions still work. returns the way to stop and
 * put the screen back
 */
export function startScene(root: HTMLElement, lines: ReadonlyArray<Line>, reduce: boolean): () => void {
    const part = <T extends Element = HTMLElement>(name: string): T => {
        const node = root.querySelector<T>(`[data-rp="${name}"]`);
        if (!node) throw new Error(`red pen: the first screen has no ${name}`);
        return node;
    };

    const sheet = part("sheet");
    const marksLayer = part("marks");
    const caretLayer = part("carets");
    const headline = part("headline");
    const lede = part("lede");
    const stop = part("stop");
    const closer = part("closer");
    const sora = part("sora");
    const rooms = { above: part("above"), under: part("under"), below: part("below") };
    const mikeEl = part("mike");
    const mikeFlag = part("mike-flag");
    const askEl = part("ask");
    const calm = part("calm");
    const calmTake = part("calm-take");
    const visitor = part("visitor");
    const narrow = window.matchMedia("(max-width: 899px)");
    const take = part<HTMLButtonElement>("take");
    const takeLabel = part("take-label");
    const strike = part<HTMLButtonElement>("strike");
    const hint = part("hint");
    const ruled = part("ruled");
    const meterNum = part("meter-num");
    const meterFill = part("meter-fill");
    const meterTake = part("meter-take");
    const moods = new Map<AgentName, HTMLElement>();
    for (const { name } of AGENTS) {
        const node = root.querySelector<HTMLElement>(`[data-mood="${name}"]`);
        if (node) moods.set(name, node);
    }
    const phrases = new Map<Phrase, HTMLElement>();
    for (const phrase of PHRASES) {
        const node = root.querySelector<HTMLElement>(`[data-at="${phrase}"]`);
        if (node) phrases.set(phrase, node);
    }
    const caps = Array.from(headline.querySelectorAll<HTMLElement>("[data-low]"));

    // what the screen said before the act, so stopping puts it back
    const before = new Map<HTMLElement, string>();
    for (const node of [calmTake, takeLabel, hint, ruled, meterNum, meterTake, mikeFlag, ...moods.values()])
        before.set(node, node.innerHTML);

    /* ───── the clock: every wait goes through it, it pauses off screen, and it ends with the scene ───── */

    let dead = false;
    let offscreen = false;
    let paused = false;
    /** time on screen, in ms: what every "how long ago" in here is counted in */
    let clock = 0;
    let clockRead = performance.now();
    const readClock = () => {
        const now = performance.now();
        if (!paused) clock += Math.min(now - clockRead, 1000);
        clockRead = now;
        return clock;
    };
    /** the first screen has been scrolled past */
    let onGone = () => {};
    const timers = new Set<ReturnType<typeof setTimeout>>();
    const cleanups: Array<() => void> = [];
    const listen = <T extends Event>(target: EventTarget, type: string, fn: (e: T) => void, options?: AddEventListenerOptions) => {
        target.addEventListener(type, fn as EventListener, options);
        cleanups.push(() => target.removeEventListener(type, fn as EventListener, options));
    };
    const refreshPause = () => {
        readClock();
        paused = offscreen || document.hidden;
    };
    listen(document, "visibilitychange", refreshPause);
    if ("IntersectionObserver" in window) {
        const io = new IntersectionObserver((entries) => {
            offscreen = !entries[entries.length - 1].isIntersecting;
            refreshPause();
            if (offscreen) onGone();
        });
        io.observe(root);
        cleanups.push(() => io.disconnect());
    }
    refreshPause();

    const later = (fn: () => void, ms: number) => {
        const id = setTimeout(() => {
            timers.delete(id);
            if (!dead) fn();
        }, ms);
        timers.add(id);
    };

    /**
     * wait `ms` of time on screen; rejects when the scene has been stopped. with
     * reduced motion a wait is skipped, unless it is there for somebody to `read`
     */
    function sleep(ms: number, read = false): Promise<void> {
        return new Promise((resolve, reject) => {
            let left = reduce && !read ? 0 : ms;
            let last = performance.now();
            const tick = () => {
                if (dead) return reject(STOPPED);
                const now = performance.now();
                if (!paused) left -= Math.min(now - last, 120);
                last = now;
                if (left <= 0) resolve();
                else later(tick, Math.max(16, Math.min(left, 60)));
            };
            tick();
        });
    }
    /** let a promise end with the scene; anything else it throws is a real error */
    const quiet = (promise: Promise<unknown>) => {
        promise.catch((err: unknown) => {
            if (err !== STOPPED) throw err;
        });
    };

    /** the next frames, for drawing a stroke */
    const frames = new Set<number>();
    cleanups.push(() => {
        for (const id of frames) cancelAnimationFrame(id);
    });
    function onFrames(ms: number, draw: (t: number) => void): Promise<void> {
        if (reduce) {
            draw(1);
            return Promise.resolve();
        }
        return new Promise((resolve, reject) => {
            const from = performance.now();
            const step = () => {
                const id = requestAnimationFrame((now) => {
                    frames.delete(id);
                    if (dead) return reject(STOPPED);
                    const t = Math.min(1, Math.max(0, (now - from) / ms));
                    draw(t);
                    if (t < 1) step();
                    else resolve();
                });
                frames.add(id);
            };
            step();
        });
    }

    /* ───── measuring: everything is placed on the sheet, in the sheet's own pixels ───── */

    const boxOf = (node: Element, within: Element = sheet): Box => {
        const frame = within.getBoundingClientRect();
        const rects = node.getClientRects();
        const r = rects[0] ?? node.getBoundingClientRect();
        return { left: r.left - frame.left, top: r.top - frame.top, width: r.width, height: r.height };
    };
    const pointOf = (e: PointerEvent): Point => {
        const frame = sheet.getBoundingClientRect();
        return { x: e.clientX - frame.left, y: e.clientY - frame.top };
    };

    function newInk(into: Element, className = ""): SVGSVGElement {
        const svg = document.createElementNS(SVG, "svg");
        svg.setAttribute("class", `rp-ink ${className}`.trim());
        svg.appendChild(document.createElementNS(SVG, "path"));
        into.appendChild(svg);
        return svg;
    }
    const drawInk = (svg: SVGSVGElement, points: ReadonlyArray<Point>, width: number) =>
        svg.firstElementChild?.setAttribute("d", inkPath(points, width));
    /** ink that did not count, or was taken back, dries up */
    function dryUp(node: Element) {
        node.classList.add("is-gone");
        later(() => node.remove(), reduce ? 0 : 420);
    }

    /* ───── carets: one per agent, and me with the pen ───── */

    const carets: Caret[] = [];
    function makeCaret(name: string, ink: number): Caret {
        const node = el("div", "rp-caret");
        node.dataset.ink = String(ink);
        node.appendChild(el("span", "rp-flag", name));
        caretLayer.appendChild(node);
        const caret: Caret = { el: node, target: null, travelling: false };
        carets.push(caret);
        return caret;
    }
    /** the end of whatever a caret is writing */
    const endOf = (node: HTMLElement) => (): Box | null => {
        if (!node.isConnected) return null;
        const frame = root.getBoundingClientRect();
        const rects = node.getClientRects();
        const r = rects[rects.length - 1] ?? node.getBoundingClientRect();
        return { left: r.right - frame.left, top: r.top - frame.top, width: 0, height: r.height };
    };
    const flips = (x: number, room: number) => x > root.clientWidth - room;
    function placeCaret(caret: Caret, glide: boolean) {
        const box = caret.target?.();
        if (!box) return;
        const x = Math.round(box.left);
        caret.el.classList.toggle("is-gliding", glide);
        caret.el.classList.toggle("is-flipped", flips(x, 112));
        caret.el.style.setProperty("--h", `${Math.round(box.height)}px`);
        caret.el.style.transform = `translate(${x}px,${Math.round(box.top)}px)`;
        caret.el.classList.add("is-on");
    }
    async function travel(caret: Caret, target: () => Box | null) {
        caret.target = target;
        caret.travelling = true;
        // the first time there is nowhere to come from, so it just appears where it is needed
        placeCaret(caret, caret.el.style.transform !== "");
        try {
            await sleep(420);
        } finally {
            caret.travelling = false;
        }
        placeCaret(caret, false);
    }

    /** the point of my pen, in the first screen's own pixels */
    let penAt: Point = { x: 0, y: 0 };
    function pointPen(x: number, y: number, glide: boolean) {
        penAt = { x, y };
        mikeEl.classList.toggle("is-gliding", glide);
        mikeEl.classList.toggle("is-flipped", flips(x, 260));
        mikeEl.style.setProperty("--pen-x", `${Math.round(x)}px`);
        mikeEl.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`;
    }
    const sheetOnRoot = (): Point => {
        const a = root.getBoundingClientRect();
        const b = sheet.getBoundingClientRect();
        return { x: b.left - a.left, y: b.top - a.top };
    };
    async function movePen(x: number, y: number) {
        const far = Math.hypot(x - penAt.x, y - penAt.y);
        mikeEl.classList.remove("is-home");
        if (far < 6) return;
        const ms = Math.min(560, 260 + far * 0.35);
        mikeEl.style.setProperty("--glide", `${Math.round(ms)}ms`);
        pointPen(x, y, true);
        await sleep(ms + 30);
    }
    /** where i rest: under the full stop of the headline, clear of the words */
    const home = (): Point => {
        const a = sheetOnRoot();
        const b = boxOf(stop);
        return { x: a.x + b.left + b.width * 0.5, y: a.y + b.top + b.height * 0.86 };
    };
    /** at rest my name shows; on the move it would only sit on my words */
    async function goHome() {
        const at = home();
        await movePen(at.x, at.y);
        mikeEl.classList.add("is-home");
    }
    function startHome() {
        const at = home();
        pointPen(at.x, at.y, false);
        mikeEl.classList.add("is-home");
    }

    /** everything i do, one thing at a time, in the order it came up */
    let turn: Promise<unknown> = Promise.resolve();
    function mikeDoes(job: () => Promise<void>): Promise<void> {
        const next = turn.then(job);
        turn = next.catch(() => {});
        return next;
    }
    async function say(words: string, ms: number) {
        mikeFlag.textContent = words;
        mikeEl.classList.add("is-saying");
        try {
            await sleep(ms, true);
        } finally {
            mikeFlag.textContent = "mike";
            mikeEl.classList.remove("is-saying");
        }
    }

    /* ───── the room's state ───── */

    const drafts = createDeck(lines.filter((line) => line.kind === "draft"));
    const questions = createDeck(lines.filter((line) => line.kind === "question"));
    const agents: Agent[] = [];
    const rows = new Map<string, Mark>();
    let pen: Hand = "mike";
    let writing = 0;
    let asked: Ask | null = null;
    let due: Ask | null = null;

    const live = () => [...rows.values()].filter((m) => !m.over);
    const waiting = () => live().filter((m) => m.state === "waiting");

    const moodTurn = new Map<string, number>();
    function setMood(agent: Agent, mood: Mood) {
        const node = moods.get(agent.name);
        if (!node) return;
        const key = `${agent.name} ${mood}`;
        const n = moodTurn.get(key) ?? 0;
        moodTurn.set(key, n + 1);
        node.textContent = MOODS[agent.name][mood][n % 2];
    }

    let calmTurn = 0;
    function renderCalm() {
        const words = CALM[calmTurn % CALM.length];
        calmTake.textContent = words;
    }

    /** the record, for a reader who can't see the sheet: the last few, newest first */
    let recorded = 0;
    function record(what: string, verdict: string, by: Hand) {
        if (!recorded) ruled.replaceChildren();
        recorded += 1;
        const li = el("li");
        li.append(el("s", undefined, what), ` ${verdict}`, by === "you" ? " (you)" : "");
        ruled.prepend(li);
        while (ruled.children.length > 6) ruled.lastElementChild?.remove();
    }

    /* the meter: the block drains as they type, and it does not care who is mid-word */
    const meter = createMeter(AGENTS.length);
    function renderMeter(seconds?: number) {
        const percent = Math.round(meter.left());
        meterFill.style.transform = `scaleX(${meter.limited() ? 1 : meter.left() / 100})`;
        meterNum.textContent = meter.limited() ? "limit" : `${percent}%`;
        if (meter.limited()) {
            meterTake.replaceChildren(
                el("em", undefined, "limit reached."),
                ` everyone stopped mid-word. it resets in ${seconds ?? RESET_SECONDS} (five hours, sped up).`,
            );
            return;
        }
        const top = meter.hungriest();
        if (top) meterTake.replaceChildren(el("em", undefined, AGENTS[top.agent].name), ` ate the most of it: ${top.share}%.`);
        else meterTake.textContent = "a full block. nobody has typed anything yet.";
    }
    async function hitLimit() {
        root.classList.add("is-limited");
        for (const agent of agents) setMood(agent, "broke");
        for (let s = RESET_SECONDS; s > 0; s--) {
            renderMeter(s);
            await sleep(1000);
        }
        // a new block starts on a clean sheet
        for (const mark of [...rows.values()]) if (mark.state === "struck") clear(mark);
        meter.reset();
        root.classList.remove("is-limited");
        for (const agent of agents) setMood(agent, agent.busy ? "typing" : "idle");
        renderMeter();
    }
    function spend(agent: Agent, count: number) {
        if (meter.limited()) return;
        if (meter.spend(agent.index, count)) quiet(hitLimit());
        else renderMeter();
    }

    /* ───── what a ruling can set off on the page ───── */

    function showSora() {
        if (sora.dataset.shown === "true") return;
        sora.dataset.shown = "true";
        if (!reduce) sora.classList.add("is-arriving");
    }
    function keepCloser() {
        closer.classList.add("is-kept");
        quiet(sleep(2600).then(() => closer.classList.remove("is-kept")));
    }

    /* ───── a draft's life: written, standing, struck, and gone when its row is needed ───── */

    /** the row a line would take. my paragraph wraps differently on every screen, so its rows are found, not listed */
    function rowOf(line: DraftLine): string {
        if (line.at === "above" || line.at === "below") return line.at;
        if (line.at === "make" || line.at === "stuff") return "under";
        const node = phrases.get(line.at);
        return node ? `lede ${Math.round(boxOf(node).top)}` : "nowhere";
    }

    function buildMark(line: DraftLine): Pick<Mark, "el" | "draft" | "ruling"> {
        const node = el("div", `rp-mark rp-mark-${rowOf(line).split(" ")[0]}`);
        const draft = el("span", `rp-draft rp-d-${line.act === "bars" ? "bars" : (line.look ?? "text")}`);
        const ruling = el("span", "rp-ruling");
        // a zero-width space, so an empty draft already has a line box for the caret to find
        draft.appendChild(document.createTextNode("​"));
        node.append(draft, ruling);
        return { el: node, draft, ruling };
    }

    /** how wide a line is, struck and ruled on. measured once per width of the page */
    const sizes = new Map<DraftLine, { width: number; draft: number; height: number }>();
    function sizeOf(line: DraftLine) {
        const known = sizes.get(line);
        if (known) return known;
        const probe = buildMark(line);
        probe.el.classList.add("is-probe");
        for (const unit of unitsFor(line)) unit.add(probe.draft);
        probe.ruling.textContent = line.ruling;
        marksLayer.appendChild(probe.el);
        const box = probe.el.getBoundingClientRect();
        const size = { width: box.width, height: box.height, draft: probe.draft.getBoundingClientRect().width };
        probe.el.remove();
        sizes.set(line, size);
        return size;
    }
    const roomWidth = () => boxOf(rooms.above).width;

    /** a pair too wide for this screen sits out; over and under my words a ruling may drop to its own line */
    function holds(line: DraftLine): boolean {
        // a phone has the visitor's question where a wide screen has room under the paragraph
        if (narrow.matches && rowOf(line) === "below") return false;
        const { width, draft } = sizeOf(line);
        const room = roomWidth();
        return rowOf(line).startsWith("lede") ? width <= room : draft <= room;
    }
    function free(row: string, age = KEEP_MS): boolean {
        const mark = rows.get(row);
        return !mark || (mark.state === "struck" && readClock() - mark.since > age);
    }

    function placeMark(mark: Mark) {
        const { line } = mark;
        const { width, height } = sizeOf(line);
        const room = boxOf(rooms.above);
        let left = room.left;
        let top: number;
        if (mark.row === "above" || mark.row === "below") {
            top = boxOf(rooms[mark.row]).top;
        } else {
            const phrase = phrases.get(line.at as Phrase);
            const at = phrase ? boxOf(phrase) : room;
            if (!line.act) left = Math.max(room.left, Math.min(at.left, room.left + room.width - width));
            // over a phrase in the paragraph a draft sits just clear of its tall letters
            top = mark.row === "under" ? boxOf(rooms.under).top : at.top + at.height * 0.04 - height;
        }
        mark.el.style.transform = `translate(${Math.round(left)}px,${Math.round(top)}px)`;
    }

    function clear(mark: Mark) {
        if (rows.get(mark.row) === mark) rows.delete(mark.row);
        for (const ink of mark.inks) if (ink.parentElement !== mark.el) dryUp(ink);
        dryUp(mark.el);
    }

    function newMark(line: DraftLine, agent: Agent, mine: boolean): Mark {
        const row = rowOf(line);
        const old = rows.get(row);
        if (old) clear(old);
        const mark: Mark = { line, row, ...buildMark(line), state: "writing", since: readClock(), over: false, inks: [], byHand: false, mine, ...deferred() };
        mark.el.dataset.ink = String(agent.ink);
        marksLayer.appendChild(mark.el);
        rows.set(row, mark);
        placeMark(mark);
        return mark;
    }

    /** the phrase a draft is about gets a dotted line in the agent's ink while the draft stands */
    function pointAt(mark: Mark, agent: Agent) {
        const phrase = phrases.get(mark.line.at as Phrase);
        if (!phrase || mark.line.act) return;
        phrase.dataset.ink = String(agent.ink);
        phrase.classList.add("is-aimed");
        void mark.finished.then(() => {
            if (dead) return;
            phrase.classList.remove("is-aimed");
            delete phrase.dataset.ink;
        });
    }

    function setCap(cap: HTMLElement, up: boolean, ink?: number) {
        cap.textContent = (up ? cap.dataset.up : cap.dataset.low) ?? "";
        cap.classList.toggle("is-up", up);
        if (up && ink !== undefined) cap.dataset.ink = String(ink);
        else delete cap.dataset.ink;
    }

    /** what has to be crossed to strike a draft: its words, or my headline when that is what it changed */
    const targetOf = (mark: Mark): Box => boxOf(mark.line.act === "caps" ? headline : mark.draft);
    const strokeFor = (height: number) => Math.min(17, Math.max(2.6, height * 0.13));

    /** draw a stroke at the speed of a hand; my pen goes with it when i am the one holding it */
    async function drawStroke(ink: SVGSVGElement, points: Point[], width: number, origin: Point | null, ms: number) {
        await onFrames(ms, (t) => {
            const eased = 1 - (1 - t) * (1 - t);
            const upTo = Math.max(2, Math.ceil(points.length * eased));
            const drawn = points.slice(0, upTo);
            drawInk(ink, drawn, width);
            const tip = drawn[drawn.length - 1];
            if (origin) pointPen(origin.x + tip.x, origin.y + tip.y, false);
        });
    }

    /** strike a draft and write the ruling beside it. `ink` is the visitor's own stroke, when they drew one */
    async function rule(mark: Mark, by: Hand, ink?: SVGSVGElement) {
        if (mark.over) return;
        mark.over = true;
        const { line } = mark;
        const withPen = by === "mike" && pen === "mike" && !reduce;
        const base = sheetOnRoot();
        // whoever wrote it steps back: the ink is the thing to look at
        carets.find((c) => c.el.dataset.ink === mark.el.dataset.ink)?.el.classList.remove("is-on");
        if (ink) {
            mark.inks.push(ink);
            mark.byHand = true;
        }
        try {
            if (line.act === "caps") {
                for (const cap of caps) {
                    if (!cap.classList.contains("is-up")) continue;
                    const box = boxOf(cap);
                    const slash = newInk(marksLayer);
                    const points = slashPoints(box);
                    if (withPen) await movePen(base.x + points[0].x, base.y + points[0].y);
                    await drawStroke(slash, points, strokeFor(box.height) * 1.1, withPen ? base : null, 170);
                    setCap(cap, false);
                    dryUp(slash);
                }
                if (ink) dryUp(ink);
                // my headline is itself again, so what it was made to say goes on the record under it
                mark.draft.textContent = line.draft;
            }
            if (!ink || line.act === "caps") {
                const box = boxOf(mark.draft, mark.el);
                const place = boxOf(mark.el);
                const points = strikePoints(box);
                const own = newInk(mark.el);
                mark.inks.push(own);
                const origin = { x: base.x + place.left, y: base.y + place.top };
                if (withPen) await movePen(origin.x + points[0].x, origin.y + points[0].y);
                await drawStroke(own, points, strokeFor(box.height), withPen ? origin : null, Math.min(460, 220 + box.width * 0.5));
            }
            mark.el.classList.add("is-struck");
            await sleep(140);
            const chars = Array.from(line.ruling);
            const step = reduce ? chars.length : 2;
            for (let i = 0; i < chars.length; i += step) {
                mark.ruling.textContent = chars.slice(0, i + step).join("");
                if (withPen) {
                    const end = endOf(mark.ruling)();
                    if (end) pointPen(end.left + 3, end.top + end.height * 0.72, false);
                }
                await sleep(38);
            }
            record(line.draft, line.ruling, by);
            if (line.then === "dog") showSora();
        } finally {
            mark.state = "struck";
            mark.since = readClock();
            mark.done();
        }
    }

    /* ───── the agents ───── */

    /** how much goes on at once: enough to look busy, little enough to follow */
    const mostWriting = () => (pen === "you" ? 3 : window.innerWidth < 900 ? 1 : 2);
    const mostStanding = () => (window.innerWidth < 900 ? 3 : 4);

    function takeDraft(agent: Agent): DraftLine | null {
        if (meter.limited() || writing >= mostWriting() || live().length >= mostStanding()) return null;
        const line = drafts.take(
            (l) => l.kind === "draft" && (!l.agent || l.agent === agent.name) && free(rowOf(l)) && holds(l),
        );
        return line?.kind === "draft" ? line : null;
    }

    async function write(mark: Mark, agent: Agent) {
        setMood(agent, "typing");
        const { line } = mark;
        const units = line.act === "caps" ? [] : unitsFor(line);
        pointAt(mark, agent);
        await travel(agent.caret, line.act === "caps" ? endOf(caps[0]) : endOf(mark.draft));
        for (const unit of units) {
            while (meter.limited()) await sleep(160);
            if (mark.over) return;
            unit.add(mark.draft);
            spend(agent, unit.cost);
            placeCaret(agent.caret, false);
            await sleep(rand(45, 115));
        }
        if (line.act !== "caps") return;
        for (const cap of caps) {
            if (mark.over) return;
            await travel(agent.caret, endOf(cap));
            while (meter.limited()) await sleep(160);
            if (mark.over) return;
            setCap(cap, true, agent.ink);
            spend(agent, 5);
            placeCaret(agent.caret, false);
            await sleep(180);
        }
    }

    async function agentLoop(agent: Agent, delay: number) {
        await sleep(delay);
        for (;;) {
            const order = agent.orders.shift();
            if (order) {
                // a visitor asked for this one: it goes up as soon as nothing unread is in its place
                while (!free(rowOf(order), 0)) await sleep(120);
            }
            const line = order ?? (agent.asking ? null : takeDraft(agent));
            if (!line) {
                await sleep(260);
                continue;
            }
            agent.busy = true;
            writing += 1;
            const mark = newMark(line, agent, Boolean(order));
            try {
                await write(mark, agent);
            } finally {
                writing -= 1;
            }
            if (!mark.over) {
                mark.state = "waiting";
                mark.since = readClock();
                setMood(agent, "waiting");
            }
            await mark.finished;
            if (dead) return;
            agent.caret.target = null;
            agent.caret.el.classList.remove("is-on");
            agent.busy = false;
            setMood(agent, "struck");
            await sleep(rand(1600, 3000));
            if (!agent.asking && !agent.orders.length) setMood(agent, "idle");
            await sleep(rand(300, 1600));
        }
    }

    /* ───── me ───── */

    async function mikeLoop() {
        let idle = 0;
        for (;;) {
            if (due && !due.over && pen === "mike") {
                const question = due;
                await mikeDoes(() => answerMyself(question));
                due = null;
                continue;
            }
            const mark = waiting().find((m) => pen === "mike" || m.mine);
            if (!mark) {
                if (pen === "you" && readClock() - lastTouch > IDLE_MS && !holdsPen()) givePenBack();
                idle += 140;
                if (idle >= 1500 && idle < 1640 && pen === "mike") await mikeDoes(goHome);
                await sleep(140);
                continue;
            }
            idle = 0;
            const age = readClock() - mark.since;
            if (age < HEAD_START_MS) {
                await sleep(Math.min(200, HEAD_START_MS - age));
                continue;
            }
            await mikeDoes(() => rule(mark, "mike"));
            await sleep(650);
        }
    }

    /* ───── the pen changing hands ───── */

    let lastTouch = 0;
    let struckByYou = 0;
    let backTurn = 0;
    let haveTurn = 0;
    /** a keyboard standing on the pen's own button keeps the pen */
    const holdsPen = () => document.activeElement === strike && strike.matches(":focus-visible") && readClock() - lastTouch < IDLE_MS * 5;

    function takePen() {
        lastTouch = readClock();
        if (pen === "you") return;
        pen = "you";
        struckByYou = 0;
        root.classList.add("has-pen");
        take.setAttribute("aria-pressed", "true");
        takeLabel.textContent = PEN.giveBack;
        const words = PEN.have[haveTurn++ % PEN.have.length];
        quiet(
            mikeDoes(async () => {
                await goHome();
                if (pen === "you") await say(words, 1700);
            }),
        );
    }
    function givePenBack() {
        if (pen === "mike") return;
        pen = "mike";
        if (document.activeElement === strike) take.focus({ preventScroll: true });
        root.classList.remove("has-pen");
        take.setAttribute("aria-pressed", "false");
        takeLabel.textContent = PEN.take;
        const words = struckByYou ? PEN.back[backTurn++ % PEN.back.length].replace("{n}", String(struckByYou)) : PEN.none;
        quiet(mikeDoes(() => say(words, 2200)));
    }
    listen(take, "click", () => (pen === "you" ? givePenBack() : takePen()));
    listen<KeyboardEvent>(document, "keydown", (e) => {
        if (e.key === "Escape" && pen === "you") givePenBack();
    });

    function strikeByYou(mark: Mark, ink?: SVGSVGElement) {
        takePen();
        struckByYou += 1;
        quiet(rule(mark, "you", ink));
    }

    /* my own words. a visitor can cross them out; i put dots under them, which is how a
       proofreader says "let it stand", and the stroke goes */
    const tries = new Map<Phrase, number>();
    let triesInAll = 0;
    let putting = 0;
    function putBack(phrase: Phrase, ink?: SVGSVGElement) {
        const node = phrases.get(phrase);
        if (!node) return;
        takePen();
        // one at a time is a joke, a queue of them is a lecture
        if (putting > 1) {
            if (ink) dryUp(ink);
            return;
        }
        putting += 1;
        const n = tries.get(phrase) ?? 0;
        tries.set(phrase, n + 1);
        triesInAll += 1;
        const words = n > 1 || triesInAll > 4 ? STET_AGAIN[(triesInAll - 1) % STET_AGAIN.length] : STET[phrase][n];
        quiet(
            mikeDoes(async () => {
                try {
                    const base = sheetOnRoot();
                    const box = boxOf(node);
                    let stroke = ink;
                    if (!stroke) {
                        stroke = newInk(marksLayer);
                        await drawStroke(stroke, strikePoints(box), strokeFor(box.height), null, 260);
                    }
                    await movePen(base.x + box.left + box.width * 0.5, base.y + box.top + box.height * 0.9);
                    node.classList.add("is-stet");
                    dryUp(stroke);
                    await say(words, 1900);
                } finally {
                    if (!dead) node.classList.remove("is-stet");
                    putting -= 1;
                }
            }),
        );
    }

    listen(strike, "click", () => {
        lastTouch = readClock();
        const oldest = live().sort((a, b) => a.since - b.since)[0];
        if (oldest) strikeByYou(oldest);
        else putBack(PHRASES[Math.floor(Math.random() * PHRASES.length)]);
    });

    /* ───── drawing: a press and a drag is ink, a click on a draft strikes it ───── */

    let stroke: { id: number; points: Point[]; ink: SVGSVGElement | null; from: Element } | null = null;
    const inkWidth = () => Math.min(9, Math.max(4.5, sheet.clientWidth / 260));
    const isControl = (node: Element) => Boolean(node.closest("a, button"));

    listen<PointerEvent>(sheet, "pointerdown", (e) => {
        const from = e.target as Element;
        if (e.button !== 0 || isControl(from)) return;
        stroke = { id: e.pointerId, points: [pointOf(e)], ink: null, from };
    });
    // a drag here is ink, not a selection; a double click still selects a word to copy
    listen<MouseEvent>(sheet, "mousedown", (e) => {
        if (e.button === 0 && e.detail < 2 && !isControl(e.target as Element)) e.preventDefault();
    });
    listen<PointerEvent>(sheet, "pointermove", (e) => {
        if (pen === "you") lastTouch = readClock();
        if (!stroke || stroke.id !== e.pointerId) return;
        const at = pointOf(e);
        const first = stroke.points[0];
        if (!stroke.ink) {
            if (Math.hypot(at.x - first.x, at.y - first.y) < 6) return;
            stroke.ink = newInk(marksLayer, "is-wet");
            sheet.setPointerCapture?.(e.pointerId);
            takePen();
        }
        stroke.points.push(at);
        drawInk(stroke.ink, thin(stroke.points), inkWidth());
    });
    const endStroke = (e: PointerEvent, counts: boolean) => {
        if (!stroke || stroke.id !== e.pointerId) return;
        const { points, ink, from } = stroke;
        stroke = null;
        if (!ink) {
            if (!counts) return;
            const mark = live().find((m) => m.draft.contains(from) || (m.line.act === "caps" && headline.contains(from)));
            if (mark) return strikeByYou(mark);
            const phrase = pen === "you" ? PHRASES.find((p) => phrases.get(p)?.contains(from)) : undefined;
            if (phrase) putBack(phrase);
            return;
        }
        ink.classList.remove("is-wet");
        if (!counts) return dryUp(ink);
        const hits = live().filter((m) => crossed(points, targetOf(m)) > 0.3);
        if (hits.length) {
            hits.forEach((mark, i) => strikeByYou(mark, i === 0 ? ink : undefined));
            return;
        }
        const best = PHRASES.map((phrase) => {
            const node = phrases.get(phrase);
            return { phrase, over: node ? crossed(points, boxOf(node), 0) : 0 };
        }).sort((a, b) => b.over - a.over)[0];
        if (best.over > 0.45) putBack(best.phrase, ink);
        else quiet(sleep(900).then(() => dryUp(ink)));
    };
    listen<PointerEvent>(sheet, "pointerup", (e) => endStroke(e, true));
    listen<PointerEvent>(sheet, "pointercancel", (e) => endStroke(e, false));

    /* ───── a question: one at a time, over the whole margin ───── */

    const string = createString(part<SVGSVGElement>("string"), reduce);
    cleanups.push(() => string.stop());

    // the first question is mine, to whoever is reading, and it is up before any script
    // runs. on a wide screen it goes when it is answered, waved away or scrolled past,
    // and only then do the agents start asking me things. on a phone it is the whole
    // margin and stays: what a visitor is about to tap never gets covered
    const visited = deferred();
    let visiting = true;
    function leaveVisitor(by?: "keyboard") {
        if (!visiting || narrow.matches) return;
        visiting = false;
        root.classList.remove("is-visiting");
        calm.inert = false;
        visitor.inert = true;
        string.pluck(-24, 0.6);
        if (by) calmTake.focus({ preventScroll: true });
        visited.done();
    }
    calm.inert = !narrow.matches;
    onGone = () => leaveVisitor();
    listen(part("visitor-no"), "click", () => leaveVisitor("keyboard"));
    for (const go of root.querySelectorAll<HTMLElement>('[data-rp="visitor-go"]')) listen(go, "click", () => later(() => leaveVisitor(), 700));
    later(() => string.pluck(30, 0.36), 700);

    const mineOf = ({ line }: Ask): number =>
        line.mine === "current" ? Math.max(0, GROUNDS.findIndex((g) => g.id === readGround())) : line.mine;

    function openAsk(line: QuestionLine, agent: Agent): Ask {
        const answers = line.answers === "grounds" ? GROUNDS.map((g) => ({ say: g.label })) : line.answers;
        const ask: Ask = { line, agent, answers, chips: [], over: false, ...deferred() };
        const picks = el("div", "rp-picks");
        answers.forEach((one, i) => {
            const chip = el("button", "rp-pick");
            chip.type = "button";
            chip.appendChild(el("span", undefined, one.say));
            chip.addEventListener("click", () => quiet(answer(ask, i, "you")));
            picks.appendChild(chip);
            ask.chips.push(chip);
        });
        askEl.replaceChildren(
            el("p", "rp-ask-who", `${agent.name} needs mike`),
            el("p", "rp-ask-q", line.ask),
            el("p", "rp-ask-why", line.why ?? ""),
            picks,
            el("p", "rp-ask-note", reduce ? "you can answer for me." : "answer for me, or give me a minute."),
        );
        asked = ask;
        askEl.hidden = false;
        renderCalm();
        // one layout read, so the panel starts from outside and slides
        void askEl.offsetWidth;
        root.classList.add("is-asking");
        calm.inert = true;
        // the panel arrives against the string: twice, the way a phone buzzes
        for (const [ms, pull, where] of [[200, 38, 0.36], [560, -30, 0.58]] as const)
            later(() => {
                if (asked === ask) string.pluck(pull, where);
            }, ms);
        return ask;
    }
    async function closeAsk() {
        root.classList.remove("is-asking");
        calm.inert = false;
        asked = null;
        calmTurn += 1;
        renderCalm();
        string.pluck(-18, 0.6);
        await sleep(420);
        askEl.hidden = true;
        askEl.replaceChildren();
    }

    async function answer(ask: Ask, index: number, by: Hand) {
        if (ask.over) return;
        ask.over = true;
        const { line, agent } = ask;
        const picked = ask.answers[index];
        ask.chips.forEach((chip, k) => {
            // the button somebody is standing on stays a button: disabling it would
            // drop a keyboard's focus onto nothing. ask.over already stops a second press
            if (chip === document.activeElement) chip.setAttribute("aria-disabled", "true");
            else chip.disabled = true;
            chip.classList.add(k === index ? "is-picked" : "is-passed");
        });
        record(line.short, `${picked.say}.`, by);
        if (line.then === "dog") showSora();
        if (line.then === "closer") keepCloser();
        // my own answer is "the one it is on", so only a visitor's answer changes the
        // ground: a pick they made in the switcher a moment ago is never written over
        if (line.then === "ground" && by === "you" && GROUNDS[index]) applyGround(GROUNDS[index].id);
        try {
            await sleep(620);
            const held = askEl.contains(document.activeElement);
            const closing = closeAsk();
            // a keyboard that was on the question lands on the margin that now has it behind it
            if (held) calmTake.focus({ preventScroll: true });
            await closing;
            if (picked.draft && picked.ruling)
                agent.orders.push({ kind: "draft", on: true, by: line.by, agent: agent.name, at: "below", look: "plain", draft: picked.draft, ruling: picked.ruling });
        } finally {
            ask.done();
        }
    }
    async function answerMyself(ask: Ask) {
        const over = (index: number): Point => {
            const chip = ask.chips[index].getBoundingClientRect();
            const frame = root.getBoundingClientRect();
            return { x: chip.left - frame.left + chip.width * 0.62, y: chip.top - frame.top + chip.height * 0.6 };
        };
        let pick = mineOf(ask);
        const at = over(pick);
        await movePen(at.x, at.y);
        await sleep(420);
        // the ground may have been changed while i walked over: answer with the one it is on now
        const now = mineOf(ask);
        if (!ask.over && now !== pick) {
            pick = now;
            const again = over(pick);
            await movePen(again.x, again.y);
        }
        // somebody stepped in while i was on the way
        if (ask.over || askEl.contains(document.activeElement)) return;
        await answer(ask, pick, "mike");
    }
    /** somebody is reading it, or holding my pen */
    const held = () => pen === "you" || askEl.contains(document.activeElement) || askEl.matches(":hover");

    async function askLoop() {
        await visited.finished;
        await sleep(9000);
        for (;;) {
            while (meter.limited()) await sleep(300);
            const line = questions.take(() => true);
            if (line?.kind !== "question") {
                await sleep(1500);
                continue;
            }
            const agent = agents.find((a) => a.name === line.agent) ?? agents[0];
            agent.asking = true;
            while (agent.busy) await sleep(200);
            const ask = openAsk(line, agent);
            let waited = 0;
            while (!ask.over) {
                await sleep(200);
                if (!held()) waited += 200;
                if (waited >= ASK_MS && !due) due = ask;
            }
            await ask.finished;
            if (dead) return;
            agent.asking = false;
            await sleep(rand(9000, 14_000));
        }
    }

    /* ───── keeping its place when the page changes shape ───── */

    function placeAll() {
        sizes.clear();
        for (const mark of rows.values()) {
            const row = rowOf(mark.line);
            if (row !== mark.row && !rows.has(row)) {
                rows.delete(mark.row);
                mark.row = row;
                rows.set(row, mark);
            }
            placeMark(mark);
            // a stroke drawn by hand sat on the sheet where the words used to be: draw it again on the words
            if (mark.byHand && mark.line.act !== "caps") {
                for (const ink of mark.inks) ink.remove();
                const box = boxOf(mark.draft, mark.el);
                const again = newInk(mark.el);
                drawInk(again, strikePoints(box), strokeFor(box.height));
                mark.inks = [again];
                mark.byHand = false;
            }
        }
        for (const caret of carets) if (!caret.travelling) placeCaret(caret, false);
        if (mikeEl.classList.contains("is-home")) startHome();
    }
    let resizeTimer: ReturnType<typeof setTimeout> | undefined;
    const onResize = () => {
        clearTimeout(resizeTimer);
        resizeTimer = setTimeout(() => {
            if (!dead && started) placeAll();
        }, 80);
    };
    listen(window, "resize", onResize);
    // the paragraph can change shape without the window doing so (a late font, a neighbour settling)
    if ("ResizeObserver" in window) {
        const ro = new ResizeObserver(onResize);
        ro.observe(lede);
        cleanups.push(() => ro.disconnect());
    }
    cleanups.push(() => clearTimeout(resizeTimer));

    /* ───── start ───── */

    const newAgent = (index: number): Agent => ({
        ...AGENTS[index],
        index,
        caret: reduce ? { el: el("div"), target: null, travelling: false } : makeCaret(AGENTS[index].name, AGENTS[index].ink),
        busy: false,
        asking: false,
        orders: [],
    });

    /** reduced motion: a marked-up proof. nothing runs by itself; the pen and the questions work */
    function still() {
        const on = lines.filter((line) => line.on);
        const asks = on.filter((line): line is QuestionLine => line.kind === "question");
        AGENTS.forEach((_, index) => agents.push(newAgent(index)));
        const agentFor = (name?: AgentName) => agents.find((a) => a.name === name) ?? agents[0];
        const put = (line: DraftLine) => {
            const mark = newMark(line, agentFor(line.agent), false);
            for (const unit of unitsFor(line)) unit.add(mark.draft);
            quiet(rule(mark, "mike"));
        };
        // one mark to a row, and every other row of the paragraph left clean to read
        let ledeRows = 0;
        for (const line of on) {
            if (line.kind !== "draft" || line.act === "caps" || line.then || !holds(line)) continue;
            const row = rowOf(line);
            if (rows.has(row)) continue;
            if (row.startsWith("lede")) {
                if (ledeRows >= 2) continue;
                ledeRows += 1;
            }
            put(line);
        }
        const first = [asks.find((q) => q.then === "dog"), asks.find((q) => q.answers !== "grounds" && q.answers.some((a) => a.draft)), asks.find((q) => q.then === "ground")];
        const run = async () => {
            await visited.finished;
            for (const line of first) {
                if (!line) continue;
                const agent = agentFor(line.agent);
                const ask = openAsk(line, agent);
                await ask.finished;
                const order = agent.orders.shift();
                if (order) put(order);
            }
        };
        quiet(run());
        startHome();
        meterTake.textContent = "the meter is stopped, like everything else up here: you asked for less motion.";
        hint.textContent =
            "the agents up here are scripted, and holding still: you asked for less motion. the rulings are mine.";
    }

    function act() {
        AGENTS.forEach((_, index) => agents.push(newAgent(index)));
        startHome();
        agents.forEach((agent, index) => quiet(agentLoop(agent, 300 + index * 900)));
        quiet(mikeLoop());
        quiet(askLoop());
        renderMeter();
    }

    // everything is placed by measuring text, so wait for the real font (briefly)
    let started = false;
    const go = () => {
        if (started || dead) return;
        started = true;
        root.classList.add("is-live");
        renderCalm();
        if (reduce) still();
        else act();
    };
    if (document.fonts?.ready) {
        void document.fonts.ready.then(go);
        later(go, 1200);
    } else {
        go();
    }

    return () => {
        dead = true;
        for (const id of timers) clearTimeout(id);
        timers.clear();
        for (const cleanup of cleanups) cleanup();
        for (const mark of rows.values()) mark.done();
        rows.clear();
        marksLayer.replaceChildren();
        for (const caret of carets) caret.el.remove();
        askEl.replaceChildren();
        askEl.hidden = true;
        visited.done();
        for (const node of [calm, visitor]) {
            node.inert = false;
            node.removeAttribute("inert");
        }
        for (const cap of caps) {
            setCap(cap, false);
            cap.removeAttribute("class");
        }
        for (const node of [...phrases.values(), closer]) {
            node.removeAttribute("class");
            delete node.dataset.ink;
        }
        delete sora.dataset.shown;
        sora.classList.remove("is-arriving");
        for (const [node, html] of before) node.innerHTML = html;
        take.setAttribute("aria-pressed", "false");
        mikeEl.className = "rp-mike";
        mikeEl.removeAttribute("style");
        meterFill.removeAttribute("style");
        root.classList.remove("is-limited", "is-live", "is-asking", "has-pen");
        root.classList.add("is-visiting");
    };
}
