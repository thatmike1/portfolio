import { describe, expect, it } from "vitest";
import { ACT_SPOT, createDeck, createMeter, inPlay, problems, quoteOf } from "./deck";
import { AGENTS, LINES } from "./lines";
import type { DraftLine, Line, QuestionLine } from "./lines";

const draft = (over: Partial<DraftLine> = {}): DraftLine => ({
    kind: "draft", on: true, by: "mike", where: "above", draft: "Hello", ruling: "no.", ...over,
});
const question = (over: Partial<QuestionLine> = {}): QuestionLine => ({
    kind: "question", on: true, by: "mike", ask: "add a thing?", answers: ["no", "still no"], mine: 1, short: "a thing?", ...over,
});

describe("the lines file", () => {
    it("has nothing wrong with it, switched-off lines included", () => {
        expect(problems(LINES)).toEqual([]);
    });

    it("plays lines from the prototype and from neon, and keeps a pile switched off", () => {
        // no counts here: which lines are on is mike's to change, one switch at a time
        const on = inPlay(LINES);
        expect(on.some((l) => l.by === "neon")).toBe(true);
        expect(on.some((l) => l.by === "proto")).toBe(true);
        expect(LINES.some((l) => !l.on)).toBe(true);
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
        expect(problems([draft({ draft: "x".repeat(47) })])[0]).toContain("“above” holds 46");
    });

    it("keeps each act in its own spot, once", () => {
        expect(problems([draft({ act: "caps", where: "above" })])[0]).toContain(`typed into “${ACT_SPOT.caps}”`);
        expect(problems([draft({ where: "headline" })])[0]).toContain("only for its act");
        const twice = [draft({ act: "bars", where: "below" }), draft({ act: "bars", where: "below" })];
        expect(problems(twice)).toEqual(["the “bars” act is switched on 2 times; it can play once"]);
        // the second one switched off is fine: it never plays
        expect(problems([twice[0], { ...twice[1], on: false }])).toEqual([]);
    });

    it("holds a question to answers i could press", () => {
        expect(problems([question({ answers: ["no"] , mine: 0})])[0]).toContain("needs two answers");
        expect(problems([question({ mine: 2 })])[0]).toContain("has to be one of its answers");
        expect(problems([question({ answers: ["No", "no"] })])[0]).toContain("lowercase");
        expect(problems([question({ then: "ground" })])[0]).toContain("only a question whose answers are the grounds");
        expect(problems([question({ answers: "grounds", mine: 0, then: "ground" })])[0]).toContain('answered with "current"');
        expect(problems([question({ answers: "grounds", mine: "current", then: "ground" })])).toEqual([]);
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
        draft({ draft: "two", where: "below" }),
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

    it("quotes a draft by its own words unless it says otherwise", () => {
        expect(quoteOf(draft({ draft: " hi " }))).toBe("hi");
        expect(quoteOf(draft({ quoted: "a board" }))).toBe("a board");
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

    it("one pass of the shipped lines costs about a block, so the limit shows up without taking over", () => {
        const typed = inPlay(LINES).reduce((sum, l) => sum + (l.kind === "draft" ? l.draft.length : l.ask.length), 0);
        const meter = createMeter(4);
        meter.spend(0, typed);
        // somewhere between most of a block and a block and a half
        expect(typed * 0.155).toBeGreaterThan(70);
        expect(typed * 0.155).toBeLessThan(160);
    });
});
