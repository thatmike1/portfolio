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
        minHeight: "30rem",
        caption: (
            <>
                <b>try it:</b> answer the agent, and the next session reads your note first.
                invented backlog, scripted agent, the real flow.
            </>
        ),
    },
    oneset: {
        toy: lazy(() => import("./minis/oneset-mini")),
        label: "a working miniature of one oneset action reached through four doors",
        minHeight: "27rem",
        caption: (
            <>
                <b>try it:</b> add something on the page, or through the agent, the terminal or the
                script. one action, and the stream says which door it came in by. invented
                list, and every door runs in your browser.
            </>
        ),
    },
    tally: {
        toy: lazy(() => import("./minis/tally-mini")),
        label: "a working miniature of tally's block explanation",
        minHeight: "36.5rem",
        caption: (
            <>
                <b>try it:</b> drag across the block, or point at a session. the four synthetic
                sessions from the screenshot, the same question tally answers.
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
 * what each tile's screenshot takes on screen, for its srcset. a wide tile's shot is
 * about 2.65 of 3.55 shares of the board from 1840px and 2.15 of 3.15 on a laptop; a
 * full spread runs the board's width; a half tile is half of it from 1200px and
 * spreads across the board below that
 */
const SIZES = {
    setup: "(min-width: 1840px) 20vw, (min-width: 900px) min(45vw, 36rem), calc(100vw - 2.5rem)",
    wide: "(min-width: 1840px) 70vw, (min-width: 900px) 64vw, calc(100vw - 2.5rem)",
    full: "(min-width: 1840px) 94vw, (min-width: 900px) 64vw, calc(100vw - 2.5rem)",
    half: "(min-width: 1200px) 46vw, (min-width: 900px) 94vw, calc(100vw - 2.5rem)",
    /** a heavyweight without a toy: beside its story from 1200px, spread across below that */
    plain: "(min-width: 1840px) 72vw, (min-width: 1200px) 66vw, (min-width: 900px) 94vw, calc(100vw - 2.5rem)",
    /** the then and now pair: two shots side by side under the main one */
    progress: "(min-width: 1840px) 22vw, (min-width: 900px) 30vw, 46vw",
} as const;

type Variant = "wide" | "full" | "half";

/**
 * on a phone a project is folded to what it is, what it looks like and the way in; this
 * opens the rest of it in place. a wide screen shows everything and has no button
 * (board.css), so nothing is ever only behind it there
 */
function useFold(id: string, toy = false) {
    const [open, setOpen] = useState(false);
    const more = (
        <button type="button" className="tile-more" aria-expanded={open} aria-controls={id} onClick={() => setOpen(!open)}>
            {open ? "fold it up" : toy ? "story + toy" : "the story"}
        </button>
    );
    return { open: open || undefined, more };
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
                            sizes={SIZES.progress}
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
 * sentence, the real screen as big as the width allows, the toy or the live window
 * where there is one, and one true fact with its date. a project's other screens wait
 * in the viewer. the story and the screen are two stacks; board.css places them per
 * width, and on a phone both dissolve into one column ordered so the screen comes
 * right after the line
 */
function Tile({
    project,
    variant,
    priority = false,
}: {
    project: ShowcaseProject;
    variant: Variant;
    priority?: boolean;
}) {
    const chart = CHARTS[project.id];
    const toy = TOYS[project.id];
    const live = liveWindow(project);
    // the shot that leads here (the list can pick another than the first); a project
    // without a picture shows its live window where the picture would be
    const leadIndex = project.place?.shot ?? 0;
    const lead = project.shots[leadIndex];
    const play = toy ?? live;
    const plays = Boolean(play) && Boolean(lead);
    const setup = project.id === "oneset";
    const [ref, arrival] = useArrival<HTMLElement>(0.12);
    const { open, more } = useFold(project.id, plays);
    const size = setup ? "setup" : variant === "wide" && !plays ? "plain" : variant;
    const classes = [
        "tile strung",
        `tile--${variant}`,
        plays ? "tile--toy" : variant === "wide" ? "tile--plain" : "",
        setup ? "tile--setup" : "",
        project.progress ? "tile--progress" : "",
    ].filter(Boolean);
    return (
        <article
            className={classes.join(" ")}
            id={project.id}
            ref={ref}
            data-arrival={arrival}
            data-open={open}
            aria-labelledby={`name-${project.id}`}
            data-tone={project.field.tone}
            style={painted(project)}
        >
            <StringEdge />
            {more}
            <div className="tile-story">
                <header className="tile-head">
                    <Name project={project} />
                    <p className="tile-line">
                        <Marked line={project.line} />
                    </p>
                </header>
                <p className="tile-detail">{project.detail}</p>
                {/* the notes are one column beside a toy on a wide screen; elsewhere
                    they dissolve and board.css places each one on its own */}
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
                        sizes={SIZES[size]}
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
    const { open, more } = useFold(project.id, true);
    return (
        <article
            className="tile strung tile--nakup"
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
            <ol className="tile-phones" aria-label="one evening on two phones">
                {project.shots.map((shot, index) => (
                    <li key={shot.image.src}>
                        <ShowcaseImage
                            className="tile-phone"
                            shots={project.shots}
                            index={index}
                            hint="enlarge"
                            stamp={index === 0 ? pictureStamp(shot) : undefined}
                            sizes="(min-width: 1840px) 250px, (min-width: 900px) 210px, 220px"
                        />
                    </li>
                ))}
            </ol>
            <p className="tile-detail">{project.detail}</p>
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
                <FilmPlayer film={film} still={shots[0]} sizes="(min-width: 1840px) 460px, (min-width: 900px) 390px, 88vw" />
                <figcaption className="film-small">{film.small}</figcaption>
            </figure>
            <div className="tile-meta">
                <Links project={project} />
                <p className="tile-use">{project.use}</p>
            </div>
            <p className="tile-detail">{project.detail}</p>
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
            <p className="tile-detail">{project.detail}</p>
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

/** one row of a shelf, as the list lays it out */
export type Row =
    | { kind: "tile"; variant: "wide" | "full"; project: ShowcaseProject }
    | { kind: "halves"; projects: ShowcaseProject[] }
    | { kind: "phones"; project: ShowcaseProject }
    | { kind: "film"; project: FilmProject }
    | { kind: "buzz"; project: ShowcaseProject }
    | { kind: "rooms"; rooms: ShelfItem[]; archive: ShelfItem[] };

/**
 * a shelf's rows, straight from the list: every shown project on it in its order.
 * a half joins the half before it when that one is still alone in its row; the rooms
 * and the archive gather into one list, which sits where the first of them falls
 */
export function shelfRows(shelf: ShelfData["id"]): Row[] {
    const rows: Row[] = [];
    for (const project of shownOn(shelf)) {
        const { size } = project.place;
        const last = rows.at(-1);
        if (size === "wide" || size === "full") {
            rows.push({ kind: "tile", variant: size, project: asTile(project) });
        } else if (size === "half") {
            if (last?.kind === "halves" && last.projects.length === 1) last.projects.push(asTile(project));
            else rows.push({ kind: "halves", projects: [asTile(project)] });
        } else if (size === "phones") {
            rows.push({ kind: "phones", project: asTile(project) });
        } else if (size === "film") {
            rows.push({ kind: "film", project: asFilm(project) });
        } else if (size === "buzz") {
            rows.push({ kind: "buzz", project: asTile(project) });
        } else {
            let list = rows.find((row) => row.kind === "rooms");
            if (!list) rows.push((list = { kind: "rooms", rooms: [], archive: [] }));
            list[size === "room" ? "rooms" : "archive"].push(asRoom(project));
        }
    }
    return rows;
}

function ShelfRow({ row, priority }: { row: Row; priority: boolean }) {
    switch (row.kind) {
        case "tile":
            return (
                <div className="board-row">
                    <Tile project={row.project} variant={row.variant} priority={priority} />
                </div>
            );
        case "halves":
            return (
                <div className="board-row board-row--two">
                    {row.projects.map((project) => (
                        <Tile key={project.id} project={project} variant="half" />
                    ))}
                </div>
            );
        case "phones":
            return (
                <div className="board-row">
                    <PhonesTile project={row.project} />
                </div>
            );
        case "film":
            return (
                <div className="board-row">
                    <FilmTile project={row.project} />
                </div>
            );
        case "buzz":
            return (
                <div className="board-row">
                    <BuzzTile project={row.project} />
                </div>
            );
        case "rooms":
            return (
                <div className="board-row">
                    <Rooms rooms={row.rooms} archive={row.archive} />
                </div>
            );
    }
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
                    key={rowKey(row)}
                    row={row}
                    // the first picture on the board is the one worth loading early
                    priority={first && index === 0 && row.kind === "tile"}
                />
            ))}
        </section>
    );
}

function rowKey(row: Row): string {
    switch (row.kind) {
        case "tile":
        case "phones":
        case "film":
        case "buzz":
            return row.project.id;
        case "halves":
            return row.projects.map((p) => p.id).join("+");
        case "rooms":
            return "rooms";
    }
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
                <style>{`.tile .tile-more{display:none!important}.tile:not([data-open]) :is(.tile-detail,.tile-fact,.tile-song,.tile-spec,.tile-progress){display:block!important}`}</style>
            </noscript>
            {SHELVES.map((shelf, index) => (
                <Shelf key={shelf.id} shelf={shelf} first={index === 0} />
            ))}
        </div>
    );
}
