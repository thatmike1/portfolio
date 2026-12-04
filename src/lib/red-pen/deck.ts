import type { Act, DraftLine, Line, Where } from "./lines";

/*
 * the parts of the red pen act that are rules, not choreography: which lines are
 * in play, what is wrong with a line somebody wrote, which line an idle agent
 * picks up next, and how the five-hour meter drains. no dom in here, so the tests
 * can hold all of it
 */

/** how long a typed draft may be per spot before it runs off a phone */
export const MAX_DRAFT: Record<Where, number> = {
    above: 46,
    under: 56,
    below: 46,
    "lede-start": 32,
    "lede-end": 44,
    headline: 20,
    "lede-comma": 4,
};

/** the spot each act has to be typed into */
export const ACT_SPOT: Record<Act, Where> = {
    caps: "headline",
    dash: "lede-comma",
    bars: "below",
    flap: "under",
};

const MAX_ASK = 64;
const MAX_ANSWER = 26;

const lower = (s: string) => s === s.toLowerCase();

/** the lines that play: everything switched on */
export function inPlay(lines: ReadonlyArray<Line>): Line[] {
    return lines.filter((line) => line.on);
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
            if (!line.ruling.trim()) out.push(`${name} has no ruling`);
            if (!lower(line.ruling)) out.push(`${name}: the ruling is mine, so it is lowercase`);
            if (line.draft.length > MAX_DRAFT[line.where])
                out.push(`${name} is ${line.draft.length} characters; “${line.where}” holds ${MAX_DRAFT[line.where]}`);
            if (line.act) {
                if (ACT_SPOT[line.act] !== line.where)
                    out.push(`${name}: the “${line.act}” act is typed into “${ACT_SPOT[line.act]}”, not “${line.where}”`);
                if (line.on) acts.set(line.act, (acts.get(line.act) ?? 0) + 1);
            } else if (line.where === "headline" || line.where === "lede-comma") {
                out.push(`${name}: “${line.where}” is only for its act`);
            }
        } else {
            const name = `question “${line.ask}”`;
            if (!line.ask.trim()) out.push("a question has no text");
            if (line.ask.length > MAX_ASK) out.push(`${name} is ${line.ask.length} characters; the margin holds ${MAX_ASK}`);
            if (!line.short.trim()) out.push(`${name} has no short form for the ruled list`);
            if (!lower(line.short)) out.push(`${name}: the short form is lowercase`);
            if (line.answers === "grounds") {
                if (line.mine !== "current") out.push(`${name}: a question about the grounds is answered with "current"`);
                if (line.then !== "ground") out.push(`${name}: a question about the grounds has to change the ground`);
            } else {
                if (line.answers.length < 2) out.push(`${name} needs two answers`);
                if (line.mine === "current" || line.mine < 0 || line.mine >= line.answers.length)
                    out.push(`${name}: “mine” has to be one of its answers, counted from 0`);
                if (line.then === "ground") out.push(`${name}: only a question whose answers are the grounds can change the ground`);
                for (const answer of line.answers) {
                    if (!answer.trim()) out.push(`${name} has an empty answer`);
                    if (!lower(answer)) out.push(`${name}: the answer “${answer}” is mine, so it is lowercase`);
                    if (answer.length > MAX_ANSWER) out.push(`${name}: the answer “${answer}” is longer than a button holds`);
                }
            }
        }
    }
    for (const [act, count] of acts) {
        if (count > 1) out.push(`the “${act}” act is switched on ${count} times; it can play once`);
    }
    return out;
}

/** what a draft is quoted as in the "ruled so far" list */
export const quoteOf = (line: DraftLine): string => line.quoted ?? line.draft.trim();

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
     * the next line an agent may start: the first one left in this pass that the
     * room has space for. null when nothing fits right now (every free line's spot
     * is taken, or the margin is full of questions), or when nothing is switched on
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

/** how much of the block one typed character costs: a pass of the list costs a little over one block */
export const CHARACTER_COST = 0.155;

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
