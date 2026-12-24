import { describe, expect, it } from "vitest";
import { ACT_SPOT, createDeck, createMeter, inPlay, MAX_DRAFT, problems } from "./deck";
import { AGENTS, CALM, HANDOVER, LINES, MOODS, PEN, PHRASES, STET, STET_AGAIN, TRIED_HEADINGS } from "./lines";
import { SHELVES } from "../showcase";
import type { DraftLine, Line, QuestionLine } from "./lines";

const draft = (over: Partial<DraftLine> = {}): DraftLine => ({
    kind: "draft", on: true, by: "mike", at: "above", draft: "Hello", ruling: "no.", ...over,
});
const question = (over: Partial<QuestionLine> = {}): QuestionLine => ({
    kind: "question", on: true, by: "mike", ask: "add a thing?", answers: [{ say: "no" }, { say: "still no" }], mine: 1, short: "a thing?", ...over,
});

describe("the lines file", () => {
    it("has nothing wrong with it, switched-off lines included", () => {
        expect(problems(LINES)).toEqual([]);
    });

    it("plays the new batch beside the best of the old ones, and keeps a pile switched off", () => {
        // no counts here: which lines are on is mike's to change, one switch at a time
        const on = inPlay(LINES);
        for (const by of ["astra", "neon", "proto"]) expect(on.some((l) => l.by === by), by).toBe(true);
        expect(LINES.some((l) => !l.on)).toBe(true);
    });

    it("gives every agent something to write, and writes at every phrase of mine", () => {
        const on = inPlay(LINES);
        for (const { name } of AGENTS) expect(on.some((l) => l.kind === "draft" && l.agent === name), name).toBe(true);
        for (const at of PHRASES) expect(on.some((l) => l.kind === "draft" && l.at === at), at).toBe(true);
    });

    it("says everything else of mine in lowercase and without an exclamation mark", () => {
        const mine = [
            ...Object.values(STET).flat(),
            ...STET_AGAIN,
            ...CALM,
            ...Object.values(MOODS).flatMap((moods) => Object.values(moods).flat()),
            PEN.take, PEN.giveBack, PEN.none, ...PEN.have, ...PEN.back, HANDOVER,
            ...LINES.flatMap((l) => (l.kind === "draft" ? [l.ruling] : l.answers === "grounds" ? [] : l.answers.flatMap((a) => [a.say, a.ruling ?? ""]))),
        ];
        for (const words of mine) {
            expect(words).toBe(words.toLowerCase());
            expect(words).not.toMatch(/[!—]/);
        }
        for (const words of PEN.back) expect(words).toContain("{n}");
    });

    it("struck a generic heading for every shelf that has one of its own", () => {
        for (const shelf of SHELVES.filter((s) => s.head)) expect(TRIED_HEADINGS[shelf.label], shelf.label).toBeTruthy();
        expect(TRIED_HEADINGS["say hi"]).toBeTruthy();
    });

    it("can have any switched-off line switched on without anything going wrong", () => {
        for (const line of LINES.filter((l) => !l.on)) {
            const flipped = LINES.map((l) => (l === line ? { ...l, on: true } : l));
            // an act plays once; a second copy of one is the only thing a switch can get wrong,
            // and problems() is what says so
            const wrong = problems(flipped).filter((p) => !p.includes("it can play once"));
            expect(wrong, line.kind === "draft" ? line.draft : line.ask).toEqual([]);
            expect(inPlay(flipped)).toHaveLength(inPlay(LINES).length + 1);
        }
    });

    it("plays mike's favourite: sora is the dog, and the font", () => {
        const sora = inPlay(LINES).find((l) => l.kind === "draft" && l.draft === "Built with OpenAI Sora");
        expect(sora).toMatchObject({ ruling: "sora is my dog. and the font.", then: "dog" });
    });

    it("asks about the ground with the grounds as answers, and may ask again", () => {
        const ground = inPlay(LINES).filter((l) => l.kind === "question" && l.answers === "grounds");
        expect(ground).toHaveLength(1);
        expect(ground[0]).toMatchObject({ mine: "current", then: "ground", again: true });
    });

    it("has an ink for every agent", () => {
        expect(AGENTS.map((a) => a.ink)).toEqual([1, 2, 3, 4]);
    });
});

describe("problems", () => {
    it("says what is wrong in words that name the line", () => {
        expect(problems([draft({ ruling: "No." })])).toEqual(["draft “Hello”: the ruling is mine, so it is lowercase"]);
        expect(problems([draft({ ruling: " " })])[0]).toContain("has no ruling");
        expect(problems([draft({ draft: "x".repeat(MAX_DRAFT + 1) })])[0]).toContain(`a row holds ${MAX_DRAFT}`);
    });

    it("keeps each act in its own spot, once", () => {
        expect(problems([draft({ act: "caps", at: "above" })])[0]).toContain(`written at “${ACT_SPOT.caps}”`);
        expect(problems([draft({ look: "badge", at: "stuff" })])[0]).toContain("a look is for what goes “below”");
        const twice = [draft({ act: "bars", at: "below" }), draft({ act: "bars", at: "below" })];
        expect(problems(twice)).toEqual(["the “bars” act is switched on 2 times; it can play once"]);
        // the second one switched off is fine: it never plays
        expect(problems([twice[0], { ...twice[1], on: false }])).toEqual([]);
    });

    it("holds a question to answers i could press", () => {
        expect(problems([question({ answers: [{ say: "no" }], mine: 0 })])[0]).toContain("needs two answers");
        expect(problems([question({ mine: 2 })])[0]).toContain("has to be one of its answers");
        expect(problems([question({ answers: [{ say: "No" }, { say: "no" }] })])[0]).toContain("lowercase");
        expect(problems([question({ then: "ground" })])[0]).toContain("only a question whose answers are the grounds");
        expect(problems([question({ answers: "grounds", mine: 0, then: "ground" })])[0]).toContain('answered with "current"');
        expect(problems([question({ answers: "grounds", mine: "current", then: "ground" })])).toEqual([]);
    });

    it("holds a wrong answer to the same rules as a draft, and never lets me give it", () => {
        const wrong = { say: "yes", draft: "Yes!!!", ruling: "no." };
        expect(problems([question({ answers: [wrong, { say: "no" }], mine: 1 })])).toEqual([]);
        expect(problems([question({ answers: [wrong, { say: "no" }], mine: 0 })])[0]).toContain("is not the wrong one");
        expect(problems([question({ answers: [{ ...wrong, ruling: "" }, { say: "no" }], mine: 1 })])[0]).toContain("has no ruling");
        expect(problems([question({ answers: [{ say: "yes", ruling: "no." }, { say: "no" }], mine: 1 })])[0]).toContain("nothing to rule on");
    });

    it("checks a line that is switched off too, so flipping it on cannot break the page", () => {
        expect(problems([draft({ on: false, ruling: "" })])).toHaveLength(1);
    });
});

describe("the deck", () => {
    const yes = () => true;
    const lines: Line[] = [
        draft({ draft: "one" }),
        question({ ask: "once?" }),
        draft({ draft: "off", on: false }),
        question({ ask: "again?", again: true }),
        draft({ draft: "two", at: "below" }),
    ];

    it("deals the first pass in written order and never a switched-off line", () => {
        const deck = createDeck(lines);
        const dealt = [deck.take(yes), deck.take(yes), deck.take(yes), deck.take(yes)];
        expect(dealt.map((l) => (l?.kind === "draft" ? l.draft : l?.ask))).toEqual(["one", "once?", "again?", "two"]);
        expect(deck.pass()).toBe(1);
    });

    it("skips a line the room has no space for, and keeps it for later", () => {
        const deck = createDeck(lines);
        const noQuestions = (l: Line) => l.kind === "draft";
        expect(deck.take(noQuestions)).toMatchObject({ draft: "one" });
        expect(deck.take(noQuestions)).toMatchObject({ draft: "two" });
        expect(deck.take(noQuestions)).toBeNull();
        expect(deck.take(yes)).toMatchObject({ ask: "once?" });
    });

    it("brings back drafts and only the questions marked again on later passes", () => {
        const deck = createDeck(lines, () => 0.5);
        for (let i = 0; i < 4; i++) deck.take(yes);
        const second = [deck.take(yes), deck.take(yes), deck.take(yes)];
        expect(deck.pass()).toBe(2);
        const names = second.map((l) => (l?.kind === "draft" ? l.draft : l?.ask)).sort();
        expect(names).toEqual(["again?", "one", "two"]);
        // and the pass after that deals the same three again
        expect(deck.take(yes)).not.toBeNull();
        expect(deck.pass()).toBe(3);
    });

    it("deals nothing when everything is switched off", () => {
        const deck = createDeck([draft({ on: false })]);
        expect(deck.take(yes)).toBeNull();
        expect(deck.pass()).toBe(0);
    });
});

describe("the meter", () => {
    it("drains as agents type and names the hungriest", () => {
        const meter = createMeter(4, 1);
        expect(meter.left()).toBe(100);
        expect(meter.hungriest()).toBeNull();
        expect(meter.spend(0, 10)).toBe(false);
        expect(meter.spend(2, 30)).toBe(false);
        expect(meter.left()).toBe(60);
        expect(meter.hungriest()).toEqual({ agent: 2, share: 75 });
    });

    it("stops everyone at zero, ignores typing while limited, and starts clean after a reset", () => {
        const meter = createMeter(2, 1);
        expect(meter.spend(0, 99)).toBe(false);
        expect(meter.spend(1, 5)).toBe(true);
        expect(meter.limited()).toBe(true);
        expect(meter.left()).toBe(0);
        expect(meter.spend(1, 50)).toBe(false);
        expect(meter.hungriest()).toEqual({ agent: 0, share: 95 });
        meter.reset();
        expect(meter.limited()).toBe(false);
        expect(meter.left()).toBe(100);
        expect(meter.hungriest()).toBeNull();
    });

    it("a block runs out within a pass of the shipped lines, but not in the first few", () => {
        const typed = inPlay(LINES).reduce((sum, l) => sum + (l.kind === "draft" ? l.draft.length : 0), 0);
        const meter = createMeter(4);
        expect(meter.spend(0, 200)).toBe(false);
        expect(meter.spend(0, typed)).toBe(true);
    });
});
