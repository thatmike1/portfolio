import { GROUNDS, applyGround, readGround } from "../../lib/grounds";
import { createDeck, createMeter, quoteOf } from "../../lib/red-pen/deck";
import { AGENTS } from "../../lib/red-pen/lines";
import type { DraftLine, Line, QuestionLine, Where } from "../../lib/red-pen/lines";

/*
 * the red pen act itself: scripted agents type drafts into the first screen, one
 * raspberry caret (mine) goes round striking them, and the visitor can take the pen.
 *
 * react renders the screen once, with my real words in it; from then on this
 * driver owns everything that moves inside it. it only ever touches elements
 * marked `data-rp`, puts back exactly what it found when it stops, and every wait
 * in it goes through one clock that pauses while the screen is out of sight.
 * the rules it plays by (which line is next, how the meter drains) are in
 * src/lib/red-pen/deck.ts, where the tests are
 */

type Stopped = { stopped: true };
const STOPPED: Stopped = { stopped: true };

type Rect = { x: number; y: number; h: number; flagTop?: number };
type Target = () => Rect | null;

type Caret = {
    el: HTMLElement;
    flag: HTMLElement;
    target: Target | null;
    travelling: boolean;
};

type Agent = { name: string; ink: number; index: number; caret: Caret };

type Piece = {
    line: Line;
    agent: Agent;
    over: boolean;
    finished: Promise<void>;
    done: () => void;
    rect: Target;
    /** a draft's own element, or a question's text */
    el: HTMLElement | null;
    wrap?: HTMLElement;
    box?: HTMLElement;
    chips: HTMLButtonElement[];
    opts?: HTMLElement;
    answers: string[];
    unlisten?: () => void;
};

/** one thing an agent adds as it types: a few characters, or a built element */
type Unit = { cost: number; add: (into: HTMLElement) => void };

const NUM = ["no", "one", "two", "three", "four", "five", "six"];
const RESET_SECONDS = 7;

const rand = (a: number, b: number) => a + Math.random() * (b - a);

function el<K extends keyof HTMLElementTagNameMap>(tag: K, className?: string, text?: string): HTMLElementTagNameMap[K] {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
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
                const row = el("span", "rp-bar-row");
                row.appendChild(document.createTextNode(word));
                track = el("span", "rp-bar-track");
                row.appendChild(track);
                into.appendChild(row);
            },
        });
        for (let i = 0; i < 10; i++) {
            units.push({ cost: 1, add: () => track?.appendChild(el("span", i < filled ? "rp-sq" : "rp-sq rp-sq-off")) });
        }
    }
    return units;
}

function flapUnits(word: string): Unit[] {
    return Array.from(word).map((ch) => ({ cost: 4, add: (into: HTMLElement) => into.appendChild(el("span", "rp-flap", ch)) }));
}

/**
 * start the act on a rendered first screen. `reduce` is the visitor's
 * reduced-motion setting: with it nothing runs, and the screen is a marked-up
 * proof whose questions still answer. returns the way to stop and put the screen back
 */
export function startScene(root: HTMLElement, lines: ReadonlyArray<Line>, reduce: boolean): () => void {
    const part = (name: string): HTMLElement => {
        const node = root.querySelector<HTMLElement>(`[data-rp="${name}"]`);
        if (!node) throw new Error(`red pen: the first screen has no ${name}`);
        return node;
    };

    const layer = part("carets");
    const headline = part("headline");
    const stop = part("stop");
    const comma = part("comma");
    const closer = part("closer");
    const lede = part("lede");
    const sora = part("sora");
    const questions = part("questions");
    const ruledList = part("ruled");
    const hint = part("hint");
    const text = {
        waitCount: part("wait-count"),
        waitTake: part("wait-take"),
        ruledCount: part("ruled-count"),
        meterNum: part("meter-num"),
        meterTake: part("meter-take"),
        statusWait: part("status-wait"),
        statusMeter: part("status-meter"),
    };
    const meterFill = part("meter-fill");
    const caps = Array.from(headline.querySelectorAll<HTMLElement>("[data-low]"));
    const spots: Record<Where, HTMLElement> = {
        above: part("above"),
        under: part("under"),
        below: part("below"),
        "lede-start": part("lede-start"),
        "lede-end": part("lede-end"),
        "lede-comma": part("lede-comma"),
        headline,
    };

    // what the screen looked like before the act, so stopping puts it back
    const before = new Map<HTMLElement, string>();
    for (const node of [...Object.values(text), ruledList, hint]) before.set(node, node.innerHTML);
    const soraWasShown = sora.dataset.shown;

    /* ───── the clock: every wait goes through it, it pauses off screen, and it ends with the scene ───── */

    let dead = false;
    let offscreen = false;
    let paused = false;
    const timers = new Set<ReturnType<typeof setTimeout>>();
    const cleanups: Array<() => void> = [];
    const refreshPause = () => {
        paused = offscreen || document.hidden;
    };
    document.addEventListener("visibilitychange", refreshPause);
    cleanups.push(() => document.removeEventListener("visibilitychange", refreshPause));
    if ("IntersectionObserver" in window) {
        const io = new IntersectionObserver((entries) => {
            offscreen = !entries[entries.length - 1].isIntersecting;
            refreshPause();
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

    /** wait `ms` of time on screen; rejects when the scene has been stopped */
    function sleep(ms: number): Promise<void> {
        return new Promise((resolve, reject) => {
            let left = reduce ? 0 : ms;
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
    /** run a loop until the scene stops */
    const run = (loop: () => Promise<void>) => quiet(loop());

    /* ───── carets ───── */

    const carets: Caret[] = [];
    function makeCaret(ink: number | null, name: string): Caret {
        const node = el("div", ink === null ? "rp-caret rp-caret-mike" : "rp-caret");
        if (ink !== null) node.dataset.ink = String(ink);
        const flag = el("span", "rp-flag", name);
        node.appendChild(flag);
        layer.appendChild(node);
        const caret: Caret = { el: node, flag, target: null, travelling: false };
        carets.push(caret);
        return caret;
    }
    /** where a caret belongs: the end of whatever it points at */
    const endOf =
        (node: HTMLElement): Target =>
        () => {
            if (!node.isConnected) return null;
            const rects = node.getClientRects();
            const r = rects.length ? rects[rects.length - 1] : node.getBoundingClientRect();
            if (!r.height) return null;
            // keep a wrapped draft's tag above the paragraph, not on the previous line
            const flagTop = lede.contains(node) ? lede.getBoundingClientRect().top : undefined;
            return { x: r.right, y: r.top, h: r.height, flagTop };
        };
    function place(caret: Caret, glide: boolean) {
        const r = caret.target?.();
        if (!r) return;
        const frame = root.getBoundingClientRect();
        const x = Math.round(r.x - frame.left);
        const y = Math.round(r.y - frame.top);
        caret.flag.style.setProperty("--pen-x", `${x}px`);
        caret.flag.style.bottom =
            r.flagTop === undefined ? "" : `calc(100% + ${Math.round(r.y - r.flagTop)}px)`;
        caret.el.classList.toggle("is-typing", !glide);
        caret.el.style.setProperty("--h", `${Math.round(r.h)}px`);
        caret.el.style.transform = `translate(${x}px,${y}px)`;
        caret.el.classList.toggle("is-flipped", x > frame.width - 190);
        caret.el.classList.add("is-on");
    }
    function placeAll() {
        for (const caret of carets) if (!caret.travelling) place(caret, false);
    }
    async function travel(caret: Caret, target: Target) {
        caret.el.classList.remove("is-hushed");
        caret.target = target;
        caret.travelling = true;
        place(caret, true);
        try {
            await sleep(470);
        } finally {
            caret.travelling = false;
        }
        place(caret, false);
    }
    let resizeTimer: ReturnType<typeof setTimeout> | undefined;
    const onResize = () => {
        clearTimeout(resizeTimer);
        resizeTimer = setTimeout(() => {
            reserveLede();
            placeAll();
        }, 80);
    };
    window.addEventListener("resize", onResize);
    // the lede can change width without the window doing so (a late font, a neighbour settling)
    if ("ResizeObserver" in window) {
        let width = 0;
        const ro = new ResizeObserver((entries) => {
            const now = Math.round(entries[entries.length - 1].contentRect.width);
            if (now === width) return;
            width = now;
            onResize();
        });
        ro.observe(lede);
        cleanups.push(() => ro.disconnect());
    }
    cleanups.push(() => {
        window.removeEventListener("resize", onResize);
        clearTimeout(resizeTimer);
    });

    // the pen for a keyboard: the button in the margin strikes the draft that has been up longest
    const strike = part("strike");
    const onStrike = () => {
        // any draft on the screen, one still being typed included: the same reach a click has
        const oldest = [...pieces].find((p) => !p.over && p.line.kind === "draft");
        if (oldest) quiet(rule(oldest, "you"));
    };
    strike.addEventListener("click", onStrike);
    cleanups.push(() => {
        strike.removeEventListener("click", onStrike);
        strike.hidden = false;
        if (strike.getAttribute("hidden") !== null) strike.removeAttribute("hidden");
    });

    /* ───── the room's state ───── */

    const deck = createDeck(lines);
    const busy = new Set<Where>();
    let openQuestions = 0;
    let waiting: Piece[] = [];
    let ruledCount = 0;
    const pieces = new Set<Piece>();

    // a short or narrow screen has room for one question in the margin, not two
    const maxQuestions = () => (window.innerWidth < 900 || window.innerHeight < 760 ? 1 : 2);
    /** the lede is one spot: two drafts inside my paragraph at once would push it a line too far */
    const lockOf = (where: Where): Where => (where.startsWith("lede") ? "lede-start" : where);
    const fits = (line: Line) => (line.kind === "question" ? openQuestions < maxQuestions() : !busy.has(lockOf(line.where)));
    function take(): Line | null {
        const line = deck.take(fits);
        if (!line) return null;
        if (line.kind === "question") openQuestions += 1;
        else busy.add(lockOf(line.where));
        return line;
    }

    /**
     * my words never move for a draft. the slots have fixed heights; the lede is
     * the one place an agent types inside my own paragraph, so it is given the
     * height of its longest possible visit up front (the stylesheet guesses the
     * same number, so this rarely changes anything)
     */
    const ledeDrafts = lines.filter(
        (line): line is DraftLine => line.on && line.kind === "draft" && line.where.startsWith("lede"),
    );
    /*
     * the stylesheet keeps one empty line under my sentence (a padding), so the box
     * is right before any script runs. here that line becomes a min-height: the same
     * box, and a draft that wraps the sentence onto one more line fills it instead of
     * pushing the page. only a draft that needs more than the one line grows the box
     */
    function reserveLede() {
        // the still proof types nothing into the sentence, so it keeps the stylesheet's box
        if (reduce || busy.has("lede-start")) return;
        lede.style.minHeight = "";
        lede.style.paddingBottom = "";
        const held = lede.getBoundingClientRect().height;
        lede.style.paddingBottom = "0";
        let tallest = held;
        for (const line of ledeDrafts) {
            const probe = el("span", "rp-draft", line.draft);
            spots[line.where].appendChild(probe);
            tallest = Math.max(tallest, Math.ceil(lede.getBoundingClientRect().height));
            probe.remove();
        }
        if (tallest > 0) lede.style.minHeight = `${tallest}px`;
        else lede.style.paddingBottom = "";
    }

    /* the sentences in the margin */
    function renderWaiting() {
        const live = waiting.filter((p) => !p.over);
        const asked = live.filter((p) => p.line.kind === "question").length;
        const drafts = live.length - asked;
        text.waitCount.textContent = String(live.length);
        text.statusWait.textContent = String(live.length);
        if (!live.length) {
            text.waitTake.textContent = "nothing is waiting on me. rare.";
            return;
        }
        const parts: string[] = [];
        if (drafts) parts.push(`${NUM[drafts] ?? drafts} ${drafts === 1 ? "draft" : "drafts"}`);
        if (asked) parts.push(`${asked === 1 ? "a" : (NUM[asked] ?? asked)} ${asked === 1 ? "question" : "questions"}`);
        text.waitTake.replaceChildren(el("em", undefined, parts.join(" and ")), ` ${live.length === 1 ? "is" : "are"} waiting on me.`);
    }

    function maxRuled() {
        if (window.innerWidth < 900) return 4;
        const h = window.innerHeight;
        return h > 980 ? 6 : h > 840 ? 4 : 3;
    }
    function addRuled(children: Array<Node | string>, by: "mike" | "you") {
        ruledList.querySelector(".rp-ruled-empty")?.remove();
        const li = el("li", reduce ? undefined : "is-new");
        li.append(...children);
        if (by === "you") li.append(" ", el("span", "rp-you", "you"));
        ruledList.insertBefore(li, ruledList.firstChild);
        while (ruledList.children.length > maxRuled()) ruledList.lastElementChild?.remove();
        ruledCount += 1;
        text.ruledCount.textContent = String(ruledCount);
    }

    /* the meter: the block drains as they type, and it does not care who is mid-word */
    const meter = createMeter(AGENTS.length);
    function renderMeter(seconds?: number) {
        const percent = Math.round(meter.left());
        meterFill.style.transform = `scaleX(${meter.limited() ? 1 : meter.left() / 100})`;
        text.meterNum.textContent = meter.limited() ? "limit" : `${percent}%`;
        text.statusMeter.textContent = `${percent}%`;
        if (meter.limited()) {
            text.meterTake.replaceChildren(
                el("em", undefined, "limit reached."),
                ` everyone stopped mid-word. it resets in ${seconds ?? RESET_SECONDS} (five hours, sped up).`,
            );
            return;
        }
        const top = meter.hungriest();
        if (!top) {
            text.meterTake.textContent = "a full block. nobody has typed anything yet.";
            return;
        }
        text.meterTake.replaceChildren(`${percent}% left. `, el("em", undefined, AGENTS[top.agent].name), ` ate the most of it: ${top.share}%.`);
    }
    async function hitLimit() {
        root.classList.add("is-limited");
        for (let s = RESET_SECONDS; s > 0; s--) {
            renderMeter(s);
            await sleep(1000);
        }
        meter.reset();
        root.classList.remove("is-limited");
        renderMeter();
    }
    function spend(agent: number, count: number) {
        if (meter.limited()) return;
        if (meter.spend(agent, count)) run(hitLimit);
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
        // on the scene's own clock, so it does not run out behind a hidden tab
        quiet(sleep(2600).then(() => closer.classList.remove("is-kept")));
    }

    /* ───── a draft's life ───── */

    function newPiece(line: Line, agent: Agent): Piece {
        let done: () => void = () => {};
        const finished = new Promise<void>((resolve) => {
            done = resolve;
        });
        const piece: Piece = { line, agent, over: false, finished, done, rect: () => null, el: null, chips: [], answers: [] };
        pieces.add(piece);
        return piece;
    }

    function makeDraft(line: DraftLine, agent: Agent): Piece {
        const piece = newPiece(line, agent);
        if (line.act === "caps") {
            piece.rect = endOf(stop);
            const onClick = () => {
                if (!piece.over) quiet(rule(piece, "you"));
            };
            headline.addEventListener("click", onClick);
            piece.unlisten = () => headline.removeEventListener("click", onClick);
            return piece;
        }
        const look = line.act === "bars" ? "bars" : line.act === "flap" ? "flap" : (line.look ?? "text");
        const node = el("span", `rp-draft rp-d-${look}`);
        node.dataset.ink = String(agent.ink);
        node.title = "take the pen: click to strike";
        // a zero-width space, so the empty draft already has a line box for the caret to find
        node.appendChild(document.createTextNode("​"));
        node.addEventListener("click", () => quiet(rule(piece, "you")));
        const host = spots[line.where];
        if (host.classList.contains("rp-slot")) {
            piece.wrap = el("div", "rp-slot-in");
            piece.wrap.appendChild(node);
            host.appendChild(piece.wrap);
        } else {
            host.appendChild(node);
        }
        piece.el = node;
        piece.rect = endOf(node);
        return piece;
    }

    /** striking a draft, by me or by whoever took the pen */
    async function rule(piece: Piece, by: "mike" | "you") {
        if (piece.over || piece.line.kind !== "draft") return;
        const line = piece.line;
        piece.over = true;
        renderWaiting();
        try {
            if (line.act === "caps") {
                piece.unlisten?.();
                for (const cap of caps) {
                    setCap(cap, false);
                    placeAll();
                    await sleep(110);
                }
            } else {
                piece.el?.classList.add("is-struck");
                await sleep(760);
                (piece.wrap ?? piece.el)?.remove();
                if (line.act === "dash") comma.classList.remove("is-out");
            }
            addRuled([el("s", undefined, quoteOf(line)), " ", el("em", undefined, line.ruling)], by);
            if (line.then === "dog") showSora();
        } finally {
            busy.delete(lockOf(line.where));
            pieces.delete(piece);
            if (!dead) placeAll();
            piece.done();
        }
    }

    function setCap(cap: HTMLElement, up: boolean, ink?: number) {
        const letter = cap.firstChild;
        const value = (up ? cap.dataset.up : cap.dataset.low) ?? "";
        if (letter) letter.nodeValue = value;
        else cap.textContent = value;
        cap.classList.toggle("is-up", up);
        if (up && ink !== undefined) cap.dataset.ink = String(ink);
        else delete cap.dataset.ink;
    }

    /** a question sits in the margin with its answers until somebody presses one */
    function makeQuestion(line: QuestionLine, agent: Agent): Piece {
        const piece = newPiece(line, agent);
        const box = el("div", "rp-q");
        box.dataset.ink = String(agent.ink);
        const who = el("p", "rp-q-who", `${agent.name} asks`);
        const ask = el("p", "rp-q-text");
        const typed = el("span");
        typed.appendChild(document.createTextNode("​"));
        ask.appendChild(typed);
        const opts = el("div", "rp-q-opts");
        box.append(who, ask, opts);
        questions.appendChild(box);
        piece.box = box;
        piece.el = typed;
        piece.opts = opts;
        piece.answers = line.answers === "grounds" ? GROUNDS.map((g) => g.label) : line.answers.slice();
        piece.rect = endOf(typed);
        return piece;
    }
    function showChips(piece: Piece) {
        piece.answers.forEach((label, i) => {
            const chip = el("button", "rp-chip");
            chip.type = "button";
            chip.appendChild(el("span", undefined, label));
            chip.addEventListener("click", () => quiet(answer(piece, i, "you")));
            piece.opts?.appendChild(chip);
            piece.chips.push(chip);
        });
    }
    /** a visitor's keyboard is on this question, so it is theirs to answer */
    const holdsFocus = (piece: Piece): boolean => Boolean(piece.box?.contains(document.activeElement));
    const mineOf = (piece: Piece): number => {
        const line = piece.line as QuestionLine;
        if (line.mine !== "current") return line.mine;
        return Math.max(0, GROUNDS.findIndex((g) => g.id === readGround()));
    };
    async function answer(piece: Piece, index: number, by: "mike" | "you") {
        if (piece.over || piece.line.kind !== "question") return;
        const line = piece.line;
        piece.over = true;
        renderWaiting();
        piece.chips.forEach((chip, k) => {
            // the button somebody is standing on stays a button: disabling it would
            // drop a keyboard's focus onto nothing. piece.over already stops a second press
            if (chip === document.activeElement) chip.setAttribute("aria-disabled", "true");
            else chip.disabled = true;
            chip.classList.add(k === index ? "is-pressed" : "is-passed");
        });
        if (line.then === "dog") showSora();
        if (line.then === "closer") keepCloser();
        // my own answer is "the one it is on", so only a visitor's answer changes the
        // ground: a pick they made in the switcher a moment ago is never written over
        if (line.then === "ground" && by === "you" && GROUNDS[index]) applyGround(GROUNDS[index].id);
        try {
            await sleep(900);
            const held = holdsFocus(piece);
            addRuled([el("span", "rp-asked", line.short), " ", el("em", undefined, `${piece.answers[index]}.`)], by);
            // the question leaves; a keyboard that was on it lands on the list that now has its ruling
            if (held) ruledList.focus({ preventScroll: true });
            piece.box?.remove();
        } finally {
            openQuestions -= 1;
            pieces.delete(piece);
            if (!dead) placeAll();
            piece.done();
        }
    }

    /* ───── the two kinds of worker ───── */

    async function typeUnits(piece: Piece, units: Unit[], into: HTMLElement) {
        const caret = piece.agent.caret;
        for (const unit of units) {
            while (meter.limited()) await sleep(160);
            if (piece.over) return;
            unit.add(into);
            spend(piece.agent.index, unit.cost);
            placeAll();
            place(caret, false);
            await sleep(rand(55, 135));
        }
    }

    const unitsFor = (line: DraftLine): Unit[] =>
        line.act === "bars" ? barsUnits() : line.act === "flap" ? flapUnits(line.draft) : textUnits(line.draft);

    async function agentLoop(agent: Agent, delay: number) {
        await sleep(delay);
        for (;;) {
            const line = take();
            if (!line) {
                await sleep(400);
                continue;
            }
            let piece: Piece;
            if (line.kind === "question") {
                piece = makeQuestion(line, agent);
                await travel(agent.caret, piece.rect);
                if (piece.el) await typeUnits(piece, textUnits(line.ask), piece.el);
                showChips(piece);
                // the question is asked: the name tag steps back so it does not sit on the words
                agent.caret.el.classList.add("is-hushed");
                placeAll();
            } else if (line.act === "caps") {
                piece = makeDraft(line, agent);
                for (const cap of caps) {
                    if (piece.over) break;
                    await travel(agent.caret, endOf(cap));
                    while (meter.limited()) await sleep(160);
                    if (piece.over) break;
                    setCap(cap, true, agent.ink);
                    spend(agent.index, 6);
                    placeAll();
                    await sleep(rand(160, 260));
                }
            } else {
                piece = makeDraft(line, agent);
                if (line.act === "dash") {
                    comma.classList.add("is-out");
                    comma.dataset.ink = String(agent.ink);
                }
                await travel(agent.caret, piece.rect);
                if (piece.el) await typeUnits(piece, unitsFor(line), piece.el);
            }
            if (!piece.over) {
                waiting.push(piece);
                renderWaiting();
            }
            await piece.finished;
            waiting = waiting.filter((w) => w !== piece);
            agent.caret.target = null;
            agent.caret.el.classList.remove("is-on");
            await sleep(rand(500, 1500));
        }
    }

    async function mikeLoop(mike: Caret) {
        const home = endOf(stop);
        const say = async (words: string, ms: number) => {
            mike.flag.textContent = words;
            mike.el.classList.add("is-saying");
            try {
                await sleep(ms);
            } finally {
                mike.flag.textContent = "mike";
                mike.el.classList.remove("is-saying");
            }
        };
        let idle = 0;
        for (;;) {
            const piece = waiting.find((p) => !p.over && !holdsFocus(p));
            if (!piece) {
                idle += 150;
                if (idle === 1800) quiet(travel(mike, home));
                await sleep(150);
                continue;
            }
            idle = 0;
            if (piece.line.kind === "question") {
                let pick = mineOf(piece);
                const chip = piece.chips[pick];
                if (!chip) {
                    await sleep(150);
                    continue;
                }
                mike.el.classList.add("is-below");
                await travel(mike, endOf(chip));
                await sleep(520);
                // the ground may have been changed while i walked over: answer with the one it is on now
                const now = mineOf(piece);
                if (!piece.over && now !== pick && piece.chips[now]) {
                    pick = now;
                    await travel(mike, endOf(piece.chips[now]));
                }
                if (!piece.over && !holdsFocus(piece)) {
                    const said = say(`${piece.answers[pick]}.`, 1000);
                    await answer(piece, pick, "mike");
                    await said;
                }
                mike.el.classList.remove("is-below");
            } else {
                piece.agent.caret.el.classList.add("is-hushed");
                await travel(mike, piece.rect);
                await sleep(430);
                if (piece.over) continue;
                const note = say(piece.line.ruling, 1100);
                await rule(piece, "mike");
                await note;
                await sleep(200);
            }
        }
    }

    /* ───── start ───── */

    const agents: Agent[] = [];

    /** reduced motion: a marked-up proof. nothing runs, the questions still answer */
    function still() {
        const on = lines.filter((line) => line.on);
        const drafts = on.filter((line): line is DraftLine => line.kind === "draft");
        const asks = on.filter((line): line is QuestionLine => line.kind === "question");
        const stand = (index: number): Agent => {
            const base = AGENTS[index % AGENTS.length];
            return { name: base.name, ink: base.ink, index, caret: { el: layer, flag: layer, target: null, travelling: false } };
        };
        const proofs = [
            drafts.find((d) => d.act === "bars") ?? drafts.find((d) => d.where === "below" && !d.act),
            // never one inside the lede: this proof is put up after the first paint, and a
            // draft in my sentence would push it down a line under the reader's eyes
            drafts.find((d) => d.where === "under" && !d.act),
            drafts.find((d) => d.where === "above" && !d.act),
        ];
        proofs.forEach((line, k) => {
            if (!line) return;
            const piece = makeDraft(line, stand(2 - k));
            if (piece.el) for (const unit of unitsFor(line)) unit.add(piece.el);
            piece.over = true;
            piece.el?.classList.add("is-struck");
            if (piece.el) piece.el.title = "";
            addRuled([el("s", undefined, quoteOf(line)), " ", el("em", undefined, line.ruling)], "mike");
        });
        const picked = [asks.find((q) => q.then === "dog"), asks.find((q) => q.answers === "grounds")].filter(
            (q): q is QuestionLine => Boolean(q),
        );
        for (const q of asks) if (picked.length < 2 && !picked.includes(q)) picked.push(q);
        picked.forEach((line, k) => {
            const piece = makeQuestion(line, stand(k + 1));
            if (piece.el) piece.el.textContent = line.ask;
            openQuestions += 1;
            showChips(piece);
            waiting.push(piece);
        });
        renderWaiting();
        // every draft in the still proof is already struck
        strike.hidden = true;
        text.meterTake.textContent = "the meter is stopped, like everything else up here: you asked for less motion.";
        hint.textContent =
            "the agents up here are scripted, and holding still: you asked for less motion. the rulings are mine. you can answer for me.";
    }

    function act() {
        const count = window.innerWidth < 1200 ? 3 : 4;
        const mike = makeCaret(null, "mike");
        mike.target = endOf(stop);
        place(mike, false);
        AGENTS.slice(0, count).forEach((base, index) => {
            const agent: Agent = { name: base.name, ink: base.ink, index, caret: makeCaret(base.ink, base.name) };
            agents.push(agent);
            run(() => agentLoop(agent, 250 + index * 700));
        });
        later(() => run(() => mikeLoop(mike)), 1500);
        renderWaiting();
        renderMeter();
    }

    // the carets are placed by measuring text, so wait for the real font (briefly)
    let started = false;
    const go = () => {
        if (started || dead) return;
        started = true;
        root.classList.add("is-live");
        reserveLede();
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
        for (const piece of pieces) {
            piece.unlisten?.();
            (piece.wrap ?? piece.el)?.remove();
            piece.box?.remove();
        }
        pieces.clear();
        for (const spot of [spots.above, spots.under, spots.below, spots["lede-start"], spots["lede-end"], spots["lede-comma"]])
            spot.replaceChildren();
        questions.replaceChildren();
        layer.replaceChildren();
        for (const cap of caps) {
            setCap(cap, false);
            if (!cap.className) cap.removeAttribute("class");
        }
        comma.classList.remove("is-out");
        delete comma.dataset.ink;
        closer.classList.remove("is-kept");
        if (soraWasShown === undefined) delete sora.dataset.shown;
        else sora.dataset.shown = soraWasShown;
        sora.classList.remove("is-arriving");
        for (const [node, html] of before) node.innerHTML = html;
        meterFill.removeAttribute("style");
        lede.removeAttribute("style");
        root.classList.remove("is-limited", "is-live");
    };
}
