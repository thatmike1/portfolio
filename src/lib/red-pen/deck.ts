import type { Act, Line, Spot } from "./lines";

/*
 * the parts of the red pen act that are rules, not choreography: which lines are
 * in play, what is wrong with a line somebody wrote, which line an idle agent
 * picks up next, and how the five-hour meter drains. no dom in here, so the tests
 * can hold all of it
 */

/** how long a draft may be, and a ruling beside it: together they are one row on a laptop */
export const MAX_DRAFT = 46;
export const MAX_RULING = 40;
const MAX_ASK = 64;
const MAX_WHY = 72;
const MAX_ANSWER = 26;

/** the spot an act has to be written at */
export const ACT_SPOT: Record<Act, Spot> = { caps: "make", bars: "below" };

const lower = (s: string) => s === s.toLowerCase();

/** the lines that play: everything switched on */
export function inPlay(lines: ReadonlyArray<Line>): Line[] {
    return lines.filter((line) => line.on);
}

/** what is wrong with a draft and its ruling, wherever they are written down */
function pairProblems(name: string, draft: string, ruling: string): string[] {
    const out: string[] = [];
    if (!ruling.trim()) out.push(`${name} has no ruling`);
    if (!lower(ruling)) out.push(`${name}: the ruling is mine, so it is lowercase`);
    if (draft.length > MAX_DRAFT) out.push(`${name} is ${draft.length} characters; a row holds ${MAX_DRAFT}`);
    if (ruling.length > MAX_RULING) out.push(`${name}: the ruling is ${ruling.length} characters; a row holds ${MAX_RULING}`);
    return out;
}

/**
 * everything wrong with the list, one sentence per problem, naming the line by
 * its own words. an empty answer means the list can play. lines switched off are
 * checked too, so flipping one on never breaks the page
 */
export function problems(lines: ReadonlyArray<Line>): string[] {
    const out: string[] = [];
    const acts = new Map<Act, number>();
    for (const line of lines) {
        if (line.kind === "draft") {
            const name = `draft “${line.draft.trim()}”`;
            if (!line.draft.trim()) out.push("a draft has no text");
            out.push(...pairProblems(name, line.draft, line.ruling));
            if (line.look && line.at !== "below") out.push(`${name}: a look is for what goes “below”`);
            if (line.act) {
                if (ACT_SPOT[line.act] !== line.at)
                    out.push(`${name}: the “${line.act}” act is written at “${ACT_SPOT[line.act]}”, not “${line.at}”`);
                if (line.on) acts.set(line.act, (acts.get(line.act) ?? 0) + 1);
            }
            continue;
        }
        const name = `question “${line.ask}”`;
        if (!line.ask.trim()) out.push("a question has no text");
        if (line.ask.length > MAX_ASK) out.push(`${name} is ${line.ask.length} characters; the margin holds ${MAX_ASK}`);
        if ((line.why ?? "").length > MAX_WHY) out.push(`${name}: the reason is longer than ${MAX_WHY} characters`);
        if (!line.short.trim()) out.push(`${name} has no short form for the record`);
        if (!lower(line.short)) out.push(`${name}: the short form is lowercase`);
        if (line.answers === "grounds") {
            if (line.mine !== "current") out.push(`${name}: a question about the grounds is answered with "current"`);
            if (line.then !== "ground") out.push(`${name}: a question about the grounds has to change the ground`);
            continue;
        }
        if (line.answers.length < 2) out.push(`${name} needs two answers`);
        const mine = line.mine === "current" ? undefined : line.answers[line.mine];
        if (!mine) out.push(`${name}: “mine” has to be one of its answers, counted from 0`);
        else if (mine.draft) out.push(`${name}: the answer i give myself is not the wrong one`);
        if (line.then === "ground") out.push(`${name}: only a question whose answers are the grounds can change the ground`);
        for (const { say, draft, ruling } of line.answers) {
            if (!say.trim()) out.push(`${name} has an empty answer`);
            if (!lower(say)) out.push(`${name}: the answer “${say}” is lowercase`);
            if (say.length > MAX_ANSWER) out.push(`${name}: the answer “${say}” is longer than a button holds`);
            if (draft) out.push(...pairProblems(`${name}: “${draft}”`, draft, ruling ?? ""));
            else if (ruling) out.push(`${name}: “${say}” has a ruling and nothing to rule on`);
        }
    }
    for (const [act, count] of acts) {
        if (count > 1) out.push(`the “${act}” act is switched on ${count} times; it can play once`);
    }
    return out;
}

function shuffled<T>(items: T[], random: () => number): T[] {
    const a = items.slice();
    for (let i = a.length - 1; i > 0; i--) {
        const j = Math.floor(random() * (i + 1));
        [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
}

export type Deck = {
    /**
     * the next line that may start: the first one left in this pass that the room has
     * space for. null when nothing fits right now, or when nothing is switched on
     */
    take(fits: (line: Line) => boolean): Line | null;
    /** how many passes have been dealt, the first included */
    pass(): number;
};

/**
 * the first pass plays the list in written order. after that the drafts come back
 * shuffled, with only the questions marked `again`: a question i already answered
 * is not asked twice in one visit
 */
export function createDeck(lines: ReadonlyArray<Line>, random: () => number = Math.random): Deck {
    const all = inPlay(lines);
    let pool = all.slice();
    let passes = all.length ? 1 : 0;
    return {
        take(fits) {
            if (!all.length) return null;
            if (!pool.length) {
                pool = shuffled(
                    all.filter((line) => line.kind === "draft" || line.again),
                    random,
                );
                if (!pool.length) return null;
                passes += 1;
            }
            const index = pool.findIndex(fits);
            if (index === -1) return null;
            return pool.splice(index, 1)[0];
        },
        pass: () => passes,
    };
}

export type Meter = {
    /** what is left of the block, 0 to 100 */
    left(): number;
    limited(): boolean;
    /**
     * an agent typed `count` characters. returns true when that spent the last of
     * the block: everyone stops until reset() is called
     */
    spend(agent: number, count: number): boolean;
    /** the agent that ate the most, and its share of everything eaten, 0 to 100; null before anyone typed */
    hungriest(): { agent: number; share: number } | null;
    /** a new block: full budget, nobody has eaten anything */
    reset(): void;
};

/** how much of the block one written character costs: a block lasts about a minute and a half */
export const CHARACTER_COST = 0.16;

/**
 * the five-hour block, sped up: it drains as the agents type and does not care
 * who is mid-word when it runs out. while limited, spending does nothing
 */
export function createMeter(agents: number, cost: number = CHARACTER_COST): Meter {
    let budget = 100;
    let limited = false;
    let eaten = Array.from({ length: agents }, () => 0);
    return {
        left: () => Math.max(0, budget),
        limited: () => limited,
        spend(agent, count) {
            if (limited || count <= 0) return false;
            budget -= count * cost;
            if (agent >= 0 && agent < eaten.length) eaten[agent] += count;
            if (budget <= 0) {
                budget = 0;
                limited = true;
                return true;
            }
            return false;
        },
        hungriest() {
            const total = eaten.reduce((sum, n) => sum + n, 0);
            if (!total) return null;
            let top = 0;
            for (let i = 1; i < eaten.length; i++) if (eaten[i] > eaten[top]) top = i;
            return { agent: top, share: Math.round((eaten[top] / total) * 100) };
        },
        reset() {
            budget = 100;
            limited = false;
            eaten = eaten.map(() => 0);
        },
    };
}
