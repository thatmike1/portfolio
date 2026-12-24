import { FACTS, count, day } from "./facts";
import type { Shot } from "./responsive-image";
import { SHOWCASE_IMAGES } from "./showcase-images-generated";

/*
 * the one list: every project i have built that may be named in public, shown on the
 * page or not, with what the page needs and what keeps it honest over time. the
 * homepage, /hire and the github profile readme all read it, so they cannot drift.
 *
 * to move a tile, change its `place`: the shelf it sits on, its order on that shelf
 * (lower comes first; the numbers go up in tens so one can slot in between) and how
 * much of a row it takes. to take a project off the page, set `shown: false` and say why. no jsx
 * to touch.
 *
 * house rules for the words: all lowercase, names included (other people's products
 * too: t3 code, spotify, stripe; code identifiers like appendChild keep their own
 * case), first person, and each project names one clever thing it does rather than
 * a list of features. claims are checked against the project's own code, see the
 * portfolio-lab inventory. a project that cannot be named in public is not in this
 * file at all.
 */

export type ShowcaseLink = { href: string; label: string };

/** where a visitor can reach a project: open it, run the repo, or not at all */
export type Reach = "live" | "source" | "private";

/**
 * a project's story as one sentence with one marked phrase, the way the board
 * states a fact and lights the part that matters
 */
export type Line = { lead: string; mark: string; tail?: string };

/**
 * live: works and you can use or run it today. parked: still standing, i am not
 * working on it. coming: not out yet, so never shown. retired: switched off, kept as
 * a record
 */
export type State = "live" | "parked" | "coming" | "retired";

export type ShelfId = "barkestra-film" | "paid" | "the-desk" | "the-choosers" | "different-itches";

/**
 * how a project is shown on its shelf.
 * tile: its line, a picture or a live window, its toy when board.tsx has one, the words.
 * phones: a story told on phone screens, with a toy.
 * film: a portrait film beside the story.
 * buzz: a working phone beside the story.
 * room: one entry in the smaller-rooms list.
 * archive: one line in the folded list of older experiments under the rooms
 */
export type Size = "tile" | "phones" | "film" | "buzz" | "room" | "archive";

/** how much of a row a block takes on a wide screen, in sixths; a phone stacks them all */
export type Span = 2 | 3 | 4 | 6;

/**
 * where a project sits on the page. blocks fill a row until their spans make six, so
 * the order and the spans are the whole layout; one without a span has the row to
 * itself, and the rooms take the span of the first of them. `shot` names which of its
 * shots leads on the board when that is not the first (the first still leads in the
 * viewer and on /hire)
 */
export type Place = { shelf: ShelfId; size: Size; order: number; span?: Span; shot?: number };

/**
 * what the page shows for a project: its pictures, a small live window into the real
 * thing (the picture stays the resting state until the window is asked for), or
 * neither, for a line of text in the rooms
 */
export type Window = "live" | "picture" | "none";

/** a screenshot and the day it was taken, so the page can tell when one has gone stale */
export type DatedShot = Shot & { taken: string };

/** the headings of the github profile readme; `older` is the one-line list at the end */
export type ProfileSection = "desk" | "world" | "choosers" | "itches" | "older";

/**
 * a project's line on the github profile readme: `- **[title](href)** text`.
 * title falls back to the name, href to the address and then the source; null
 * leaves the name unlinked. text is markdown and may carry its own links
 */
export type ProfileLine = {
    section: ProfileSection;
    order: number;
    title?: string;
    href?: string | null;
    text?: string;
};

/**
 * a before and after on the tile: two of the project's shots side by side, each
 * labelled with the day it was taken, so the progress reads without opening the
 * viewer. indexes into `shots`; the viewer still steps through all of them
 */
export type Progress = { before: number; after: number };

/** a short film with sound that plays on a press; the project's first shot is its still */
export type Film = {
    src: string;
    /** what it is, for the button's name */
    title: string;
    /** the button before the first press; it has to say there is sound */
    play: string;
    /** the small print under it: what a visitor should know about how it was made */
    small: string;
};

/** a place on /hire: one of the picks with a picture, or a name in the closing "also" line */
export type HirePlace = { list: "picks" | "also"; order: number };

export type Project = {
    id: string;
    name: string;
    state: State;
    /** on the page or not; a hidden project says why in `hiddenBecause` */
    shown: boolean;
    hiddenBecause?: string;
    /** where the page puts it; every shown project has one */
    place?: Place;
    /**
     * an oklch hue angle for the tile's inks: board.css tints its text, small print and
     * rules with it. raspberry (357) is the pen's, so tiles stay off 345 to 10, and
     * neighbours on the page sit at least 40 apart
     */
    hue: number;
    /**
     * the flat colour its block is painted in on the bright page, whether that takes dark
     * ink or light, and the deep one it wears on the dark page; every tile has one
     */
    field?: { colour: string; dark: string; tone: "light" | "dark" };
    window: Window;
    /** what is made up in its pictures or toy, when anything is */
    invented?: string;
    /** its public address, if it has one */
    address?: string;
    /** its public source, if it has one */
    source?: string;
    reach: Reach;
    /** a few words under the name in the selector */
    purpose?: string;
    /** the hook: why it exists, in one breath */
    summary?: string;
    /** the summary as a board headline: one sentence, one lit phrase */
    line?: Line;
    /** what it is, then the one implementation detail worth telling a developer about */
    detail?: string;
    /** one small thing that is true and checkable, said under its chart; numbers come from the facts file */
    fact?: string;
    /** who uses it and where it lives */
    use?: string;
    stack?: string;
    /** a mono date line: when it started, and how old any number on the tile is */
    when?: string;
    /** the text a room or an archive line shows */
    room?: string;
    /** the first one leads; the rest are a click away in the viewer */
    shots: DatedShot[];
    /** two of the shots shown side by side as then and now */
    progress?: Progress;
    film?: Film;
    /** what a stranger pays for it today; a project with one is on the price list */
    price?: string;
    /** the tile's links; for a room, the links after its name */
    links: ShowcaseLink[];
    profile?: ProfileLine;
    hire?: HirePlace;
    /** anything else the next person to edit this entry should know */
    note?: string;
};

/** a project as a picture tile draws it: the copy a tile needs is all there */
export type ShowcaseProject = Project &
    Required<Pick<Project, "purpose" | "summary" | "line" | "detail" | "use" | "stack" | "when" | "field">>;

/** a project whose tile is its film, with the still it opens on */
export type FilmProject = ShowcaseProject & Required<Pick<Project, "film">>;

/** a smaller thing: a name, a line or two, and somewhere to go */
export type ShelfItem = {
    id: string;
    name: string;
    reach: Reach;
    href?: string;
    text: string;
    links: ShowcaseLink[];
};

export type Shelf = {
    id: ShelfId;
    label: string;
    /** the header over the shelf's tiles. a shelf without one is a single tile that is its own section */
    head?: {
        /** the mono line beside the label */
        count: string;
        lede: Line;
        sub: string;
        /** list everything that is for sale, with prices, under the header */
        prices?: boolean;
    };
};

/** the day every price below was read off its checkout or store page */
const PRICES_READ = "2026-12-22";

/**
 * the shelves, top to bottom. barkestra leads while it is christmas; after that, move its
 * shelf down, or give its entry a place on the paid shelf and drop this one
 */
export const SHELVES: Shelf[] = [
    { id: "barkestra-film", label: "barkestra" },
    {
        id: "paid",
        label: "stuff you can pay me for",
        head: {
            count: `prices on ${day(PRICES_READ, false)}`,
            lede: {
                lead: "two you pay for once, three by the month, and the last one i sell ",
                mark: "by the row",
                tail: ".",
            },
            sub: "barkestra is one of the first two. you don't have to subscribe to my dog.",
            prices: true,
        },
    },
    {
        id: "the-desk",
        label: "the desk",
        head: {
            count: "5 · three open all day",
            lede: {
                lead: "three tools i keep open all day for working with a pile of ai agents, and ",
                mark: "the library that lets them into my apps",
                tail: ".",
            },
            sub: "beadside, tally and oneset are open source, and the t3 fork has a showcase you can click through before you download it. buzz is the one that stays on my phone.",
        },
    },
    {
        id: "the-choosers",
        label: "the choosers",
        head: {
            count: "3 public · no account",
            lede: { lead: "three public things for making a choice: ", mark: "a model, a font, a station", tail: "." },
            sub: "all three open in a browser, and none of them asks you to sign up.",
        },
    },
    {
        id: "different-itches",
        label: "different itches",
        head: {
            count: "7 · plus the archive",
            lede: {
                lead: "one lives on ",
                mark: "two phones at home",
                tail: ", one knows what the hills hide, one plays drums, one is all sand, one dances, and two are smaller things i keep around.",
            },
            sub: "the older experiments are folded away at the end, still standing.",
        },
    },
];

/** the shots on the page now were taken when the image pipeline went in; the model map's were redone later */
const OCT_2 = "2026-10-02";
/** the red pen's refresh: beadside, the t3 fork, good cookie, canisee and the model map */
const DEC_4 = "2026-12-04";
/** the breakbeat loom after its december rounds: one screen, kits, bass and takes */
const DEC_10 = "2026-12-10";
/** oneset's first shots */
const DEC_11 = "2026-12-11";
/** barkestra's launch, and the day the paid things were photographed */
const DEC_22 = "2026-12-22";
/** the evening buzz was made, and messscribe's new homepage went live */
const DEC_23 = "2026-12-23";
const HIDDEN_ON_PROFILE = "on the github profile, not on the page: mike's call";

/** how many of my apps run on oneset, said from the facts file so the number is never typed */
function onesetFact(): string {
    const { apps, serving, calling, named } = FACTS.oneset;
    const some = named.length ? `, ${named.join(" and ")} among them` : "";
    const rest =
        calling === 1
            ? ", and one more, my chatgpt connector, reaches some of them through its client"
            : calling > 1
              ? `, and ${calling} more reach some of them through its client`
              : "";
    return `${apps} of my apps run on it. ${serving} serve their actions through its doors${some}${rest}.`;
}

/** what a row costs across my actors, cheapest to dearest, read off the store */
const ROW_PRICES = `$${FACTS.actors.rows[0]} to $${FACTS.actors.rows.at(-1)} a row`;

export const PROJECTS: Project[] = [
    // barkestra, a shelf of its own
    {
        id: "barkestra",
        name: "barkestra",
        state: "live",
        shown: true,
        place: { shelf: "barkestra-film", size: "film", order: 10 },
        hue: 165,
        field: { colour: "#07523f", dark: "#06291f", tone: "dark" },
        window: "picture",
        address: "https://barkestra.me/",
        reach: "live",
        purpose: "a christmas card sung by your dog",
        summary: "i can get a whole christmas carol out of one bark.",
        line: { lead: "my dog can't see a thing. ", mark: "she can sing", tail: ", though." },
        detail: "give me a photo of your dog and one bark and i'll make you a 15-second christmas card. every fa and every la is that bark played at a different pitch, and the mouth opens on each note. if your dog's asleep, borrow a bark. i draw the picture separately from the sound, so when your dog wakes up i can swap in the real bark in a few seconds without redrawing a frame.",
        fact: `each grain is one of the ${FACTS.barkestra.notes.length} notes sora sings in ${FACTS.barkestra.song}, with the second verse a whole tone higher.`,
        when: `live since ${day(DEC_22)}`,
        use: "full preview free with a watermark · clean film $4.99 in the us or 99 kč in czechia",
        price: "$4.99 us · 99 kč cz",
        stack: "python · numpy · skia · ffmpeg · stripe",
        film: {
            src: "/video/barkestra-sora.mp4",
            title: "sora, my dog, sings deck the halls, 17 seconds",
            play: "play sora with sound",
            small: "her ears were cut out and animated by hand for the key change. the app's own films are simpler.",
        },
        shots: [
            {
                image: SHOWCASE_IMAGES["barkestra-sora"],
                alt: "sora, my curly black and white havanese, singing out of a big christmas present in felt antlers and a red scarf, her eyes hidden under her fur and both ears flying straight out to the sides, with a robin in a bobble hat on either side",
                taken: DEC_22,
            },
        ],
        links: [{ href: "https://barkestra.me/", label: "make your dog sing" }],
        profile: {
            section: "world",
            order: 15,
            text: "makes a christmas card sung by your dog from one photo and one bark, pitched up and down for every note of the carol.",
        },
        hire: { list: "also", order: 5 },
        note: "the link carries no utm tag: barkestra's server counts a fixed list of sources (campaign() in its server.py) and the portfolio is not on it. the dog is sora: her own bark, and one photo mike took. replace the film with `pnpm run film <film.mp4>`",
    },

    // stuff you can pay me for
    {
        id: "nexiflow",
        name: "nexiflow",
        state: "live",
        shown: true,
        place: { shelf: "paid", size: "tile", order: 5, span: 3 },
        hue: 225,
        field: { colour: "#b4e1ff", dark: "#0c2d44", tone: "light" },
        window: "picture",
        invented: "the chats on the phone and in the second shot",
        address: "https://nexiflow.cz",
        reach: "live",
        purpose: "support chat for businesses",
        summary: "a support chatbot that answers from a shop's own pages, and calls a person when it should.",
        line: { lead: "a support chatbot that answers from a shop's own pages, and ", mark: "calls a person", tail: " when it should." },
        detail: "i'm a partner in this one and i lead the engineering; my partner owns the product and the customers. a business gives it its documents, its website and its shop data, and the bot answers visitors from those. when that's not enough, someone from the team steps into the same chat with the whole conversation in front of them. i started by auditing the whole codebase, fixed what stood in the way of a launch, and took it over from there.",
        fact: "the site is in czech. the bot speaks seven languages and picks the visitor's.",
        when: `leading the engineering since ${day("2026-09-02")}`,
        use: "a partnership, i build it · free plan, paid ones from 390 kč a month",
        price: "free · from 390 kč a month",
        stack: "next.js · typescript · supabase · vercel ai sdk · stripe",
        shots: [
            {
                image: SHOWCASE_IMAGES.nexiflow,
                alt: "nexiflow's czech homepage: an ai shop assistant customers want to talk to, with a phone beside it showing the assistant ready, its woocommerce and shopify connections, and a question about delivery to slovakia",
                caption: "the public site, in czech",
                taken: DEC_22,
            },
            {
                image: SHOWCASE_IMAGES["nexiflow-handover"],
                alt: "the handover as nexiflow's site shows it: the assistant asks about an order, a person called petr joins the conversation, and carries on from there in the same chat",
                caption: "a person steps in, in the same chat · an example from the site",
                taken: DEC_22,
            },
        ],
        links: [{ href: "https://nexiflow.cz", label: "see nexiflow" }],
        profile: {
            section: "world",
            order: 10,
            text: "lets a business set up a support chatbot that answers from its own knowledge base and e-shop data and hands off to human operators. my partner owns the product and the customers, i lead the engineering. i started with a whole-repo audit that found the launch blockers, fixed them and took over: next.js, supabase with row-level security, the ai provider layer, backups, releases. the repo is private.",
        },
        note: "a partner's product: say partner and what i do, never co-founder, owner or a share. no customer is named here or visible in a picture, and pictures come from the public site only",
    },
    {
        id: "good-cookie",
        name: "good cookie",
        state: "live",
        shown: true,
        place: { shelf: "paid", size: "tile", order: 10, span: 3 },
        hue: 72,
        field: { colour: "#f5bd6f", dark: "#432905", tone: "light" },
        window: "picture",
        invented: "the shop the banner sits on",
        address: "https://goodcookie.app/",
        reach: "live",
        purpose: "privacy pages and a consent banner, bought once",
        summary: "one payment, your own files.",
        line: { lead: "privacy pages and a consent banner you pay for ", mark: "once", tail: ", then host yourself." },
        detail: "a short wizard turns a site's answers into privacy pages and a consent banner you host yourself, $29 once. the banner is the part people try to break: tagged scripts sit inert as text/plain, and anything a page injects later gets caught at appendChild and insertBefore, with a mutation observer as the backstop, and swapped for an inert clone until consent.",
        fact: "$29, one payment. the pack comes in english and czech, and you read the privacy policy it writes before you pay.",
        when: "for sale since 22 sep 2026",
        use: "live and for sale · $29 once",
        price: "$29 once",
        stack: "node · express · stripe · jszip · vanilla js banner",
        shots: [
            {
                image: SHOWCASE_IMAGES["good-cookie"],
                alt: "good cookie's homepage in its new type: the \"good cookies. one payment.\" pitch with the $29 pack button beside a live consent banner on a made-up mug shop, a tracking-cookie probe that has been blocked once, and the readout of what got blocked",
                caption: "the real banner, on a made-up shop",
                taken: DEC_4,
            },
        ],
        links: [{ href: "https://goodcookie.app/", label: "try the banner" }],
        profile: {
            section: "world",
            order: 40,
            text: "sells privacy pages and a consent banner for $29 once, then you host them yourself. the banner catches scripts injected after load at appendChild and keeps them inert until consent.",
        },
        hire: { list: "picks", order: 70 },
    },
    {
        id: "tapeline",
        name: "tapeline size chart",
        state: "live",
        shown: true,
        place: { shelf: "paid", size: "tile", order: 20, span: 2 },
        hue: 305,
        field: { colour: "#cdb7ff", dark: "#2c1b52", tone: "light" },
        window: "picture",
        invented: "the shirt, its shop and the measurements",
        address: "https://size-chart.thatmike1.dev/",
        reach: "live",
        purpose: "size guides for shopify shops",
        summary: "by the time you click the size guide, the chart's already there.",
        line: { lead: "by the time you ask what a medium is, ", mark: "the page already knows", tail: "." },
        detail: "a shopify app i built solo. you make a size chart once for a collection in the shop admin and shoppers open it on the product page. i let shopify's liquid put the chart in the page itself, so opening the guide never calls my server.",
        fact: "if there's no chart for a product, there's no button either.",
        when: `on the shopify app store since ${day("2026-12-01")}`,
        use: "shopify app store · one chart free, unlimited charts for $4.99 a month",
        price: "free · $4.99 a month",
        stack: "remix · react · typescript · polaris web components · theme app extension",
        shots: [
            {
                image: SHOWCASE_IMAGES.tapeline,
                alt: "tapeline's homepage: the question will it fit? over a size table that turns into the outline of a shirt, with the waist of a medium lit and measured across the shirt",
                caption: "its homepage, with a size table you can poke",
                taken: "2026-12-24",
            },
            {
                image: SHOWCASE_IMAGES["tapeline-collection"],
                alt: "tapeline's homepage further down: a size chart being filled in for a collection of tops, and beside it the same chart open as a size guide on a made-up shop's page for a coral linen shirt",
                caption: "fill it in once on the left, shoppers see it on the right · an invented shop",
                taken: DEC_22,
            },
        ],
        links: [
            { href: "https://size-chart.thatmike1.dev/", label: "poke the size table" },
            { href: "https://apps.shopify.com/size-chart-20", label: "get it on shopify" },
        ],
        profile: {
            section: "world",
            order: 20,
            text: "is a shopify app i built solo that puts a collection's size chart straight into the product page, so opening the guide never calls my server.",
        },
        hire: { list: "also", order: 6 },
        note: "shopify picked the listing's handle. the similarly named tapeline: size charts (easy-size-charts-1) is somebody else's app",
    },
    {
        id: "messscribe",
        name: "messscribe",
        state: "live",
        shown: true,
        place: { shelf: "paid", size: "tile", order: 30, span: 2 },
        hue: 262,
        field: { colour: "#1d4fe0", dark: "#101f63", tone: "dark" },
        window: "picture",
        invented: "the voice note in the second shot",
        address: "https://www.ssscribe.app/",
        reach: "live",
        purpose: "read a voice note in messenger",
        summary: "i made myself a messenger bot so i could read voice notes.",
        line: { lead: "i built a bot so i could get voice notes ", mark: "in writing", tail: "." },
        detail: "forward a voice note to messscribe on facebook messenger and it writes back with the text, right there in the chat. ask for a summary or a translation and you get that too. if it's unsure of what it heard, it says so and gives you a command to have another, slower go.",
        fact: "my bot keeps the audio and transcript in memory for at most 15 minutes and never writes either to disk.",
        when: `pro since ${day("2026-09-09")}`,
        use: "20 minutes free each month · €4 a month for 600 minutes · cancel in the chat",
        price: "20 min free · €4 a month",
        stack: "node · typescript · deepgram · openrouter · sqlite · stripe",
        shots: [
            {
                image: SHOWCASE_IMAGES.messscribe,
                alt: "messscribe's homepage: voice notes, sssuddenly readable, in navy and blue on bright yellow, beside blue the snake curled into a big s with its tongue out, over a row of blue sound bars",
                caption: "its homepage, and blue",
                taken: DEC_23,
            },
            {
                image: SHOWCASE_IMAGES["messscribe-chat"],
                alt: "the example chat on messscribe's homepage, a white card on bright blue: a forwarded 34-second voice note in portuguese, the bot's transcript of it, and a short summary in english on yellow saying the flight is an hour late",
                caption: "an example chat: a voice note in, the text and a summary out",
                taken: DEC_23,
            },
        ],
        links: [{ href: "https://www.ssscribe.app/", label: "meet the bot" }],
        profile: {
            section: "world",
            order: 50,
            text: "is the facebook messenger bot i made myself so i could forward it a voice note and get the text back in the same chat.",
        },
        hire: { list: "also", order: 7 },
        note: "the price is what stripe charges, €4 for 600 minutes, and its homepage says the same since 23 dec 2026",
    },
    {
        id: "apify-actors",
        name: `${FACTS.actors.actors} apify actors`,
        state: "live",
        shown: true,
        place: { shelf: "paid", size: "tile", order: 40, span: 2 },
        hue: 92,
        field: { colour: "#ffd84d", dark: "#332a06", tone: "light" },
        window: "picture",
        address: "https://apify.com/thatmike1",
        reach: "live",
        purpose: "public data by the row",
        summary: `i put ${FACTS.actors.actors} little scrapers and data watchers on the apify store.`,
        line: { lead: "i made a scraper for darts results and ", mark: "a factory for scrapers", tail: "." },
        detail: "pick a thing to look up, from snooker scores to exchange rates or the tech a site runs on, and run it on apify. the bit i like is how i made most of them. my agents build from a template repo i set up, the tests run against the live source, and i review and publish each one.",
        fact: `a grain per actor, piled by what a row costs. 30 of the ${FACTS.actors.actors} came out of that factory.`,
        when: `since 2 sep 2026 · counted ${day(FACTS.actors.readOn)}`,
        use: `apify store · ${ROW_PRICES}, plus a small fee per start`,
        price: ROW_PRICES,
        stack: "typescript · node · crawlee · playwright · apify sdk",
        shots: [
            {
                image: SHOWCASE_IMAGES["apify-actors"],
                alt: "the store icons of all 36 actors in a grid: a dartboard, a table tennis bat, a snooker table, coins, tides, a gold bar, recall warnings and company registers, many with a small flag of the country they read",
                caption: "one icon per actor, as the store shows them",
                taken: DEC_22,
            },
        ],
        links: [{ href: "https://apify.com/thatmike1", label: `see all ${FACTS.actors.actors} on apify` }],
        profile: {
            section: "world",
            order: 30,
            title: `${FACTS.actors.actors} data actors on the apify store`,
            text: ": pay-per-event scrapers for sports results, betting odds, tech-stack detection and a batch of public-data watchers. most came out of an actor factory i set up: a template repo, agent builds, live-api tests, me reviewing and publishing.",
        },
        hire: { list: "also", order: 8 },
    },

    // the desk
    {
        id: "beadside",
        name: "beadside",
        state: "live",
        shown: true,
        place: { shelf: "the-desk", size: "tile", order: 10, span: 3 },
        hue: 40,
        field: { colour: "#ffb199", dark: "#4d1a12", tone: "light" },
        window: "picture",
        invented: "the backlog in every shot: a made-up shop (a tea shop in the december ones), its beads and the agents' questions",
        source: "https://github.com/thatmike1/beadside",
        reach: "source",
        purpose: "where i talk back to my agents",
        summary: "my agents keep a backlog. this is where i answer them.",
        line: { lead: "my agents keep a backlog. beadside is where i read it and ", mark: "talk back", tail: "." },
        detail: "a local board over beads, the issue tracker my agent sessions file their work into. find a thing, read what happened, leave a note the next session reads first. the bit i like: the beads event journal is only a doorbell. a ring makes the server re-export the whole store, and the page hears \"changed\" only when a hash of that export actually moved, so it stays live without twitching on every write.",
        fact: "issue #1 came from a beads maintainer: the tracker had grown a change feed, so the board learned to listen to it.",
        when: "public since 15 sep 2026 · mit licence",
        use: "i use it every day · open source",
        stack: "react · typescript · hono · tanstack query · sse",
        shots: [
            {
                image: SHOWCASE_IMAGES["beadside-dark"],
                alt: "beadside's front page in the dark look with fine grain and a strong peach glow: an invented online tea shop's backlog, nine calls and five replies waiting on the human, a talk-first column, a chart of how long each has waited, and every open bead drawn as a thread per home",
                caption: "the night look, as i run it · invented backlog",
                taken: DEC_4,
            },
            {
                image: SHOWCASE_IMAGES["beadside-light"],
                alt: "beadside's front page in the light look with grain and a faint peach wash: the same invented tea shop backlog, its calls, replies and talk-first columns, the waiting chart, and the strands of every open bead by home",
                caption: "the day look · same invented backlog",
                taken: DEC_4,
            },
            {
                image: SHOWCASE_IMAGES.beadside,
                alt: "beadside as it looked in october, in its light look: an invented shop backlog grouped by lane, an agent's either-or question about a vat rounding bug waiting on the human, and a reply typed into the note box",
                caption: "before: an agent asks, i answer · invented backlog",
                taken: OCT_2,
            },
            {
                image: SHOWCASE_IMAGES["beadside-note"],
                alt: "beadside as it looked in october, in its dark look: a webhook issue carrying the human's unread note above an agent's proposal",
                caption: "before: the night look, a note the next session reads first",
                taken: OCT_2,
            },
        ],
        // the october light look beside today's light look: the same board two months on
        progress: { before: 2, after: 1 },
        links: [{ href: "https://github.com/thatmike1/beadside", label: "get beadside" }],
        profile: {
            section: "desk",
            order: 20,
            text: "is where i read my agents' backlog and talk back. a local board over beads: find a thing, read what happened, leave a note the next session reads first. it stays live without twitching on every write, because the page only hears \"changed\" when a hash of the store's export actually moves.",
        },
        hire: { list: "picks", order: 10 },
    },
    {
        id: "oneset",
        name: "oneset",
        state: "live",
        shown: true,
        place: { shelf: "the-desk", size: "tile", order: 15, span: 3 },
        hue: 170,
        field: { colour: "#93e6c9", dark: "#07332a", tone: "light" },
        window: "picture",
        invented: "the shopping list in the shots and the toy. the shots are a throwaway app on the real library; the toy's doors run in your browser, with no server and no agent behind them",
        source: "https://github.com/thatmike1/oneset",
        reach: "source",
        purpose: "one action, every way in",
        summary: "i write an action once, and the page, my agents and my scripts all reach that one.",
        line: { lead: "i write an action once, and ", mark: "chatgpt can add oat milk", tail: " to our shopping list." },
        detail: "a small node library: i define an action once with a zod schema. one mount on the app's own http server then serves it to the page with a live change stream, as an http api with an openapi document, an mcp server, a cli you download from the app and a claude code skill, plus a /setup page with the lines to paste. the bit i like: the mcp door is written by hand, the official sdk is only a dev dependency, and the tests run it side by side with the sdk's own server so the two have to answer alike. it came out of the workspace my business partner and i share with our agents.",
        fact: onesetFact(),
        when: `since ${day("2026-11-17")} · ${FACTS.oneset.version} on npm · counted ${day(FACTS.oneset.readOn)}`,
        use: `${FACTS.oneset.apps} of my apps run on it · open source, on npm`,
        stack: "typescript · node:http · zod · mcp · server-sent events",
        shots: [
            {
                image: SHOWCASE_IMAGES["oneset-setup"],
                alt: "the setup page oneset generates for an invented shopping list app called groceries: the line that adds its mcp server to claude code, the same server as json for other clients, the curl line that downloads its cli, the one that saves its claude code skill, and where its openapi document lives",
                caption: "the /setup page it writes for an app · invented groceries",
                taken: DEC_11,
            },
            {
                image: SHOWCASE_IMAGES["oneset-page"],
                alt: "the invented groceries app's own page: rye bread, eggs and lemons added over http, oat milk added through mcp, and under the list the change event the page just heard, action item.add, door mcp",
                caption: "the page hears an agent add oat milk through mcp",
                taken: DEC_11,
            },
        ],
        links: [
            { href: "https://github.com/thatmike1/oneset", label: "see the source" },
            { href: "https://www.npmjs.com/package/oneset", label: "on npm" },
        ],
        profile: {
            section: "desk",
            order: 10,
            text: "lets a node app write each action once. the page, an http api, an mcp server, a cli and a claude code skill all serve that one definition, so a person and their agent reach the same thing. it's the core of the workspace my business partner and i share with our agents, pulled out as a library. mit, [on npm](https://www.npmjs.com/package/oneset).",
        },
        hire: { list: "picks", order: 15 },
        note: "the count is read off the apps' own code by `pnpm run facts oneset` on the desktop, where the repos are. only apps already public on the page are named; the rest stay a number",
    },
    {
        id: "tally",
        name: "tally",
        state: "live",
        shown: true,
        place: { shelf: "the-desk", size: "tile", order: 20, span: 2 },
        hue: 280,
        field: { colour: "#2c22a6", dark: "#1a1560", tone: "dark" },
        window: "picture",
        invented: "a synthetic week of sessions and meter readings",
        source: "https://github.com/thatmike1/tally",
        reach: "source",
        purpose: "what ate my five-hour limit?",
        summary: "the usage meter gives me a number. i wanted to know who spent it.",
        line: { lead: "the five-hour meter is a number. tally tells me ", mark: "which session ate it", tail: "." },
        detail: "tally lines the account's usage readings up with my local agent transcripts and shows which sessions moved the meter and how the week is pacing. there is no formula from tokens to meter points (the same dollar of usage bought anywhere from 0.74 to 1.82 points across six blocks i measured), so tally never invents one: it splits each measured jump by the sessions' share of the cost, and where nothing was measured it shows dollars and says so.",
        fact: `${FACTS.tally.commits} commits between ${day(FACTS.tally.from, false)} and ${day(FACTS.tally.to, false)}, ${FACTS.tally.authors === 1 ? "every one of them mine" : "most of them mine"}: the parser, the index, the sampler and the screen.`,
        when: `since ${day(FACTS.tally.from)} · counted ${day(FACTS.tally.readOn)}`,
        use: "runs on my machine all day · open source",
        stack: "react · typescript · hono · node:sqlite · python",
        shots: [
            {
                image: SHOWCASE_IMAGES.tally,
                alt: "tally's today page on a synthetic week: 59% of the five-hour block used, the sessions that spent it, a when-did-it-happen chart and the weekly meters",
                caption: "the real app, fed an invented week of sessions and meter readings",
                taken: OCT_2,
            },
            {
                image: SHOWCASE_IMAGES["tally-timeline"],
                alt: "tally's timeline at day zoom: meter lines, block pace, cost by token kind, and which project ate the points",
                caption: "the timeline: where a day's points went",
                taken: OCT_2,
            },
        ],
        links: [{ href: "https://github.com/thatmike1/tally", label: "see the source" }],
        profile: {
            section: "desk",
            order: 30,
            text: "tells me which session ate my five-hour limit. it lines the usage meter up with my local agent transcripts and splits each measured jump by the sessions' share of the cost. there's no honest formula from tokens to meter points, so it never invents one.",
        },
        hire: { list: "picks", order: 20 },
    },
    {
        id: "t3-code",
        name: "t3 code, forked",
        state: "live",
        shown: true,
        place: { shelf: "the-desk", size: "tile", order: 30, span: 2 },
        hue: 235,
        field: { colour: "#8fd3ff", dark: "#0a2f4a", tone: "light" },
        window: "picture",
        address: "https://t3.thatmike1.dev/",
        source: "https://github.com/thatmike1/t3code",
        reach: "live",
        purpose: "my daily driver, made more mine",
        summary: "i live in this app, so i started fixing the small things.",
        line: { lead: "i live in t3 code all day, so i gave it ", mark: "twenty-one things", tail: " it was missing." },
        detail: "a fork of t3 code, the desktop app for agent threads, with ctrl+tab between threads, a model on one key, the five-hour meter in the sidebar, replies read aloud, sidebar widgets fed by scripts and links into beadside. upstream made the app; those are mine. it follows every upstream release, and when upstream builds one of my things itself, i drop mine for theirs: effort keys, threads started by agents, favourite projects and the thread in the window title all went that way.",
        fact: `${FACTS.t3.commits} commits of mine on top of upstream, +${count(FACTS.t3.added)} lines and −${count(FACTS.t3.removed)} across them. i add to their app; i barely touch it.`,
        when: `on upstream of ${day(FACTS.t3.upstreamFrom)} · counted ${day(FACTS.t3.readOn)}`,
        use: "i work in it every day · linux build + an interactive showcase",
        stack: "typescript · react · electron · sqlite",
        shots: [
            {
                image: SHOWCASE_IMAGES.t3,
                alt: "the t3 code fork's showcase site: an ms paint sky of pixel pines and a smiling sun over the heading \"t3 code, plus ctrl+tab and a few other things\", download buttons for linux and windows, and a live mock of the app with invented threads",
                caption: "the showcase site: the fork's artwork and a live mock of the app",
                taken: DEC_4,
            },
            {
                image: SHOWCASE_IMAGES["t3-switcher"],
                alt: "the showcase's ctrl+tab demo caught mid-step: the recent-threads switcher open over the mock, four of five threads in, a draft highlighted, with the quick tap, hold and step, and settle buttons under it",
                caption: "ctrl+tab between threads, the way an editor does it",
                taken: DEC_4,
            },
        ],
        links: [
            { href: "https://t3.thatmike1.dev/", label: "try the extras" },
            { href: "https://github.com/thatmike1/t3code", label: "the fork" },
        ],
        profile: {
            section: "desk",
            order: 40,
            text: "is the agent-thread app i live in, with the things it was missing: ctrl+tab between threads, a model on one key, the five-hour meter in the sidebar, replies read aloud, script-fed sidebar widgets. the link is a click-through tour of the extras; the [source](https://github.com/thatmike1/t3code) is the fork.",
        },
        hire: { list: "picks", order: 40 },
        note: "twenty-one is what the showcase site shows: the features.toml entries with status fork and site showcase, small or setup (5, 13 and 3), counted 4 dec 2026. recount when the site changes",
    },

    {
        id: "buzz",
        name: "buzz",
        state: "live",
        shown: true,
        place: { shelf: "the-desk", size: "buzz", order: 40, span: 2 },
        hue: 305,
        field: { colour: "#cdbfff", dark: "#33205c", tone: "light" },
        window: "none",
        invented: "every question on it",
        reach: "private",
        purpose: "my agents' questions on my phone",
        summary: "my agents can buzz my phone, but only to ask me a question.",
        line: { lead: "i gave myself ", mark: "six seconds", tail: " to take back a yes." },
        detail: "buzz is a web app on my phone. when an agent needs me, i get one big question with big buttons underneath. if i tap yes, the server sits on it for six seconds. if i hit undo, the agent never finds out i said yes.",
        fact: "an agent's key can ask a question and read my answer. it can't write one.",
        use: "just me · behind my login",
        stack: "vanilla js · one node process · web push · passkeys",
        when: `on my phone since ${day(DEC_23)}`,
        shots: [],
        links: [],
        note: "private, behind mike's login: never link to it, and never show a real question. the toy's questions are in src/components/buzz/questions.ts",
    },

    // the choosers
    {
        id: "model-map",
        name: "model map",
        state: "live",
        shown: true,
        // the live window draws the frontier, so the board leads with the table instead of the chart
        place: { shelf: "the-choosers", size: "tile", order: 10, span: 2, shot: 1 },
        hue: 205,
        field: { colour: "#045460", dark: "#032d34", tone: "dark" },
        window: "live",
        address: "https://models.thatmike1.dev/",
        reach: "live",
        purpose: "which model is worth it, at which effort",
        summary: "price per token is a terrible way to pick a model.",
        line: { lead: "price per token is a bad way to pick a model, so i map ", mark: "what a whole task costs", tail: "." },
        detail: "every model at every reasoning effort, plotted by artificial analysis's intelligence score against what one benchmark task costs, reasoning tokens included. filter it, pin a few, follow the frontier. where the source doesn't publish that cost, a python pipeline recomputes it from the index's own task weights, and refuses the weights unless they still add up to one.",
        fact: `${FACTS.models.points} operating points on the ${day(FACTS.models.refreshed, false)} refresh, ${FACTS.models.priced} of them priced. the frontier is the ${FACTS.models.frontier} that nothing else on the map beats on both cost and score.`,
        when: `index v${FACTS.models.version} · refreshed ${day(FACTS.models.refreshed)}`,
        use: "public · i route my own work with it",
        stack: "python · vanilla js · hand-drawn svg charts",
        shots: [
            {
                image: SHOWCASE_IMAGES["models-frontier"],
                alt: "model map's score-against-cost chart: intelligence index against dollars per task on a log scale, eight current models walking up their effort levels, with the frontier stepping through the best points",
                caption: "up and left is better; the line is the frontier",
                taken: "2026-12-24",
            },
            {
                image: SHOWCASE_IMAGES.models,
                alt: "model map's every-row table: one row per model and reasoning effort, sorted by intelligence, with cost, tokens, time and the subscription that pays for it, filters alongside and the best fifth of each column shaded",
                caption: "a snapshot; today's ranking has probably moved",
                taken: "2026-12-24",
            },
        ],
        links: [{ href: "https://models.thatmike1.dev/", label: "explore the map" }],
        profile: {
            section: "choosers",
            order: 10,
            text: "plots every model at every reasoning effort by intelligence score against what a whole benchmark task costs, because price per token is a bad way to pick a model.",
        },
        hire: { list: "picks", order: 60 },
        note: "the map refreshes itself daily, so its pictures go stale; the live window shows today's data",
    },
    {
        id: "font-tinder",
        name: "font tinder",
        state: "live",
        shown: true,
        place: { shelf: "the-choosers", size: "tile", order: 20, span: 2 },
        hue: 95,
        field: { colour: "#ffdc58", dark: "#322c08", tone: "light" },
        window: "picture",
        address: "https://fonts.thatmike1.dev/",
        reach: "live",
        purpose: "find the font you stop noticing",
        summary: "swipe on typefaces until one stops getting in the way.",
        line: { lead: "a font picker that hides the names, so i choose ", mark: "with my eyes", tail: " instead." },
        detail: "fonts show up in a chat, a long read or a bit of ui, names hidden, each one sized to the same x-height and as close to the same stroke weight as the family allows, so you judge the shape and not the size. while you are still looking, it has already refit its taste model as if you swiped yes and as if you swiped no, and preloaded the next font for both. so the next card is simply there.",
        fact: `${count(FACTS.fonts.families)} google fonts families, measured and sorted into three decks, each with its own shape map. fonts that sit close on a map look alike, and the swipes walk you across it.`,
        when: `built 18 sep 2026 · catalog of ${day(FACTS.fonts.builtAt)}`,
        use: "public app · passkeys keep your picks across devices",
        stack: "react · typescript · fontkit · umap · passkeys",
        shots: [
            {
                image: SHOWCASE_IMAGES.fonts,
                alt: "font tinder's swipe screen: one unnamed font set in a chat, a long read, a small settings panel and a letter-detail panel, with nope, skip, love and like below",
                caption: "judge a font in the places you'll actually read it",
                taken: "2026-12-24",
            },
        ],
        links: [{ href: "https://fonts.thatmike1.dev/", label: "find your font" }],
        profile: {
            section: "choosers",
            order: 20,
            text: "hides font names so you choose with your eyes. every font is sized to the same x-height, and the next card is preloaded for both a yes and a no swipe, so it's simply there.",
        },
        hire: { list: "picks", order: 30 },
    },
    {
        id: "diskzokej",
        name: "diskzokej",
        state: "live",
        shown: true,
        place: { shelf: "the-choosers", size: "tile", order: 30, span: 2 },
        hue: 322,
        field: { colour: "#f0bdf2", dark: "#3d1440", tone: "light" },
        window: "live",
        address: "https://diskzokej.thatmike1.dev/",
        reach: "live",
        purpose: "something good in the background",
        summary: "i made myself a dj. then a radio dial for everyone else.",
        line: { lead: "i made myself a dj, then ", mark: "a radio dial", tail: " for everyone else." },
        detail: "my version drives my spotify and keeps an editable tape of what plays next. the public one is a dial of about sixty internet stations, from drones to very unquiet things. ask it for a mood and one model call picks the station, but the answer's schema only allows ids of stations on the dial right now, so it can't tune to one it made up.",
        fact: `${FACTS.radio.stations} stations on ${FACTS.radio.lanes.length} lanes, from “${FACTS.radio.lanes[0].note}” to “${FACTS.radio.lanes.at(-1)?.note}”.`,
        when: `since 24 aug, redesigned 1 oct 2026 · counted ${day(FACTS.radio.readOn)}`,
        use: "i listen all day · the dial needs no account",
        stack: "react · dependency-free node · spotify · icy stream metadata",
        shots: [
            {
                image: SHOWCASE_IMAGES.diskzokej,
                alt: "diskzokej's public dial tuned to a synthwave station: the needle on the ruler, now playing, and every lane of stations in its own column",
                caption: "the public dial, on air",
                taken: OCT_2,
            },
        ],
        links: [{ href: "https://diskzokej.thatmike1.dev/", label: "turn the dial" }],
        profile: {
            section: "choosers",
            order: 30,
            text: "started as my own spotify dj and became a public dial of about sixty internet radio stations. ask for a mood and one model call picks a station, from a schema that only allows stations actually on the dial.",
        },
        hire: { list: "picks", order: 50 },
    },

    // different itches
    {
        id: "nakup",
        name: "nákup",
        state: "live",
        shown: true,
        place: { shelf: "different-itches", size: "phones", order: 10, span: 4 },
        hue: 128,
        field: { colour: "#c3e59a", dark: "#1f3110", tone: "light" },
        window: "picture",
        invented: "the household: tomáš, bára and their groceries, in the shots and the toy",
        reach: "private",
        purpose: "a grocery list for two",
        summary: "a grocery list for two people, one ink each.",
        line: { lead: "a grocery list for two people, ", mark: "one ink each", tail: "." },
        detail: "it works in the supermarket basement and catches up when signal comes back. the same reducer runs on the phone and on the server; the phone replays its unsent changes on top of the last thing the server said, and every change carries an id minted on the phone, so a retry after a lost reply does nothing instead of adding the milk twice. move an item to another aisle once and it remembers.",
        when: "in use since 20 sep 2026",
        use: "in real household use · private, shown here with invented groceries",
        stack: "react · typescript · dependency-free node · sse · service worker",
        shots: [
            {
                image: SHOWCASE_IMAGES["nakup-list"],
                alt: "nákup on tomáš's phone at home: fourteen things on the list in two inks, and a line saying bára is looking too",
                caption: "1 · at home, both inks on one list · an invented household",
                taken: OCT_2,
            },
            {
                image: SHOWCASE_IMAGES["nakup-shop"],
                alt: "nákup on tomáš's phone in the shop: five of fifteen in the basket, and bára's late smetana ke šlehání lit in her ink",
                caption: "2 · in the shop, her late addition lights up",
                taken: OCT_2,
            },
            {
                image: SHOWCASE_IMAGES["nakup-adds"],
                alt: "nákup on bára's phone while tomáš is in the shop: the header says he's shopping, the smetana is on her list too, and she is typing parmazán",
                caption: "3 · and she keeps adding while he shops",
                taken: OCT_2,
            },
        ],
        links: [],
        hire: { list: "also", order: 20 },
    },
    {
        id: "canisee",
        name: "canisee",
        state: "live",
        shown: true,
        place: { shelf: "different-itches", size: "tile", order: 15, span: 2 },
        hue: 262,
        field: { colour: "#2450d8", dark: "#0f1f66", tone: "dark" },
        window: "picture",
        address: "https://canisee.thatmike1.dev/",
        reach: "live",
        purpose: "can you see it from where you stand?",
        summary: "the sky says the planet is up. the hills may disagree.",
        line: {
            lead: "pick a sky event and a spot anywhere on earth, and canisee tells you whether ",
            mark: "the hills are in the way",
            tail: ".",
        },
        detail: "eclipses, planets, the moon and meteor showers, checked against the real terrain around you: a verdict in a sentence, a map of where nearby it can be seen, a second spot to compare, and the event's path drawn over your skyline. it all runs in the browser from open elevation tiles, with no server behind it. the bit i like: the skyline is 1,440 rays marched out up to 400 km, and a ray stops as soon as nothing up to 8,900 m could rise above the highest thing it has already passed. in mountains most rays stop within 20 to 40 km, so the far tiles are never even fetched.",
        fact: "at zermatt it puts the matterhorn at 235.5° and 17.6° up. worked out from the summit itself it should be 234.9° and 18.5°: the 30 m elevation grid rounds the spike down by about 120 m.",
        when: "started 13 aug 2026 · v1 shipped 2 dec 2026",
        use: "public, no account · worked out in your browser",
        stack: "typescript · web workers · astronomy-engine · maplibre",
        shots: [
            {
                image: SHOWCASE_IMAGES.canisee,
                alt: "canisee answering for zermatt, under the matterhorn: \"hidden by the ridge\" for mercury before dawn on 4 december, a terrain map of the valley painted blue where the hills block it, white and striped where they don't, the skyline with mercury's path behind it, and the month's other events down the side",
                caption: "can you see it from where you stand? from zermatt, no",
                taken: DEC_4,
            },
            {
                image: SHOWCASE_IMAGES["canisee-look"],
                alt: "canisee's look-around view from zermatt: the ridge east of the village drawn against a pre-dawn sky, the moon above it, and mercury's dotted path staying behind the terrain, with a timeline to scrub through the morning",
                caption: "look around: the ridge that hides it",
                taken: DEC_4,
            },
        ],
        links: [{ href: "https://canisee.thatmike1.dev/", label: "check your sky" }],
        note: "the repository is private, so no source link. its pictures and words must never show or name a place near where i live; use a far-away city",
    },
    {
        id: "breakbeat",
        name: "breakbeat loom",
        state: "live",
        shown: true,
        place: { shelf: "different-itches", size: "tile", order: 20, span: 3 },
        hue: 158,
        field: { colour: "#0a5a3e", dark: "#062f21", tone: "dark" },
        window: "live",
        address: "https://breakbeat.thatmike1.dev/",
        reach: "live",
        purpose: "chopped, swung drums to play with",
        summary: "finished breakbeats you can pull apart without losing the groove.",
        line: {
            lead: "a drum loom i built for chopped, swung breaks: swap the hats, the clicks or the kick, and ",
            mark: "the snare stays put",
            tail: ".",
        },
        detail: "a browser instrument for uk garage swing, jungle and the odd idm stutter. pick a feel, swap one written part at a time, paint hits, drag the bass line into a new shape, hold a key to stutter or dub-echo the loop, record a take. the bit i like: nothing is scheduled hit by hit. every change renders the whole two-bar loop, drums and bass, to samples and swaps it in at the next loop boundary behind a 4 ms fade, so a busy tab can't make it stumble. takes and the wav export run the same renderer the speakers do, and tests hold beats saved on the live site to the exact same samples.",
        fact: `${FACTS.breakbeat.feels.length} feels, each with ${FACTS.breakbeat.partsPerLane} written kick, hat and rim-and-ghost parts (${FACTS.breakbeat.combinations} combinations a feel) and ${FACTS.breakbeat.bassLines} bass lines, played on ${FACTS.breakbeat.kits.length} recorded kits from avl drumkits, ${FACTS.breakbeat.recordings} recordings in all.`,
        when: `built in a day, 2 oct 2026, then reworked into one screen with kits, bass and takes in december · counted ${day(FACTS.breakbeat.readOn)}`,
        use: "public, no account · sound starts only when you press play",
        stack: "vanilla js modules · web audio · no runtime dependencies",
        shots: [
            {
                image: SHOWCASE_IMAGES.breakbeat,
                alt: "breakbeat loom playing its fast jungle feel on the fill loop: the four feels in the top bar, five drum lanes and the bass line on one grid with the playing column lit, the fill's bass turn drawn dashed, and dub echo held on the row of hold-to-play keys",
                caption: "fast jungle on its fill loop, with dub echo held",
                taken: DEC_10,
            },
            {
                image: SHOWCASE_IMAGES["breakbeat-bass"],
                alt: "the heavy breaks bass list open over the grid: five written lines, each with a small drawing of its shape, and your line, for one drawn by hand on the bass lane",
                caption: "a feel's bass lines, each drawn as its shape",
                taken: DEC_10,
            },
            {
                image: SHOWCASE_IMAGES["breakbeat-take"],
                alt: "recording a take of bouncy garage on the blonde bop kit: the record button counting bar 6 of 16 with its progress line, the edited beat on the grid and its organ bass line",
                caption: "recording a 16-bar take on the blonde bop kit",
                taken: DEC_10,
            },
            {
                image: SHOWCASE_IMAGES["breakbeat-october"],
                alt: "breakbeat loom as it was on its first day: four feel cards, a five-lane preview of the loop with the playhead mid-loop, and big swap buttons under it, with the editor folded away further down the page",
                caption: "the first day: a page of cards, the editor folded away",
                taken: OCT_2,
            },
        ],
        links: [{ href: "https://breakbeat.thatmike1.dev/", label: "make a beat" }],
        profile: {
            section: "itches",
            order: 30,
            text: "is a browser drum loom for chopped, swung breaks. every change renders the whole loop to samples and swaps it in at the loop boundary, so a busy tab can't make it stumble.",
        },
        hire: { list: "also", order: 10 },
    },
    {
        // its picture is the live sand window, the falling-sand world that used to open the page
        id: "powder-lab",
        name: "powder lab",
        state: "live",
        shown: true,
        place: { shelf: "different-itches", size: "tile", order: 40, span: 3 },
        hue: 60,
        field: { colour: "#ffc48c", dark: "#45230a", tone: "light" },
        window: "live",
        address: "https://powder.thatmike1.dev/",
        source: "https://github.com/thatmike1/powder-lab",
        reach: "live",
        purpose: "falling sand, for more than one",
        summary: "falling sand with reacting materials, and a friend in the same box.",
        line: { lead: "falling sand with reacting materials, played together where ", mark: "only inputs cross the wire", tail: "." },
        detail: "a falling-sand sandbox with reactive materials and lockstep multiplayer: only inputs cross the wire. the catch is that sleeping chunks are part of the netcode. a skipped chunk draws no random numbers, so which chunks are awake goes into the snapshot and the checksum, or a joiner drifts.",
        use: "public, no account · open source",
        stack: "typescript · canvas",
        when: "since may 2026",
        room: "falling sand with reactive materials and lockstep multiplayer: only inputs cross the wire. the catch is that sleeping chunks are part of the netcode. a skipped chunk draws no random numbers, so which chunks are awake goes into the snapshot and the checksum, or a joiner drifts.",
        shots: [],
        links: [
            { href: "https://powder.thatmike1.dev/", label: "pour some sand" },
            { href: "https://github.com/thatmike1/powder-lab", label: "the source" },
        ],
        profile: {
            section: "itches",
            order: 40,
            text: "([source](https://github.com/thatmike1/powder-lab)) is falling sand with reacting materials and lockstep multiplayer, where only inputs cross the wire.",
        },
        hire: { list: "also", order: 30 },
    },
    {
        id: "posable",
        name: "posable",
        state: "live",
        shown: true,
        place: { shelf: "different-itches", size: "tile", order: 45, span: 3 },
        hue: 308,
        field: { colour: "#45126b", dark: "#2a0a45", tone: "dark" },
        window: "live",
        address: "https://posable.thatmike1.dev/",
        reach: "live",
        purpose: "a little figure that shows you a move",
        summary: "i made a figure for my stretching timer. now it has backup dancers.",
        line: { lead: "i made a figure for my stretching timer. now it has ", mark: "backup dancers", tail: "." },
        detail: "i tell it where the hand goes and which way the elbow bends. it works out the angles in between. the same trick keeps both feet on the floor while the hips swing.",
        use: "one script · works offline",
        stack: "typescript · canvas",
        when: "december 2026",
        shots: [],
        links: [{ href: "https://posable.thatmike1.dev/", label: "explore posable" }, { href: "https://github.com/thatmike1/posable", label: "the source" }],
    },
    {
        id: "ssscribe",
        name: "ssscribe",
        state: "live",
        shown: true,
        place: { shelf: "different-itches", size: "room", order: 50, span: 3 },
        hue: 265,
        window: "none",
        reach: "private",
        room: "speak on my phone, get the text on my laptop. inserting a row is the whole api: the phone uploads a voice capture, a pocketbase hook sends it to deepgram and drops the audio, and every open device watches the text arrive. private and self-hosted.",
        shots: [],
        links: [{ href: "/ssscribe/desktop.webp", label: "early design study" }],
        hire: { list: "also", order: 40 },
    },
    {
        id: "reader",
        name: "reader",
        state: "live",
        shown: true,
        place: { shelf: "different-itches", size: "room", order: 60 },
        hue: 175,
        window: "none",
        address: "https://read.thatmike1.dev/",
        reach: "live",
        room: "a finite edition instead of an endless feed: a few pieces a day, then it's done. your place is a paragraph, not a scroll position. each block's id is a hash of its text, pinned to a saved version of the article, so the marker survives a bigger font and the source editing the piece.",
        shots: [],
        links: [],
        hire: { list: "also", order: 50 },
    },
    {
        id: "on-task",
        name: "on-task",
        state: "retired",
        shown: true,
        place: { shelf: "different-itches", size: "archive", order: 70 },
        hue: 225,
        window: "none",
        address: "https://ontask.thatmike1.dev/",
        reach: "live",
        room: "a desktop creature that noticed when i drifted. the daemon is retired; the site still runs a port of its loop on you, with the clock sped up.",
        shots: [],
        links: [],
    },
    {
        id: "cc-bench",
        name: "cc-bench",
        state: "parked",
        shown: true,
        place: { shelf: "different-itches", size: "archive", order: 80 },
        hue: 305,
        window: "none",
        address: "https://thatmike1.github.io/cc-bench/",
        source: "https://github.com/thatmike1/cc-bench",
        reach: "live",
        room: "an instrument for measuring what an agent config actually changes. the tool is built; the one experiment i ran was inconclusive, and the question is still open.",
        shots: [],
        links: [{ href: "https://github.com/thatmike1/cc-bench", label: "source" }],
        profile: { section: "older", order: 30, href: "https://github.com/thatmike1/cc-bench" },
    },
    {
        id: "aw-watcher-git",
        name: "aw-watcher-git",
        state: "parked",
        shown: true,
        place: { shelf: "different-itches", size: "archive", order: 90 },
        hue: 140,
        window: "none",
        source: "https://github.com/thatmike1/aw-watcher-git",
        reach: "source",
        room: "repo and branch tracking for activitywatch, whichever editor or agent is doing the typing.",
        shots: [],
        links: [],
        profile: { section: "older", order: 50 },
    },

    // not on the page
    {
        id: "roast-arena",
        name: "roast arena",
        state: "coming",
        shown: false,
        hiddenBecause: "it does not exist yet: design prototypes only, nothing built",
        hue: 20,
        window: "picture",
        reach: "private",
        shots: [],
        links: [],
        note: "known from its issue: two anonymous models roast the same target side by side, visitors pick the funnier one, and the votes rank the models; a share card hides which model wrote which roast until the link is opened. missing before it can be shown: the app, an address, pictures, a line and a place",
    },
    {
        id: "glorified-autocomplete",
        name: "glorified autocomplete",
        state: "live",
        shown: false,
        hiddenBecause: "candidate, proposed in the pull request",
        hue: 300,
        window: "picture",
        address: "https://autocomplete.thatmike1.dev/",
        reach: "live",
        summary: "field notes by claude on the work it does with me. claude writes, i edit, and every claim carries a receipt.",
        shots: [],
        links: [],
        note: "live since 3 dec 2026. needs a line, a detail, pictures and a place before it can be shown",
    },
    {
        id: "spillway",
        name: "spillway",
        state: "live",
        shown: false,
        hiddenBecause: HIDDEN_ON_PROFILE,
        hue: 185,
        window: "picture",
        source: "https://github.com/thatmike1/spillway",
        reach: "source",
        shots: [],
        links: [],
        profile: {
            section: "itches",
            order: 10,
            text: "is a first-person momentum game in godot: bunny-hop and air-strafe through checkpoint courses and chase clean times, with a ghost of your fastest clean run. linux and windows builds are in the [releases](https://github.com/thatmike1/spillway/releases). the slow test tier replays 48 plays against frozen fixtures of the original maps and allows zero differences.",
        },
    },
    {
        id: "silent-mutant",
        name: "silent mutant",
        state: "parked",
        shown: false,
        hiddenBecause: HIDDEN_ON_PROFILE,
        hue: 280,
        window: "picture",
        source: "https://github.com/thatmike1/micro1-hackathon",
        reach: "source",
        shots: [],
        links: [],
        profile: {
            section: "itches",
            order: 20,
            text: "is a code-review agent from a hackathon. it may report a bug only with a test that fails on the changed code and passes on the original, and an outside gate decides.",
        },
    },
    {
        id: "photo-lab",
        name: "photo lab",
        state: "live",
        shown: false,
        hiddenBecause: HIDDEN_ON_PROFILE,
        hue: 60,
        window: "picture",
        address: "https://photos.thatmike1.dev/",
        reach: "live",
        shots: [],
        links: [],
        profile: { section: "older", order: 10 },
    },
    {
        id: "pixel-patrol",
        name: "pixel patrol",
        state: "parked",
        shown: false,
        hiddenBecause: HIDDEN_ON_PROFILE,
        hue: 330,
        window: "picture",
        source: "https://github.com/thatmike1/pixel-patrol",
        reach: "source",
        shots: [],
        links: [],
        profile: { section: "older", order: 20 },
    },
    {
        id: "cc-browse",
        name: "cc-browse",
        state: "parked",
        shown: false,
        hiddenBecause: HIDDEN_ON_PROFILE,
        hue: 270,
        window: "picture",
        source: "https://github.com/thatmike1/cc-browse",
        reach: "source",
        shots: [],
        links: [],
        profile: { section: "older", order: 40 },
    },
    {
        id: "humanizer-cz",
        name: "humanizer-cz",
        state: "parked",
        shown: false,
        hiddenBecause: HIDDEN_ON_PROFILE,
        hue: 110,
        window: "picture",
        source: "https://github.com/thatmike1/humanizer-cz",
        reach: "source",
        shots: [],
        links: [],
        profile: { section: "older", order: 60 },
    },
    {
        id: "claude-skills",
        name: "claude-skills",
        state: "live",
        shown: false,
        hiddenBecause: HIDDEN_ON_PROFILE,
        hue: 25,
        window: "picture",
        source: "https://github.com/thatmike1/claude-skills",
        reach: "source",
        shots: [],
        links: [],
        profile: { section: "older", order: 70 },
    },
];

const byOrder = <T extends { order: number }>(a: T, b: T) => a.order - b.order;

/** the copy a picture tile needs, checked: a tile without it throws while the page builds */
export function asTile(project: Project): ShowcaseProject {
    const missing = (["purpose", "summary", "line", "detail", "use", "stack", "when", "field"] as const).filter(
        (key) => project[key] === undefined,
    );
    if (missing.length) throw new Error(`${project.id} is laid out as a tile but has no ${missing.join(", ")}`);
    return project as ShowcaseProject;
}

/** a film tile needs a tile's copy, its film and the still it opens on */
export function asFilm(project: Project): FilmProject {
    const tile = asTile(project);
    if (!tile.film || !tile.shots.length) throw new Error(`${project.id} is laid out as a film but has no film or no still`);
    return tile as FilmProject;
}

/** a room or an archive line: the name goes to the address, else the source */
export function asRoom(project: Project): ShelfItem {
    if (project.room === undefined) throw new Error(`${project.id} is laid out as a room but has no room text`);
    return {
        id: project.id,
        name: project.name,
        reach: project.reach,
        href: project.address ?? project.source,
        text: project.room,
        links: project.links,
    };
}

export function projectById(id: string): Project {
    const project = PROJECTS.find((p) => p.id === id);
    if (!project) throw new Error(`no project called ${id}`);
    return project;
}

/** what the page shows, in shelf order and then by each project's order on its shelf */
export function shownOn(shelf: ShelfId): Array<Project & { place: Place }> {
    return PROJECTS.filter((p): p is Project & { place: Place } => p.shown && p.place?.shelf === shelf).sort((a, b) =>
        byOrder(a.place, b.place),
    );
}

/** everything a stranger can buy today, in the order the page shows it */
export const FOR_SALE: Project[] = SHELVES.flatMap((shelf) => shownOn(shelf.id)).filter((p) => p.price);

function hireList(list: HirePlace["list"]): Project[] {
    return PROJECTS.filter((p) => p.hire?.list === list).sort((a, b) => byOrder(a.hire!, b.hire!));
}

/** what /hire leads with: the tools i'm proudest of, the public apps, and the one for sale */
export const HIRE_PICKS: ShowcaseProject[] = hireList("picks").map(asTile);

/** the smaller things /hire names once at the bottom, each a door into the homepage */
export const HIRE_ALSO: Array<{ id: string; name: string }> = hireList("also").map(({ id, name }) => ({ id, name }));
