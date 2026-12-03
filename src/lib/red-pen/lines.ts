import { FACTS } from "../facts";

/*
 * every line of the first screen's red pen act, in one list.
 *
 * the scripted agents type a draft somewhere on the first screen, and my caret
 * comes over and strikes it with a ruling; or an agent asks a question in the
 * margin and i press an answer. this file is all of those lines and nothing else.
 *
 * how to edit it:
 *   - switch a line off:  set `on: false`. it stays in the file and never plays.
 *   - change a line:      edit `draft` and `ruling` (or `ask` and `answers`).
 *   - add one of mine:    copy a line, set `by: "mike"`, write it.
 *   - reorder:            the first pass plays the list top to bottom, so move
 *                         lines around; later passes are shuffled.
 *
 * house rules, held by src/lib/red-pen/lines.test.ts: a ruling is lowercase and
 * mine, a draft can shout however it likes (it is not mine), nothing here names an
 * employer or a client, and any number about my work is read from the facts file.
 *
 * `where` is the spot on the first screen a draft is typed into:
 *   "above"       a small line over the headline (eyebrows, titles, greetings)
 *   "under"       a tagline under the headline
 *   "below"       under the lede (buttons, badges, widgets)
 *   "lede-start"  inside my lede, right before "full-stack"
 *   "lede-end"    tacked onto the end of my lede
 *   "headline"    the headline itself; only the "caps" act goes there
 *   "lede-comma"  the comma in my lede; only the "dash" act goes there
 * only one draft sits in a spot at a time; a line whose spot is taken waits.
 *
 * `look` dresses a draft: "eyebrow" (spaced mono caps), "plain", "tagline",
 * "quote", "badge" (a glowing pill), "button", "bubble" (a chat bubble),
 * "loading" (mono, with a progress bar). left out, it is plain text.
 *
 * `act` is for the four drafts that are more than typed text: "caps" capitalises
 * my headline, "bars" builds skills bars, "flap" builds a split-flap board, and
 * "dash" swaps my comma for an em dash. each can appear once.
 *
 * `then` makes something happen on the page after the ruling: "dog" brings sora
 * in, "ground" changes the page's ground to the answer, "probably" underlines
 * the last word of my lede.
 *
 * `by` says who wrote the line: "proto" is the 3 dec 2026 prototype, "neon" is
 * gemini neon's batch of the same night (scratch/portfolio-refresh/red-pen-lines-neon.md
 * in ccChat-general), "mike" is me.
 */

export type Where = "above" | "under" | "below" | "lede-start" | "lede-end" | "headline" | "lede-comma";
export type Look = "eyebrow" | "plain" | "tagline" | "quote" | "badge" | "button" | "bubble" | "loading";
export type Act = "caps" | "bars" | "flap" | "dash";
export type Source = "proto" | "neon" | "mike";

export type DraftLine = {
    kind: "draft";
    on: boolean;
    by: Source;
    /** what the agent types */
    draft: string;
    /** what i say when i strike it */
    ruling: string;
    where: Where;
    look?: Look;
    act?: Act;
    /** how the "ruled so far" list quotes the draft, when the typed text is not what it should quote */
    quoted?: string;
    then?: "dog";
};

export type QuestionLine = {
    kind: "question";
    on: boolean;
    by: Source;
    /** what the agent asks in the margin */
    ask: string;
    /** the answers on the buttons; the special value "grounds" offers every ground of the page */
    answers: ReadonlyArray<string> | "grounds";
    /** which answer i press, counted from 0; "current" for the ground the page is already on */
    mine: number | "current";
    /** the question as the "ruled so far" list repeats it */
    short: string;
    then?: "dog" | "ground" | "probably";
    /** asked again on later passes; without it a question is asked once a visit */
    again?: boolean;
};

export type Line = DraftLine | QuestionLine;

export const LINES: ReadonlyArray<Line> = [
    // ── on: the prototype's own lines and neon's ten, mixed so the first minute has both ──
    { kind: "draft", on: true, by: "proto", where: "above", look: "eyebrow", draft: "01 · ABOUT ME", ruling: "no eyebrows." },
    { kind: "draft", on: true, by: "proto", where: "lede-start", draft: "passionate, results-driven ", ruling: "who talks like this." },
    {
        kind: "question", on: true, by: "proto",
        ask: "the dog. does she go on the page?",
        answers: ["yes", "obviously"], mine: 1,
        short: "the dog?", then: "dog",
    },
    {
        kind: "draft", on: true, by: "proto", where: "below", act: "bars",
        draft: "react typescript synergy", quoted: "skills bars: react, typescript, synergy",
        ruling: "no skills bars.",
    },
    {
        kind: "draft", on: true, by: "proto", where: "headline", act: "caps",
        draft: "I Make Stuff.", ruling: "lowercase. always.",
    },
    { kind: "draft", on: true, by: "proto", where: "under", look: "tagline", draft: "that moves the needle and delights stakeholders", ruling: "it's just stuff." },
    { kind: "draft", on: true, by: "neon", where: "below", look: "badge", draft: "Built with OpenAI Sora", ruling: "sora is my dog. and the font.", then: "dog" },
    {
        kind: "draft", on: true, by: "proto", where: "lede-comma", act: "dash",
        draft: " —", quoted: "underneath — and", ruling: "a comma is fine.",
    },
    {
        kind: "question", on: true, by: "proto",
        ask: "which ground should the page sit on?",
        answers: "grounds", mine: "current",
        short: "the ground?", then: "ground", again: true,
    },
    { kind: "draft", on: true, by: "neon", where: "above", look: "plain", draft: "Open to exciting new opportunities 🚀", ruling: "normal opportunities are fine too." },
    {
        kind: "draft", on: true, by: "proto", where: "under", act: "flap",
        draft: "MIKE", quoted: "a split-flap board", ruling: "no departure boards.",
    },
    { kind: "draft", on: true, by: "proto", where: "lede-end", draft: " let's build something amazing together!", ruling: "the email is at the bottom." },
    { kind: "draft", on: true, by: "neon", where: "below", look: "loading", draft: "Loading portfolio... 87%", ruling: "it's text. just show it." },
    {
        kind: "question", on: true, by: "neon",
        ask: "you literally make a cookie banner. add one here?",
        answers: ["no", "no cookies here"], mine: 1,
        short: "a cookie banner?",
    },
    { kind: "draft", on: true, by: "neon", where: "under", look: "tagline", draft: "It's not just code — it's a craft.", ruling: "it's code." },
    { kind: "draft", on: true, by: "proto", where: "above", look: "plain", draft: "Welcome to my portfolio!", ruling: "they know where they are." },
    {
        kind: "question", on: true, by: "proto",
        ask: "the lede ends on “probably.” cut it?",
        answers: ["keep it", "keep it"], mine: 0,
        short: "“probably.”?", then: "probably",
    },
    { kind: "draft", on: true, by: "neon", where: "below", look: "bubble", draft: "💬 Hi! I'm Mike's AI assistant!", ruling: "that thing doesn't know me." },
    { kind: "draft", on: true, by: "proto", where: "under", look: "quote", draft: "“a true rockstar.” ★★★★★", ruling: "nobody said this." },
    { kind: "draft", on: true, by: "proto", where: "above", look: "plain", draft: "Full-Stack Ninja | Rockstar | 10x Engineer", ruling: "i'm one guy." },
    { kind: "draft", on: true, by: "proto", where: "below", look: "badge", draft: "✦ AI-powered ✦", ruling: "no glow." },
    { kind: "draft", on: true, by: "neon", where: "under", look: "tagline", draft: "Where form meets function", ruling: "where a div meets another div." },
    {
        kind: "question", on: true, by: "proto",
        ask: `tally has ${FACTS.tally.commits} commits. round it up to 100?`,
        answers: ["no", "no, and date it"], mine: 1,
        short: "round the numbers up?",
    },
    { kind: "draft", on: true, by: "neon", where: "above", look: "plain", draft: "Obsessed with clean architecture", ruling: "i'm a normal amount of interested." },
    { kind: "draft", on: true, by: "proto", where: "below", look: "button", draft: "Get Started Free →", ruling: "started with what." },
    {
        kind: "question", on: true, by: "neon",
        ask: "can the agents keep one exclamation mark?",
        answers: ["no", "okay, zero"], mine: 1,
        short: "one exclamation mark?",
    },
    { kind: "draft", on: true, by: "neon", where: "under", look: "tagline", draft: "Building the future, one commit at a time", ruling: "the last one was a grocery list." },

    // ── off: the rest of neon's batch, waiting for mike to read them. flip `on` to play one ──

    // buzzwords and titles
    { kind: "draft", on: false, by: "neon", where: "under", look: "tagline", draft: "Bridging the gap between design and code", ruling: "that's just doing both." },
    { kind: "draft", on: false, by: "neon", where: "above", look: "plain", draft: "Serial builder & indie hacker", ruling: "serial anything is bad." },
    { kind: "draft", on: false, by: "neon", where: "above", look: "plain", draft: "Thought leader in the AI space", ruling: "leading who." },
    { kind: "draft", on: false, by: "neon", where: "above", look: "plain", draft: "Creative technologist", ruling: "i write react." },
    { kind: "draft", on: false, by: "neon", where: "above", look: "plain", draft: "Digital artisan", ruling: "i don't own a kiln." },
    { kind: "draft", on: false, by: "neon", where: "above", look: "plain", draft: "Lifelong learner & problem solver", ruling: "that's just being alive." },

    // ai filler
    { kind: "draft", on: false, by: "neon", where: "under", look: "tagline", draft: "Let's delve into my work", ruling: "nobody says delve." },
    { kind: "draft", on: false, by: "neon", where: "under", look: "tagline", draft: "In today's fast-paced digital landscape", ruling: "you're stalling." },
    { kind: "draft", on: false, by: "neon", where: "below", look: "plain", draft: "Crafted with ❤️ and passion", ruling: "typed on a keyboard." },
    { kind: "draft", on: false, by: "neon", where: "under", look: "tagline", draft: "A seamless, intuitive, frictionless experience", ruling: "three words for “it works”." },
    { kind: "draft", on: false, by: "neon", where: "below", look: "bubble", draft: "Great question! Here are 5 highlights:", ruling: "nobody asked you." },
    { kind: "draft", on: false, by: "neon", where: "under", look: "tagline", draft: "Empowering users to unlock their potential", ruling: "it's a font picker." },
    { kind: "draft", on: false, by: "neon", where: "under", look: "tagline", draft: "A testament to modern web craftsmanship", ruling: "put the quill down." },

    // buttons, popups and growth
    { kind: "draft", on: false, by: "neon", where: "below", look: "button", draft: "Subscribe to my newsletter! ✉️", ruling: "there is no newsletter." },
    { kind: "draft", on: false, by: "neon", where: "below", look: "button", draft: "Book a 15-minute discovery call", ruling: "what are we discovering." },
    { kind: "draft", on: false, by: "neon", where: "below", look: "badge", draft: "Join 10,000+ people on the waitlist", ruling: "there is no line." },
    { kind: "draft", on: false, by: "neon", where: "below", look: "button", draft: "Share this portfolio on LinkedIn", ruling: "please don't." },
    { kind: "draft", on: false, by: "neon", where: "below", look: "button", draft: "Enter your email to view projects", ruling: "just scroll down." },
    { kind: "draft", on: false, by: "neon", where: "below", look: "badge", draft: "🔥 Only 2 spots left this month!", ruling: "this isn't a mattress sale." },
    { kind: "draft", on: false, by: "neon", where: "below", look: "button", draft: "Book a Demo", ruling: "the links are right below." },
    { kind: "draft", on: false, by: "neon", where: "below", look: "bubble", draft: "Wait! Before you go...", ruling: "let them leave." },

    // fake proof and inflated numbers
    { kind: "draft", on: false, by: "neon", where: "under", look: "quote", draft: "As seen in TechCrunch · Forbes · Wired", ruling: "none of them know me." },
    { kind: "draft", on: false, by: "neon", where: "under", look: "quote", draft: "“Changed our entire workflow.” — Founder", ruling: "which founder." },
    { kind: "draft", on: false, by: "neon", where: "under", look: "quote", draft: "Trusted by Fortune 500 teams", ruling: "trusted by one household for groceries." },
    { kind: "draft", on: false, by: "neon", where: "above", look: "plain", draft: "Built by a world-class team", ruling: "the dog doesn't push commits." },
    {
        kind: "draft", on: false, by: "neon", where: "under", look: "tagline",
        draft: "100+ curated internet radio stations",
        ruling: `it's ${FACTS.radio.stations}. count them.`,
    },
    {
        kind: "draft", on: false, by: "neon", where: "under", look: "tagline",
        draft: "1,500+ hand-picked fonts",
        ruling: `${FACTS.fonts.families.toLocaleString("en-US")}, and a script measured them.`,
    },
    { kind: "draft", on: false, by: "neon", where: "below", look: "badge", draft: "99.99% uptime across all projects", ruling: "one of them is retired." },
    { kind: "draft", on: false, by: "neon", where: "below", look: "badge", draft: "Award-winning interfaces 🏆", ruling: "name one award." },

    // design and ui tics
    { kind: "draft", on: false, by: "neon", where: "above", look: "eyebrow", draft: "> whoami_ (type 'help')", ruling: "not doing a fake terminal." },
    { kind: "draft", on: false, by: "neon", where: "below", look: "badge", draft: "Built with Next.js & Tailwind", ruling: "neither of those is in here." },
    { kind: "draft", on: false, by: "neon", where: "above", look: "eyebrow", draft: "backdrop-filter: blur(40px)", ruling: "my firefox will catch fire." },
    { kind: "draft", on: false, by: "neon", where: "below", look: "button", draft: "CLICK HERE TO EXPLORE MY WORK", ruling: "lower your voice." },
    { kind: "draft", on: false, by: "neon", where: "below", look: "loading", draft: "♪ Now playing: lo-fi beats (autoplay)", ruling: "never ambush people with audio." },
    { kind: "draft", on: false, by: "neon", where: "under", look: "tagline", draft: "🚀 🔥 💡 🎯 ⚡", ruling: "five emoji, zero words." },
    { kind: "draft", on: false, by: "neon", where: "below", look: "plain", draft: "© 2026 Mike Labs", ruling: "it's one desk, not a lab." },

    // about me and my projects
    { kind: "draft", on: false, by: "neon", where: "under", look: "tagline", draft: "Autonomous multi-agent orchestration platform", ruling: "it's a backlog i talk back to." },
    { kind: "draft", on: false, by: "neon", where: "under", look: "tagline", draft: "Proprietary token-to-meter formula", ruling: "there isn't one. tally says so." },
    { kind: "draft", on: false, by: "neon", where: "under", look: "quote", draft: "Real customer stories: Tomáš & Bára", ruling: "they're made up. say so." },
    { kind: "draft", on: false, by: "neon", where: "under", look: "tagline", draft: "Font Tinder: Inter vs Roboto", ruling: "the names are hidden on purpose." },
    { kind: "draft", on: false, by: "neon", where: "under", look: "tagline", draft: "Custom Electron app, built from scratch", ruling: "it's a fork. upstream built it." },
    { kind: "draft", on: false, by: "neon", where: "under", look: "tagline", draft: "Reader: endless personalized content feed", ruling: "the whole point is that it ends." },

    // questions
    { kind: "question", on: false, by: "neon", ask: "add a contact form?", answers: ["no", "email is already a form"], mine: 1, short: "a contact form?" },
    { kind: "question", on: false, by: "neon", ask: "add a reading progress bar?", answers: ["no", "there's a scrollbar"], mine: 1, short: "a progress bar?" },
    { kind: "question", on: false, by: "neon", ask: "capitalise your own name at least?", answers: ["no", "still no"], mine: 1, short: "capitalise my name?" },
    { kind: "question", on: false, by: "neon", ask: "give sora a cute line about the weather?", answers: ["no", "just the dog"], mine: 1, short: "a line for sora?" },
    { kind: "question", on: false, by: "neon", ask: "the cc-bench test was inconclusive. cut that line?", answers: ["no", "keep the honest part"], mine: 1, short: "cut the inconclusive test?" },
    { kind: "question", on: false, by: "neon", ask: "say “over 2.5 years” for the remote contract?", answers: ["no", "two and a half"], mine: 1, short: "“over 2.5 years”?" },
    { kind: "question", on: false, by: "neon", ask: "make people sign up to try the apps?", answers: ["no", "just let them open it"], mine: 1, short: "a sign-up wall?" },
    { kind: "question", on: false, by: "neon", ask: "add a pulsing green “available” dot?", answers: ["no", "nothing blinks"], mine: 1, short: "a pulsing dot?" },
    { kind: "question", on: false, by: "neon", ask: "let the five-hour meter stop us mid-word?", answers: ["yes", "especially mid-word"], mine: 1, short: "stop them mid-word?" },
    { kind: "question", on: false, by: "neon", ask: "let visitors strike out our drafts too?", answers: ["yes", "hand them the pen"], mine: 1, short: "can visitors strike drafts?" },
];

/** the four scripted agents, in the order they join. a narrow screen gets the first three */
export const AGENTS: ReadonlyArray<{ name: string; ink: 1 | 2 | 3 | 4 }> = [
    { name: "make it pop", ink: 1 },
    { name: "seo pass", ink: 2 },
    { name: "cv keywords", ink: 3 },
    { name: "engagement", ink: 4 },
];
