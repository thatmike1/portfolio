import { FACTS } from "../facts";

/*
 * every line of the first screen's red pen act, in one place.
 *
 * the scripted agents write drafts between the lines of my own words, and my pen
 * strikes each one out and writes a ruling beside it; or an agent gets stuck and
 * asks me something in the margin. this file is those lines and nothing else.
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
 * `at` is where a draft goes:
 *   "above"      over the headline (titles, greetings, eyebrows)
 *   "below"      under the paragraph (buttons, badges, widgets), dressed by `look`
 *   a phrase     one of PHRASES: between the lines, over (or under) that phrase of mine
 * a row holds one mark at a time. a pair too wide for the screen it is on sits out.
 *
 * `agent` is who writes it; left out, whoever is free does.
 *
 * `act` is for the two drafts that are more than typed text: "caps" capitalises my
 * headline, "bars" builds skills bars. each can be on once.
 *
 * an answer to a question can carry a `draft` and a `ruling`: it is the wrong answer,
 * the agent does it on the page, and i strike it out with a word for whoever said yes.
 *
 * `then` makes something happen on the page: "dog" brings sora in, "ground" changes
 * the page's ground to the answer, "closer" underlines the closing words of my lede.
 *
 * `by` says who wrote the line: "astra" is gpt-6.3-astra's batch of 23 dec 2026,
 * "proto" the 3 dec 2026 prototype, "neon" gemini neon's batch of the same night,
 * "mike" is me.
 */

/** the phrases of mine an agent can write at, and a visitor can try to cross out */
export const PHRASES = [
    "make",
    "stuff",
    "i'm mike",
    "full-stack",
    "product engineer",
    "czechia",
    "apps",
    "small tools",
    "singing dog",
    "whole slice",
    "enough time",
    "anything work",
    "except printers",
] as const;
export type Phrase = (typeof PHRASES)[number];

export type Spot = "above" | "below" | Phrase;
export type Look = "plain" | "quote" | "badge" | "button" | "bubble" | "loading";
export type Act = "caps" | "bars";
export type Source = "proto" | "neon" | "astra" | "mike";

/** the four scripted agents. `ink` is the token their words are written in */
export const AGENTS = [
    { name: "make it pop", ink: 1 },
    { name: "seo pass", ink: 2 },
    { name: "cv keywords", ink: 3 },
    { name: "engagement", ink: 4 },
] as const;
export type AgentName = (typeof AGENTS)[number]["name"];

export type DraftLine = {
    kind: "draft";
    on: boolean;
    by: Source;
    agent?: AgentName;
    /** what the agent writes */
    draft: string;
    /** what i write when i strike it */
    ruling: string;
    at: Spot;
    look?: Look;
    act?: Act;
    then?: "dog";
};

export type Answer = {
    /** the words on the button */
    say: string;
    /** the wrong answer only: what the agent then puts on the page, and what i write over it */
    draft?: string;
    ruling?: string;
};

export type QuestionLine = {
    kind: "question";
    on: boolean;
    by: Source;
    agent?: AgentName;
    /** what the agent needs me for */
    ask: string;
    /** its reason, in a line */
    why?: string;
    /** the answers on the buttons; the special value "grounds" offers every ground of the page */
    answers: ReadonlyArray<Answer> | "grounds";
    /** which answer i press, counted from 0; "current" for the ground the page is already on */
    mine: number | "current";
    /** the question as the record repeats it */
    short: string;
    then?: "dog" | "ground" | "closer";
    /** asked again on later passes; without it a question is asked once a visit */
    again?: boolean;
};

export type Line = DraftLine | QuestionLine;

export const LINES: ReadonlyArray<Line> = [
    // ── on, in the order the first pass plays them ──
    { kind: "draft", on: true, by: "astra", agent: "make it pop", at: "above", draft: "Previously on thatmike1.dev…", ruling: "you haven't missed anything." },
    { kind: "draft", on: true, by: "astra", agent: "make it pop", at: "stuff", draft: "unforgettable experiences", ruling: "one's a size chart." },
    { kind: "draft", on: true, by: "astra", agent: "engagement", at: "i'm mike", draft: "Hi, {{first_name}}", ruling: "i was going to go first." },
    { kind: "draft", on: true, by: "neon", agent: "make it pop", at: "below", look: "badge", draft: "Built with OpenAI Sora", ruling: "sora is my dog. and the font.", then: "dog" },
    { kind: "draft", on: true, by: "astra", agent: "seo pass", at: "except printers", draft: "printer repair near me", ruling: "don't send them here." },
    {
        kind: "question", on: true, by: "astra", agent: "make it pop",
        ask: "fixed the typo. tidy up the headline too?",
        why: "i could give each word its own slide.",
        answers: [{ say: "just the typo" }, { say: "give it a spin", draft: "‹ i ›   Slide 1 of 3", ruling: "you can swipe for the verb." }],
        mine: 0, short: "a carousel?",
    },
    { kind: "draft", on: true, by: "astra", agent: "cv keywords", at: "make", draft: "spearhead the creation of", ruling: "i like the four-letter one." },
    { kind: "draft", on: true, by: "astra", agent: "seo pass", at: "full-stack", draft: "full stack, fullstack", ruling: "that's all three spellings." },
    { kind: "draft", on: true, by: "astra", agent: "engagement", at: "below", look: "button", draft: "Skip intro", ruling: "you've read it now." },
    { kind: "draft", on: true, by: "astra", agent: "cv keywords", at: "singing dog", draft: "classically trained vocalist", ruling: "she gave me one bark." },
    { kind: "draft", on: true, by: "proto", agent: "cv keywords", at: "above", draft: "Full-Stack Ninja | Rockstar | 10x Engineer", ruling: "i'm one guy." },
    {
        kind: "question", on: true, by: "proto", agent: "make it pop",
        ask: "the dog. does she go on the page?",
        why: "i've got a photo and a free corner.",
        answers: [{ say: "yes" }, { say: "obviously" }],
        mine: 1, short: "the dog?", then: "dog",
    },
    { kind: "draft", on: true, by: "astra", agent: "cv keywords", at: "small tools", draft: "enterprise solutions", ruling: "one's a radio dial." },
    { kind: "draft", on: true, by: "proto", agent: "cv keywords", at: "below", act: "bars", draft: "react typescript synergy", ruling: "no skills bars." },
    {
        kind: "question", on: true, by: "astra", agent: "seo pass",
        ask: "the test for your name failed. update the test?",
        why: "i can make it expect what the page says now.",
        answers: [{ say: "fix the page" }, { say: "make it green", draft: "hi, i'm undefined.", ruling: "you can still call me mike." }],
        mine: 0, short: "update the test?",
    },
    { kind: "draft", on: true, by: "astra", agent: "cv keywords", at: "enough time", draft: "a tight deadline", ruling: "nice try." },
    { kind: "draft", on: true, by: "astra", agent: "make it pop", at: "above", draft: "Mike Pšenčík presents", ruling: "a paragraph." },
    { kind: "draft", on: true, by: "astra", agent: "cv keywords", at: "below", look: "badge", draft: "Verified Human", ruling: "signed by a script." },
    { kind: "draft", on: true, by: "astra", agent: "seo pass", at: "czechia", draft: "near you", ruling: "depends where you are." },
    { kind: "draft", on: true, by: "proto", agent: "cv keywords", at: "make", act: "caps", draft: "I Make Stuff.", ruling: "lowercase. always." },
    {
        kind: "question", on: true, by: "astra", agent: "cv keywords",
        ask: "can i mark the contact button done?",
        why: "it looks right. i haven't clicked it.",
        answers: [{ say: "ship it", draft: "Contact Mike → localhost:3000", ruling: "you'll have to come over." }, { say: "click it first" }],
        mine: 1, short: "contact button done?",
    },
    { kind: "draft", on: true, by: "astra", agent: "make it pop", at: "anything work", draft: "the impossible possible", ruling: "read the next sentence." },
    { kind: "draft", on: true, by: "astra", agent: "seo pass", at: "below", look: "plain", draft: "People also ask: Who is Mike?", ruling: "i'm mid-answer." },
    { kind: "draft", on: true, by: "astra", agent: "make it pop", at: "whole slice", draft: "entire pie", ruling: "other people get some." },
    { kind: "draft", on: true, by: "astra", agent: "cv keywords", at: "above", draft: "In his own words", ruling: "you're in them." },
    { kind: "draft", on: true, by: "proto", agent: "cv keywords", at: "stuff", draft: "that delights stakeholders", ruling: "it's just stuff." },
    {
        kind: "question", on: true, by: "astra", agent: "engagement",
        ask: "can i quote whoever clicks the next button?",
        why: "we need a testimonial. i'll use their exact words.",
        answers: [{ say: "absolutely", draft: "“absolutely” — you, just now", ruling: "to be fair, you did say that." }, { say: "leave them out of it" }],
        mine: 1, short: "quote the visitor?",
    },
    { kind: "draft", on: true, by: "astra", agent: "make it pop", at: "below", look: "quote", draft: "“woof” — sora", ruling: "that's the entire vocal track." },
    { kind: "draft", on: true, by: "astra", agent: "cv keywords", at: "product engineer", draft: "visionary", ruling: "i do the tickets too." },
    { kind: "draft", on: true, by: "neon", agent: "cv keywords", at: "above", draft: "Open to exciting new opportunities 🚀", ruling: "normal opportunities are fine too." },
    {
        kind: "question", on: true, by: "astra", agent: "make it pop",
        ask: "can i approve my own edits from now on?",
        why: "i've reviewed my work and i like it.",
        answers: [{ say: "allow always", draft: "Approved by make it pop", ruling: "you've made it its own manager." }, { say: "ask every time" }],
        mine: 1, short: "approve its own edits?",
    },
    { kind: "draft", on: true, by: "astra", agent: "engagement", at: "except printers", draft: "even printers", ruling: "you can take that call." },
    { kind: "draft", on: true, by: "astra", agent: "cv keywords", at: "below", look: "button", draft: "Print résumé", ruling: "did you read the last bit." },
    {
        kind: "question", on: true, by: "proto", agent: "make it pop",
        ask: "which ground should the page sit on?",
        why: "i'd have gone with a gradient.",
        answers: "grounds", mine: "current",
        short: "the ground?", then: "ground", again: true,
    },
    { kind: "draft", on: true, by: "astra", agent: "make it pop", at: "apps", draft: "apps that change lives", ruling: "let's start with fonts." },
    { kind: "draft", on: true, by: "astra", agent: "seo pass", at: "above", draft: "Home › About › Team › Mike", ruling: "it's a short walk." },
    { kind: "draft", on: true, by: "astra", agent: "seo pass", at: "below", look: "plain", draft: "Did you mean: i make things?", ruling: "pretty sure i meant stuff." },
    { kind: "draft", on: true, by: "proto", agent: "cv keywords", at: "full-stack", draft: "passionate, results-driven", ruling: "who talks like this." },
    {
        kind: "question", on: true, by: "astra", agent: "seo pass",
        ask: "should i turn your intro into an faq?",
        why: "people type whole questions into search now.",
        answers: [{ say: "keep the intro" }, { say: "answer everything", draft: "Q. Does Mike make stuff? A. Yes.", ruling: "you've made a short story longer." }],
        mine: 0, short: "make it an faq?",
    },
    { kind: "draft", on: true, by: "astra", agent: "seo pass", at: "singing dog", draft: "singing dog for sale", ruling: "i'm selling the card." },
    { kind: "draft", on: true, by: "astra", agent: "engagement", at: "below", look: "bubble", draft: "Can I send you notifications?", ruling: "what, every time i make stuff?" },
    { kind: "draft", on: true, by: "neon", agent: "make it pop", at: "make", draft: "It's not just code — it's a craft.", ruling: "it's code." },
    { kind: "draft", on: true, by: "astra", agent: "engagement", at: "above", draft: "Estimated reading time: 1 min", ruling: "depends who has the pen." },
    {
        kind: "question", on: true, by: "astra", agent: "cv keywords",
        ask: "add a headshot next to your name?",
        why: "i can grab a still of the lead from the film.",
        answers: [{ say: "use the star", draft: "Mike Pšenčík · Havanese", ruling: "you picked the one in antlers." }, { say: "skip the headshot" }],
        mine: 1, short: "a headshot?",
    },
    { kind: "draft", on: true, by: "astra", agent: "make it pop", at: "below", look: "loading", draft: "Optimizing for mobile…", ruling: "bit late to be doing that." },
    { kind: "draft", on: true, by: "astra", agent: "engagement", at: "stuff", draft: "stuff you'll want to share", ruling: "they've just met me." },
    { kind: "draft", on: true, by: "neon", agent: "seo pass", at: "above", draft: "Obsessed with clean architecture", ruling: "i'm a normal amount of interested." },
    { kind: "draft", on: true, by: "astra", agent: "make it pop", at: "below", look: "quote", draft: "“i make stuff.” — mike", ruling: "bit early for a pull quote." },
    {
        kind: "question", on: true, by: "astra", agent: "engagement",
        ask: "give people a deadline to get in touch?",
        why: "i've got a countdown ready. just need a reason.",
        answers: [{ say: "whenever suits them" }, { say: "start the clock", draft: "Last chance to email Mike! 00:00:00", ruling: "you missed it. email me anyway." }],
        mine: 0, short: "a countdown?",
    },
    { kind: "draft", on: true, by: "proto", agent: "engagement", at: "below", look: "quote", draft: "“a true rockstar.” ★★★★★", ruling: "nobody said this." },
    { kind: "draft", on: true, by: "astra", agent: "engagement", at: "above", draft: "STOP SCROLLING", ruling: "they'll miss the dog." },
    { kind: "draft", on: true, by: "neon", agent: "make it pop", at: "below", look: "loading", draft: "Loading portfolio... 87%", ruling: "it's text. just show it." },
    {
        kind: "question", on: true, by: "astra", agent: "engagement",
        ask: "count a crossed-out draft as a like?",
        why: "they went to all that trouble to click it.",
        answers: [{ say: "it's a no" }, { say: "a click's a click", draft: "Mike liked this suggestion.", ruling: "there you go. one like." }],
        mine: 0, short: "a strike is a like?",
    },
    { kind: "draft", on: true, by: "astra", agent: "engagement", at: "below", look: "bubble", draft: "Still there?", ruling: "they're reading." },
    { kind: "draft", on: true, by: "neon", agent: "engagement", at: "below", look: "bubble", draft: "💬 Hi! I'm Mike's AI assistant!", ruling: "that thing doesn't know me." },
    { kind: "draft", on: true, by: "proto", agent: "engagement", at: "below", look: "button", draft: "Get Started Free →", ruling: "started with what." },

    // ── off: lines that have had their turn, and neon's pile. flip `on` to play one ──
    { kind: "draft", on: false, by: "proto", at: "above", draft: "01 · ABOUT ME", ruling: "no eyebrows." },
    { kind: "draft", on: false, by: "proto", at: "except printers", draft: " let's build something amazing together!", ruling: "the email is at the bottom." },
    {
        kind: "question", on: false, by: "neon",
        ask: "you literally make a cookie banner. add one here?",
        answers: [{ say: "no" }, { say: "no cookies here" }], mine: 1,
        short: "a cookie banner?",
    },
    { kind: "draft", on: false, by: "proto", at: "above", draft: "Welcome to my portfolio!", ruling: "they know where they are." },
    {
        kind: "question", on: false, by: "proto",
        ask: "the lede ends on “except printers.” cut it?",
        answers: [{ say: "keep it" }, { say: "nobody fixes printers" }], mine: 1,
        short: "“except printers.”?", then: "closer",
    },
    { kind: "draft", on: false, by: "proto", at: "below", look: "badge", draft: "✦ AI-powered ✦", ruling: "no glow." },
    { kind: "draft", on: false, by: "neon", at: "stuff", draft: "Where form meets function", ruling: "where a div meets another div." },
    {
        kind: "question", on: false, by: "proto",
        ask: `tally has ${FACTS.tally.commits} commits. round it up to 100?`,
        answers: [{ say: "no" }, { say: "no, and date it" }], mine: 1,
        short: "round the numbers up?",
    },
    {
        kind: "question", on: false, by: "neon",
        ask: "can the agents keep one exclamation mark?",
        answers: [{ say: "no" }, { say: "okay, zero" }], mine: 1,
        short: "one exclamation mark?",
    },
    { kind: "draft", on: false, by: "neon", at: "stuff", draft: "Building the future, one commit at a time", ruling: "the last one was a grocery list." },

    // buzzwords and titles
    { kind: "draft", on: false, by: "neon", at: "stuff", draft: "Bridging the gap between design and code", ruling: "that's just doing both." },
    { kind: "draft", on: false, by: "neon", at: "above", draft: "Serial builder & indie hacker", ruling: "serial anything is bad." },
    { kind: "draft", on: false, by: "neon", at: "above", draft: "Thought leader in the AI space", ruling: "leading who." },
    { kind: "draft", on: false, by: "neon", at: "above", draft: "Creative technologist", ruling: "i write react." },
    { kind: "draft", on: false, by: "neon", at: "above", draft: "Digital artisan", ruling: "i don't own a kiln." },
    { kind: "draft", on: false, by: "neon", at: "above", draft: "Lifelong learner & problem solver", ruling: "that's just being alive." },

    // ai filler
    { kind: "draft", on: false, by: "neon", at: "stuff", draft: "Let's delve into my work", ruling: "nobody says delve." },
    { kind: "draft", on: false, by: "neon", at: "stuff", draft: "In today's fast-paced digital landscape", ruling: "you're stalling." },
    { kind: "draft", on: false, by: "neon", at: "below", look: "plain", draft: "Crafted with ❤️ and passion", ruling: "typed on a keyboard." },
    { kind: "draft", on: false, by: "neon", at: "stuff", draft: "A seamless, intuitive, frictionless experience", ruling: "three words for “it works”." },
    { kind: "draft", on: false, by: "neon", at: "below", look: "bubble", draft: "Great question! Here are 5 highlights:", ruling: "nobody asked you." },
    { kind: "draft", on: false, by: "neon", at: "stuff", draft: "Empowering users to unlock their potential", ruling: "it's a font picker." },
    { kind: "draft", on: false, by: "neon", at: "stuff", draft: "A testament to modern web craftsmanship", ruling: "put the quill down." },

    // buttons, popups and growth
    { kind: "draft", on: false, by: "neon", at: "below", look: "button", draft: "Subscribe to my newsletter! ✉️", ruling: "there is no newsletter." },
    { kind: "draft", on: false, by: "neon", at: "below", look: "button", draft: "Book a 15-minute discovery call", ruling: "what are we discovering." },
    { kind: "draft", on: false, by: "neon", at: "below", look: "badge", draft: "Join 10,000+ people on the waitlist", ruling: "there is no line." },
    { kind: "draft", on: false, by: "neon", at: "below", look: "button", draft: "Share this portfolio on LinkedIn", ruling: "please don't." },
    { kind: "draft", on: false, by: "neon", at: "below", look: "button", draft: "Enter your email to view projects", ruling: "just scroll down." },
    { kind: "draft", on: false, by: "neon", at: "below", look: "badge", draft: "🔥 Only 2 spots left this month!", ruling: "this isn't a mattress sale." },
    { kind: "draft", on: false, by: "neon", at: "below", look: "button", draft: "Book a Demo", ruling: "the links are right below." },
    { kind: "draft", on: false, by: "neon", at: "below", look: "bubble", draft: "Wait! Before you go...", ruling: "let them leave." },

    // fake proof and inflated numbers
    { kind: "draft", on: false, by: "neon", at: "stuff", draft: "As seen in TechCrunch · Forbes · Wired", ruling: "none of them know me." },
    { kind: "draft", on: false, by: "neon", at: "stuff", draft: "“Changed our entire workflow.” — Founder", ruling: "which founder." },
    { kind: "draft", on: false, by: "neon", at: "stuff", draft: "Trusted by Fortune 500 teams", ruling: "trusted by one household for groceries." },
    { kind: "draft", on: false, by: "neon", at: "above", draft: "Built by a world-class team", ruling: "the dog doesn't push commits." },
    {
        kind: "draft", on: false, by: "neon", at: "stuff", 
        draft: "100+ curated internet radio stations",
        ruling: `it's ${FACTS.radio.stations}. count them.`,
    },
    {
        kind: "draft", on: false, by: "neon", at: "stuff", 
        draft: "1,500+ hand-picked fonts",
        ruling: `${FACTS.fonts.families.toLocaleString("en-US")}, and a script measured them.`,
    },
    { kind: "draft", on: false, by: "neon", at: "below", look: "badge", draft: "99.99% uptime across all projects", ruling: "one of them is retired." },
    { kind: "draft", on: false, by: "neon", at: "below", look: "badge", draft: "Award-winning interfaces 🏆", ruling: "name one award." },

    // design and ui tics
    { kind: "draft", on: false, by: "neon", at: "above", draft: "> whoami_ (type 'help')", ruling: "not doing a fake terminal." },
    { kind: "draft", on: false, by: "neon", at: "below", look: "badge", draft: "Built with Next.js & Tailwind", ruling: "neither of those is in here." },
    { kind: "draft", on: false, by: "neon", at: "above", draft: "backdrop-filter: blur(40px)", ruling: "my firefox will catch fire." },
    { kind: "draft", on: false, by: "neon", at: "below", look: "button", draft: "CLICK HERE TO EXPLORE MY WORK", ruling: "lower your voice." },
    { kind: "draft", on: false, by: "neon", at: "below", look: "loading", draft: "♪ Now playing: lo-fi beats (autoplay)", ruling: "never ambush people with audio." },
    { kind: "draft", on: false, by: "neon", at: "stuff", draft: "🚀 🔥 💡 🎯 ⚡", ruling: "five emoji, zero words." },
    { kind: "draft", on: false, by: "neon", at: "below", look: "plain", draft: "© 2026 Mike Labs", ruling: "it's one desk, not a lab." },

    // about me and my projects
    { kind: "draft", on: false, by: "neon", at: "stuff", draft: "Autonomous multi-agent orchestration platform", ruling: "it's a backlog i talk back to." },
    { kind: "draft", on: false, by: "neon", at: "stuff", draft: "Proprietary token-to-meter formula", ruling: "there isn't one. tally says so." },
    { kind: "draft", on: false, by: "neon", at: "stuff", draft: "Real customer stories: Tomáš & Bára", ruling: "they're made up. say so." },
    { kind: "draft", on: false, by: "neon", at: "stuff", draft: "Font Tinder: Inter vs Roboto", ruling: "the names are hidden on purpose." },
    { kind: "draft", on: false, by: "neon", at: "stuff", draft: "Custom Electron app, built from scratch", ruling: "it's a fork. upstream built it." },
    { kind: "draft", on: false, by: "neon", at: "stuff", draft: "Reader: endless personalized content feed", ruling: "the whole point is that it ends." },

    // questions
    { kind: "question", on: false, by: "neon", ask: "add a contact form?", answers: [{ say: "no" }, { say: "email is already a form" }], mine: 1, short: "a contact form?" },
    { kind: "question", on: false, by: "neon", ask: "add a reading progress bar?", answers: [{ say: "no" }, { say: "there's a scrollbar" }], mine: 1, short: "a progress bar?" },
    { kind: "question", on: false, by: "neon", ask: "capitalise your own name at least?", answers: [{ say: "no" }, { say: "still no" }], mine: 1, short: "capitalise my name?" },
    { kind: "question", on: false, by: "neon", ask: "give sora a cute line about the weather?", answers: [{ say: "no" }, { say: "just the dog" }], mine: 1, short: "a line for sora?" },
    { kind: "question", on: false, by: "neon", ask: "the cc-bench test was inconclusive. cut that line?", answers: [{ say: "no" }, { say: "keep the honest part" }], mine: 1, short: "cut the inconclusive test?" },
    { kind: "question", on: false, by: "neon", ask: "make people sign up to try the apps?", answers: [{ say: "no" }, { say: "just let them open it" }], mine: 1, short: "a sign-up wall?" },
    { kind: "question", on: false, by: "neon", ask: "add a pulsing green “available” dot?", answers: [{ say: "no" }, { say: "nothing blinks" }], mine: 1, short: "a pulsing dot?" },
    { kind: "question", on: false, by: "neon", ask: "let the five-hour meter stop us mid-word?", answers: [{ say: "yes" }, { say: "especially mid-word" }], mine: 1, short: "stop them mid-word?" },
    { kind: "question", on: false, by: "neon", ask: "let visitors strike out our drafts too?", answers: [{ say: "yes" }, { say: "hand them the pen" }], mine: 1, short: "can visitors strike drafts?" },
];

/* ───── what else gets said up here ───── */

/** what i say when a visitor crosses out a phrase of mine: the first time, and the second */
export const STET: Record<Phrase, readonly [string, string]> = {
    "make": [
        "i stuff. see the problem?",
        "i need a verb."
    ],
    "stuff": [
        "covers the drums and the dog.",
        "i make. bit of a cliffhanger."
    ],
    "i'm mike": [
        "hi anyway.",
        "we were just getting acquainted."
    ],
    "full-stack": [
        "which half did you want?",
        "i'd miss the database."
    ],
    "product engineer": [
        "that's what i do.",
        "i like picking what to build too."
    ],
    "czechia": [
        "moving takes a bit more work.",
        "still here."
    ],
    "apps": [
        "i've already put the links in.",
        "there's one for voice notes."
    ],
    "small tools": [
        "i use those all day.",
        "small is what i like about them."
    ],
    "singing dog": [
        "she's got a solo coming up.",
        "take it up with sora."
    ],
    "whole slice": [
        "you can have a bite.",
        "i want to see it go live."
    ],
    "enough time": [
        "i saw you go for that one.",
        "the fine print stays."
    ],
    "anything work": [
        "i know what i said.",
        "you left me at 'i'll make'."
    ],
    "except printers": [
        "you've got one, haven't you.",
        "that stays in writing."
    ]
};

/** for a visitor who keeps at it */
export const STET_AGAIN: ReadonlyArray<string> = [
    "i've got an undo key.",
    "we could be here a while.",
    "you do have a steady hand.",
    "i liked it the first time too.",
    "i can put these back all day."
];

/** the margin when no agent has a question for me */
export const CALM: ReadonlyArray<string> = [
    "no questions for me.",
    "no open questions."
];

export type Mood = "typing" | "waiting" | "struck" | "idle" | "broke";
/** what each agent is up to, for the list in the margin */
export const MOODS: Record<AgentName, Record<Mood, readonly [string, string]>> = {
    "make it pop": {
        "typing": [
            "trying a bigger font",
            "adding a little something"
        ],
        "waiting": [
            "waiting for a first look",
            "hoping it stays"
        ],
        "struck": [
            "watching the ink dry",
            "taking it down a size"
        ],
        "idle": [
            "looking at the whitespace",
            "considering confetti"
        ],
        "broke": [
            "out of tokens mid-flourish",
            "waiting for the limit to reset"
        ]
    },
    "seo pass": {
        "typing": [
            "adding a search term",
            "working in another mike"
        ],
        "waiting": [
            "waiting for a yes",
            "hoping that reads naturally"
        ],
        "struck": [
            "lost a keyword",
            "recalculating word count"
        ],
        "idle": [
            "checking the word count",
            "looking up synonyms"
        ],
        "broke": [
            "out of tokens",
            "waiting for the meter to reset"
        ]
    },
    "cv keywords": {
        "typing": [
            "looking for a stronger verb",
            "turning verbs into nouns"
        ],
        "waiting": [
            "pending approval",
            "awaiting feedback"
        ],
        "struck": [
            "received feedback",
            "removing a qualification"
        ],
        "idle": [
            "reviewing the job title",
            "polishing the bullet points"
        ],
        "broke": [
            "five-hour allowance spent",
            "waiting for a fresh allowance"
        ]
    },
    "engagement": {
        "typing": [
            "writing a call to action",
            "slipping in a button"
        ],
        "waiting": [
            "waiting for a click",
            "watching the pen"
        ],
        "struck": [
            "counting that as a click",
            "got a response"
        ],
        "idle": [
            "looking for a place to ask",
            "considering a follow-up"
        ],
        "broke": [
            "hit the five-hour limit",
            "waiting for more tokens"
        ]
    }
};

/** the pen changing hands. {n} is how many drafts the visitor struck, `none` is for a visitor who struck nothing */
export const PEN = {
    take: "take the pen",
    giveBack: "give it back",
    have: ["go on, cross one out.", "you get the next one.", "mind the wet ink."],
    none: "no cuts. generous of you.",
    back: ["you crossed out {n}. my turn.", "{n} down. cheers.", "you got {n}. they write fast."],
} as const;

/** the foot of the first screen, pointing down at the work */
export const HANDOVER = "here's what i meant by stuff.";

/** the headings an agent tried first, struck out beside my own further down the page */
export const TRIED_HEADINGS: Record<string, string> = {
    "stuff you can pay me for": "Products & Pricing",
    "the desk": "My Productivity Stack",
    "the choosers": "Decision Support Systems",
    "different itches": "Passion Projects",
    "say hi": "Let's Connect"
};
