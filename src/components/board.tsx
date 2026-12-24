import { lazy, useState } from "react";
import type { ComponentType, CSSProperties, LazyExoticComponent, ReactNode } from "react";
import { useArrival } from "../lib/arrival";
import { day, FACTS } from "../lib/facts";
import { TRIED_HEADINGS } from "../lib/red-pen/lines";
import { asFilm, asRoom, asTile, FOR_SALE, SHELVES, shownOn } from "../lib/showcase";
import type {
    DatedShot,
    FilmProject,
    Line,
    Project,
    Reach,
    Shelf as ShelfData,
    ShelfItem,
    ShowcaseProject,
    Span,
} from "../lib/showcase";
import { BuzzPhone } from "./buzz/buzz-phone";
import { FilmPlayer } from "./film-player";
import { LazyMini } from "./minis/lazy-mini";
import { CommitPiles, DiffGrains, FontMaps, GrooveGrains, PricePiles, RadioDial, SongGrains } from "./pixel-charts";
import { ShowcaseImage } from "./showcase-image";
import { StringEdge } from "./strings/string-edge";
import { WINDOWS } from "./windows";
import type { LiveWindow } from "./windows";
import "./board.css";

/**
 * beadside's fact is a thing, not a number: the first issue anyone else opened on
 * it, quoted as github shows it
 */
function IssueOne() {
    const issue = FACTS.beadsideIssue;
    // github renders the backticks as code; so does this
    const parts = issue.title.split("`");
    return (
        <figure className="issue">
            <figcaption className="issue-meta">
                <a href={`https://github.com/thatmike1/beadside/issues/${issue.number}`}>
                    thatmike1/beadside #{issue.number}
                </a>
                <span>{issue.state}</span>
            </figcaption>
            <p className="issue-title">
                {parts.map((part, i) => (i % 2 ? <code key={i}>{part}</code> : part))}
            </p>
        </figure>
    );
}

/** the small chart that goes with each project's fact; a miniature replaces one where it says more */
const CHARTS: Record<string, ReactNode> = {
    barkestra: <SongGrains />,
    "apify-actors": <PricePiles />,
    beadside: <IssueOne />,
    tally: <CommitPiles />,
    "t3-code": <DiffGrains />,
    "font-tinder": <FontMaps />,
    diskzokej: <RadioDial />,
    breakbeat: <GrooveGrains />,
};

type Toy = {
    toy: LazyExoticComponent<ComponentType>;
    label: string;
    minHeight: string;
    caption: ReactNode;
};

/**
 * each toy is its own chunk, fetched only when the reader gets near it. a toy is a
 * miniature on invented data; the model map's miniature reads live data, so it is
 * one of the live windows below instead
 */
const TOYS: Record<string, Toy> = {
    beadside: {
        toy: lazy(() => import("./minis/beadside-mini")),
        label: "a working miniature of beadside's note handoff",
        minHeight: "22rem",
        caption: (
            <>
                <b>try it:</b> slide a note to the next agent. it starts from scratch. (the tea shop
                is made up.)
            </>
        ),
    },
    oneset: {
        toy: lazy(() => import("./minis/oneset-mini")),
        label: "a working miniature of one oneset action reached through four doors",
        minHeight: "23.5rem",
        caption: (
            <>
                <b>try it:</b> drop the oat milk through any door. same shopping list. (nothing leaves
                your browser.)
            </>
        ),
    },
    tally: {
        toy: lazy(() => import("./minis/tally-mini")),
        label: "a working miniature of tally's block explanation",
        minHeight: "22rem",
        caption: (
            <>
                <b>try it:</b> pull the meter apart. who ate my five-hour limit? (four invented
                sessions.)
            </>
        ),
    },
    nakup: {
        toy: lazy(() => import("./minis/nakup-mini")),
        label: "a working miniature of nákup, with tomáš and bára's invented list",
        minHeight: "40rem",
        caption: (
            <>
                <b>try it:</b> the real app is czech; this one speaks english so you can play.
                pick whose phone you're holding, tick what the other one added, add something.
                the people and the groceries are made up.
            </>
        ),
    },
};

/**
 * the small live windows into the real apps (src/components/windows), keyed by
 * project id like the toys. a project whose entry says `window: "live"` gets its
 * window under its picture, or in its picture's place when it has none
 */
const liveWindow = (project: Project): LiveWindow | undefined =>
    project.window === "live" ? (WINDOWS as Record<string, LiveWindow | undefined>)[project.id] : undefined;

/** what a screenshot is and when it was taken, said before its caption */
const pictureStamp = (shot: DatedShot) => `picture · ${day(shot.taken)}`;

const REACH: Record<Reach, string> = {
    live: "open it",
    source: "run the repo",
    private: "stays at home",
};

/**
 * the lit phrase of a sentence headline. the pen underlines it the first time its
 * line scrolls into view, once; a line already on screen when the page lands is
 * underlined from the start, and so is every line for a reader who asked for less
 * motion
 */
export function Lit({ children }: { children: ReactNode }) {
    const [ref, arrival] = useArrival<HTMLElement>(0.9);
    return (
        <em ref={ref} data-arrival={arrival}>
            {children}
        </em>
    );
}

/**
 * the generic heading an agent wrote first, struck out before my own. the strike is
 * drawn once as it scrolls in; a screen reader only gets the heading that stands
 */
export function Tried({ over, ink }: { over: string; ink: 1 | 2 | 3 | 4 }) {
    const [ref, arrival] = useArrival<HTMLElement>(0.9);
    const words = TRIED_HEADINGS[over];
    if (!words) return null;
    return (
        <s className="tried" ref={ref} data-arrival={arrival} data-ink={ink} aria-hidden="true">
            {words}
        </s>
    );
}

/** which agent had a go at which shelf */
const TRIED_BY: Partial<Record<ShelfData["id"], 1 | 2 | 3 | 4>> = {
    paid: 4,
    "the-desk": 3,
    "the-choosers": 2,
    "different-itches": 1,
};

export function Marked({ line }: { line: Line }) {
    return (
        <>
            {line.lead}
            <Lit>{line.mark}</Lit>
            {line.tail}
        </>
    );
}

/** where a visitor can reach a project, said in the corner of its block and a way there */
function ReachMark({ project }: { project: Project }) {
    const className = `tile-reach tile-reach--${project.reach}`;
    const href = project.reach === "source" ? project.source : project.address;
    if (project.reach === "private" || !href) return <span className={className}>{REACH[project.reach]}</span>;
    return (
        <a className={`${className} no-arrow`} href={href} aria-label={`${REACH[project.reach]}: ${project.name}`}>
            {REACH[project.reach]}
        </a>
    );
}

function Name({ project, heading: Heading = "h3" }: { project: Project; heading?: "h2" | "h3" }) {
    return (
        <Heading className="tile-name" id={`name-${project.id}`}>
            <span>{project.name}</span>
            <ReachMark project={project} />
        </Heading>
    );
}

function Links({ project }: { project: ShowcaseProject }) {
    if (!project.links.length) return null;
    return (
        <ul className="tile-links">
            {project.links.map((link) => (
                <li key={link.href}>
                    <a href={link.href}>{link.label}</a>
                </li>
            ))}
        </ul>
    );
}

/**
 * what each tile's screenshot takes on screen, for its srcset: beside the words in a
 * block of its own width, and small beside a toy, since the toy is the look there
 */
const SIZES: Record<Span, { look: string; small: string }> = {
    2: { look: "(min-width: 1200px) 29vw, (min-width: 900px) 44vw, calc(100vw - 2.5rem)", small: "(min-width: 1200px) 13vw, (min-width: 900px) 20vw, calc(100vw - 2.5rem)" },
    3: { look: "(min-width: 1200px) 26vw, (min-width: 900px) 44vw, calc(100vw - 2.5rem)", small: "(min-width: 1200px) 20vw, (min-width: 900px) 20vw, calc(100vw - 2.5rem)" },
    4: { look: "(min-width: 1200px) 36vw, (min-width: 900px) 44vw, calc(100vw - 2.5rem)", small: "(min-width: 1200px) 26vw, (min-width: 900px) 20vw, calc(100vw - 2.5rem)" },
    6: { look: "(min-width: 900px) 54vw, calc(100vw - 2.5rem)", small: "(min-width: 900px) 40vw, calc(100vw - 2.5rem)" },
};

/** the then and now pair: two shots side by side under the words */
const PROGRESS_SIZES = "(min-width: 900px) 13vw, 46vw";

/**
 * a project is folded to what it is, what it looks like and the way in; this opens the
 * rest of its words in place, on every screen
 */
function useFold(id: string) {
    const [open, setOpen] = useState(false);
    const more = (
        <button type="button" className="tile-more" aria-expanded={open} aria-controls={id} onClick={() => setOpen(!open)}>
            {open ? "fold it up" : "the story"}
        </button>
    );
    return { open: open || undefined, more };
}

/**
 * on a phone there's room for the picture or the toy, so the picture has a button on it
 * that turns it into the toy. a wide screen shows both and has no use for it (board.css)
 */
function useTry(id: string) {
    const [playing, setPlaying] = useState(false);
    const tryIt = (
        <button type="button" className="tile-try" aria-expanded={playing} aria-controls={id} onClick={() => setPlaying(!playing)}>
            {playing ? "back to the picture" : "play with it"}
        </button>
    );
    return { playing: playing || undefined, tryIt };
}

/**
 * the story in two parts: what it is, which a wide screen always shows, and the rest of
 * it, a press away. the first part is whole sentences, as many as it takes to say anything
 */
function Story({ detail }: { detail: string }) {
    const at = detail.slice(60).search(/[.!?] /);
    const cut = at < 0 ? detail.length : at + 61;
    return (
        <p className="tile-detail">
            {detail.slice(0, cut)}
            {cut < detail.length ? <span className="tile-rest">{detail.slice(cut)}</span> : null}
        </p>
    );
}

/** the project's hue and its block's two flat colours, bright and dark, for the tokens board.css makes of them */
const painted = (project: Pick<Project, "hue" | "field">) =>
    ({ "--tile-hue": project.hue, "--field": project.field?.colour, "--field-dark": project.field?.dark }) as CSSProperties;

/** a toy or a live window, mounted near the viewport behind a slot of its height */
function Play({ play, live, className }: { play: Toy; live: boolean; className: string }) {
    return (
        <LazyMini
            className={`${className} ${live ? "tile-window" : "tile-toy"}`}
            toy={play.toy}
            label={play.label}
            minHeight={play.minHeight}
            stamp={live ? "live" : "miniature"}
            caption={play.caption}
        />
    );
}

/**
 * then and now: two of the project's shots side by side, each under the day it was
 * taken, so the progress reads on the page; both open the viewer at their own shot
 */
function Progress({ project }: { project: ShowcaseProject }) {
    const { progress, shots } = project;
    if (!progress) return null;
    const pair = [
        { word: "before", index: progress.before },
        { word: "now", index: progress.after },
    ];
    return (
        <section className="tile-progress" aria-label={`${project.name}, before and after`}>
            <p className="progress-head">
                {`the same board, ${day(shots[progress.before].taken)} and ${day(shots[progress.after].taken)}`}
            </p>
            <ol className="progress-pair">
                {pair.map(({ word, index }) => (
                    <li key={word}>
                        <ShowcaseImage
                            shots={shots}
                            index={index}
                            sizes={PROGRESS_SIZES}
                            showCaption={false}
                            hint="enlarge"
                        />
                        <p className="progress-label">
                            <b>{word}</b>
                            {` · ${day(shots[index].taken)}`}
                        </p>
                    </li>
                ))}
            </ol>
        </section>
    );
}

/**
 * one project on the board, a block in its own colour: its name and its story in a
 * sentence, then the look of it, which is its toy or live window where it has one with a
 * small picture beside it, and its picture where it hasn't. one true fact with its date
 * and the way in follow. a project's other screens wait in the viewer. every piece is a
 * child of one grid, and board.css places them by how wide the block is
 */
function Tile({ project, span, priority = false }: { project: ShowcaseProject; span: Span; priority?: boolean }) {
    const chart = CHARTS[project.id];
    const toy = TOYS[project.id];
    const live = liveWindow(project);
    // the shot that leads here (the list can pick another than the first); a project
    // without a picture shows its live window where the picture would be
    const leadIndex = project.place?.shot ?? 0;
    const lead = project.shots[leadIndex];
    const play = toy ?? live;
    const plays = Boolean(play) && Boolean(lead);
    const [ref, arrival] = useArrival<HTMLElement>(0.12);
    const { open, more } = useFold(project.id);
    const { playing, tryIt } = useTry(project.id);
    return (
        <article
            className={`tile strung${plays ? " tile--toy" : live ? " tile--window" : ""}`}
            id={project.id}
            ref={ref}
            data-arrival={arrival}
            data-open={open}
            data-playing={playing}
            aria-labelledby={`name-${project.id}`}
            data-tone={project.field.tone}
            style={painted(project)}
        >
            <StringEdge />
            {plays ? tryIt : null}
            {more}
            <div className="tile-story">
                <header className="tile-head">
                    <Name project={project} />
                    <p className="tile-line">
                        <Marked line={project.line} />
                    </p>
                </header>
                <Story detail={project.detail} />
                <div className="tile-notes">
                    <div className="tile-meta">
                        <p className="tile-use">{project.use}</p>
                        <Links project={project} />
                    </div>
                    {chart || project.fact ? (
                        <div className="tile-fact">
                            {chart}
                            {project.fact ? <p>{project.fact}</p> : null}
                        </div>
                    ) : null}
                    <div className="tile-spec">
                        <p className="tile-stack">{project.stack}</p>
                        <p className="tile-when">{project.when}</p>
                    </div>
                </div>
            </div>
            <div className="tile-main">
                {lead ? (
                    <ShowcaseImage
                        className="tile-shot"
                        shots={project.shots}
                        index={leadIndex}
                        sizes={SIZES[span][plays ? "small" : "look"]}
                        priority={priority}
                        stamp={pictureStamp(lead)}
                    />
                ) : live ? (
                    <Play play={live} live className="tile-shot" />
                ) : null}
                <Progress project={project} />
                {plays && play ? <Play play={play} live={!toy} className="tile-play" /> : null}
            </div>
        </article>
    );
}

/**
 * a phones tile: a story told on phone screens, like nákup's evening on two phones,
 * and a list you can poke at yourself. the class keeps nákup's name, which board.css
 * styles it by
 */
function PhonesTile({ project }: { project: ShowcaseProject }) {
    const toy = TOYS[project.id];
    const { open, more } = useFold(project.id);
    const { playing, tryIt } = useTry(project.id);
    return (
        <article
            className="tile strung tile--nakup"
            id={project.id}
            data-open={open}
            data-playing={playing}
            aria-labelledby={`name-${project.id}`}
            data-tone={project.field.tone}
            style={painted(project)}
        >
            <StringEdge />
            {toy ? tryIt : null}
            {more}
            <header className="tile-head">
                <Name project={project} />
                <p className="tile-line">
                    <Marked line={project.line} />
                </p>
            </header>
            <ol className="tile-phones" aria-label="one evening on two phones">
                {project.shots.map((shot, index) => (
                    <li key={shot.image.src}>
                        <ShowcaseImage
                            className="tile-phone"
                            shots={project.shots}
                            index={index}
                            hint="enlarge"
                            stamp={index === 0 ? pictureStamp(shot) : undefined}
                            sizes="(min-width: 1200px) 11vw, (min-width: 900px) 170px, 158px"
                        />
                    </li>
                ))}
            </ol>
            <Story detail={project.detail} />
            {toy ? <Play play={toy} live={false} className="tile-play" /> : null}
            <div className="tile-meta">
                <p className="tile-use">{project.use}</p>
            </div>
            <div className="tile-spec">
                <p className="tile-stack">{project.stack}</p>
                <p className="tile-when">{project.when}</p>
            </div>
        </article>
    );
}

/**
 * a film tile: a portrait film that plays with sound on a press, beside its story. it is
 * a section of its own, with no shelf header over it, so its name is the section's
 * heading and its line is set as big as a shelf's. the small print under the film says how it was made
 */
function FilmTile({ project }: { project: FilmProject }) {
    const { film, shots } = project;
    const { open, more } = useFold(project.id);
    return (
        <article
            className="tile strung tile--film"
            id={project.id}
            data-open={open}
            aria-labelledby={`name-${project.id}`}
            data-tone={project.field.tone}
            style={painted(project)}
        >
            <StringEdge />
            {more}
            <header className="tile-head">
                <Name project={project} heading="h2" />
                <p className="tile-line">
                    <Marked line={project.line} />
                </p>
            </header>
            <figure className="tile-shot">
                <FilmPlayer film={film} still={shots[0]} sizes="(min-width: 900px) 20vw, 88vw" />
                <figcaption className="film-small">{film.small}</figcaption>
            </figure>
            <div className="tile-meta">
                <Links project={project} />
                <p className="tile-use">{project.use}</p>
            </div>
            <Story detail={project.detail} />
            <div className="tile-song">{CHARTS[project.id]}</div>
            <div className="tile-fact">{project.fact ? <p>{project.fact}</p> : null}</div>
            <div className="tile-spec">
                <p className="tile-stack">{project.stack}</p>
                <p className="tile-when">{project.when}</p>
            </div>
        </article>
    );
}

/**
 * buzz's tile: the story, and the phone itself with made-up questions on it. nothing
 * here leads to the real one, which is mine alone
 */
function BuzzTile({ project }: { project: ShowcaseProject }) {
    const { open, more } = useFold(project.id);
    return (
        <article
            className="tile strung tile--buzz"
            id={project.id}
            data-open={open}
            aria-labelledby={`name-${project.id}`}
            data-tone={project.field.tone}
            style={painted(project)}
        >
            <StringEdge />
            {more}
            <header className="tile-head">
                <Name project={project} />
                <p className="tile-line">
                    <Marked line={project.line} />
                </p>
            </header>
            <Story detail={project.detail} />
            <figure className="mini tile-play tile-toy" aria-label="a working miniature of buzz, with made-up questions">
                <BuzzPhone />
                <figcaption className="mini-caption">
                    <span>
                        <span className="mini-stamp">miniature</span> <b>try it:</b> answer a made-up question for me.
                        you can pluck the string under it, too.
                    </span>
                </figcaption>
            </figure>
            <div className="tile-fact">
                <p>{project.fact}</p>
            </div>
            <div className="tile-meta">
                <p className="tile-use">{project.use}</p>
            </div>
            <div className="tile-spec">
                <p className="tile-stack">{project.stack}</p>
                <p className="tile-when">{project.when}</p>
            </div>
        </article>
    );
}

function Room({ item }: { item: ShelfItem }) {
    return (
        <>
            {item.href ? <a href={item.href}>{item.name}</a> : item.name}
            {item.links.map((link) => (
                <span key={link.href}>
                    {" · "}
                    <a href={link.href}>{link.label}</a>
                </span>
            ))}
        </>
    );
}

/** the hue of the smaller rooms' block: a quiet warm grey, so the rooms read as the shelf's end */
const ROOMS_HUE = 70;
const ROOMS_FIELD = { colour: "#e7dbc4", dark: "#28231b", tone: "light" } as const;

/** the smaller things, then the archive folded away under them */
function Rooms({ rooms, archive }: { rooms: ShelfItem[]; archive: ShelfItem[] }) {
    return (
        <section
            className="tile strung tile--list"
            aria-labelledby="smaller-label"
            data-tone={ROOMS_FIELD.tone}
            style={painted({ hue: ROOMS_HUE, field: ROOMS_FIELD })}
        >
            <StringEdge />
            <h3 className="tile-name" id="smaller-label">
                <span>smaller rooms</span>
            </h3>
            <ul className="room-list">
                {rooms.map((item) => (
                    <li id={item.id} key={item.id}>
                        <h4>
                            <Room item={item} />
                        </h4>
                        <p>{item.text}</p>
                    </li>
                ))}
            </ul>
            {archive.length ? (
                <details className="room-archive">
                    <summary>older experiments, still worth a look</summary>
                    <ul>
                        {archive.map((item) => (
                            <li key={item.id}>
                                <Room item={item} />: {item.text}
                            </li>
                        ))}
                    </ul>
                </details>
            ) : null}
        </section>
    );
}

/** one block of a row, and how many sixths of the row it takes */
export type Block = { span: Span } & (
    | { kind: "tile" | "phones" | "buzz"; project: ShowcaseProject }
    | { kind: "film"; project: FilmProject }
    | { kind: "rooms"; rooms: ShelfItem[]; archive: ShelfItem[] }
);

/**
 * a shelf's rows, straight from the list: every shown project on it in its order, side
 * by side until the row is full. the rooms and the archive gather into one block, which
 * sits where the first of them falls
 */
export function shelfRows(shelf: ShelfData["id"]): Block[][] {
    const blocks: Block[] = [];
    for (const project of shownOn(shelf)) {
        const { size, span = 6 } = project.place;
        if (size === "room" || size === "archive") {
            let list = blocks.find((block) => block.kind === "rooms");
            if (!list) blocks.push((list = { kind: "rooms", span, rooms: [], archive: [] }));
            list[size === "room" ? "rooms" : "archive"].push(asRoom(project));
        } else if (size === "film") {
            blocks.push({ kind: "film", span, project: asFilm(project) });
        } else {
            blocks.push({ kind: size, span, project: asTile(project) });
        }
    }
    const rows: Block[][] = [];
    let left = 0;
    for (const block of blocks) {
        if (block.span > left) {
            rows.push([]);
            left = 6;
        }
        rows[rows.length - 1].push(block);
        left -= block.span;
    }
    return rows;
}

function BlockOf({ block, priority }: { block: Block; priority: boolean }) {
    switch (block.kind) {
        case "tile":
            return <Tile project={block.project} span={block.span} priority={priority} />;
        case "phones":
            return <PhonesTile project={block.project} />;
        case "film":
            return <FilmTile project={block.project} />;
        case "buzz":
            return <BuzzTile project={block.project} />;
        case "rooms":
            return <Rooms rooms={block.rooms} archive={block.archive} />;
    }
}

const blockKey = (block: Block) => (block.kind === "rooms" ? "rooms" : block.project.id);

/** a row of blocks. each stands in a cell board.css can measure, so a block lays itself out by its own width */
function ShelfRow({ row, priority }: { row: Block[]; priority: boolean }) {
    return (
        <div
            className="board-row"
            data-count={row.length}
            style={{ "--cols": row.map((block) => `minmax(0, ${block.span}fr)`).join(" ") } as CSSProperties}
        >
            {row.map((block, index) => (
                <div className="board-cell" key={blockKey(block)}>
                    <BlockOf block={block} priority={priority && index === 0} />
                </div>
            ))}
        </div>
    );
}

/** everything a visitor can buy, wherever its tile sits, with its price and a way to it */
function PriceList() {
    return (
        <ul className="price-list">
            {FOR_SALE.map((project) => (
                <li
                    key={project.id}
                    data-tone={project.field?.tone}
                    style={painted(project)}
                >
                    <a href={`#${project.id}`}>{project.name}</a>
                    <span>{project.price}</span>
                </li>
            ))}
        </ul>
    );
}

function Shelf({ shelf, first }: { shelf: ShelfData; first: boolean }) {
    const rows = shelfRows(shelf.id);
    if (!rows.length) return null;
    const { head } = shelf;
    return (
        <section
            className="shelf"
            id={shelf.id}
            aria-labelledby={head ? `${shelf.id}-label` : undefined}
            aria-label={head ? undefined : shelf.label}
        >
            {head ? (
                <header className="shelf-head strung">
                    <StringEdge />
                    <h2 className="board-label" id={`${shelf.id}-label`}>
                        <span>
                            <Tried over={shelf.label} ink={TRIED_BY[shelf.id] ?? 1} />
                            {shelf.label}
                        </span>
                        <span className="board-count">{head.count}</span>
                    </h2>
                    <p className="shelf-lede">
                        <Marked line={head.lede} />
                    </p>
                    <p className="shelf-sub">{head.sub}</p>
                    {head.prices ? <PriceList /> : null}
                </header>
            ) : null}
            {rows.map((row, index) => (
                <ShelfRow
                    key={blockKey(row[0])}
                    row={row}
                    // the first picture on the board is the one worth loading early
                    priority={first && index === 0}
                />
            ))}
        </section>
    );
}

/**
 * the board: the shelves, each a header on the page's ground and then its projects
 * as colour blocks laid out from the list, edge to edge
 */
export function Board() {
    return (
        <div className="board" id="things-i-made">
            <noscript>
                {/* without a script nothing can be unfolded, so nothing is folded */}
                <style>{`.tile :is(.tile-more,.tile-try){display:none!important}.tile:not([data-open]) :is(.tile-detail,.tile-fact,.tile-song,.tile-spec,.tile-progress){display:block!important}.tile:not([data-open]) .tile-rest{display:inline!important}`}</style>
            </noscript>
            {SHELVES.map((shelf, index) => (
                <Shelf key={shelf.id} shelf={shelf} first={index === 0} />
            ))}
        </div>
    );
}
