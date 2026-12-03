import { lazy } from "react";
import type { ComponentType, CSSProperties, LazyExoticComponent, ReactNode } from "react";
import { useArrival } from "../lib/arrival";
import { FACTS } from "../lib/facts";
import { asRoom, asTile, SHELVES, shownOn } from "../lib/showcase";
import type { Line, Project, Reach, Shelf as ShelfData, ShelfItem, ShowcaseProject } from "../lib/showcase";
import { LazyMini } from "./minis/lazy-mini";
import { CommitPiles, DiffGrains, FontMaps, GrooveGrains, RadioDial } from "./pixel-charts";
import { ShowcaseImage } from "./showcase-image";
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

/** each toy is its own chunk, fetched only when the reader gets near it */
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
    "model-map": {
        toy: lazy(() => import("./minis/model-map-mini")),
        label: "a working miniature of the model map's frontier chart",
        minHeight: "31rem",
        caption: (
            <>
                <b>try it:</b> point at a dot and the same model's other efforts light up. the
                map's own public data.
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
 * the small live windows into the real apps, keyed by project id like the toys. a
 * project whose entry says `window: "live"` gets its window here, under its picture,
 * once one is registered; until then the picture stands alone
 */
const WINDOWS: Record<string, Toy> = {};

const REACH: Record<Reach, string> = {
    live: "open it",
    source: "run the repo",
    private: "stays at home",
};

/**
 * the lit phrase of a sentence headline. it lights up the first time its line
 * scrolls into view (the highlighter stroke sweeps through at noon, the words take
 * the raspberry after dark); a line already on screen when the page lands is lit
 * from the start, and so is every line for a reader who asked for less motion
 */
export function Lit({ children }: { children: ReactNode }) {
    const [ref, arrival] = useArrival<HTMLElement>(0.9);
    return (
        <em ref={ref} data-arrival={arrival}>
            {children}
        </em>
    );
}

export function Marked({ line }: { line: Line }) {
    return (
        <>
            {line.lead}
            <Lit>{line.mark}</Lit>
            {line.tail}
        </>
    );
}

function Name({ project }: { project: { id: string; name: string; reach: Reach } }) {
    return (
        <h3 className="tile-name" id={`name-${project.id}`}>
            <span>{project.name}</span>
            <span className={`tile-reach tile-reach--${project.reach}`}>{REACH[project.reach]}</span>
        </h3>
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
 * full spread runs the board's width; a half tile is half of it on a wide screen and
 * spreads across the board on a laptop
 */
const SIZES = {
    wide: "(min-width: 1840px) 70vw, (min-width: 900px) 64vw, calc(100vw - 2.5rem)",
    full: "(min-width: 1840px) 94vw, (min-width: 900px) 64vw, calc(100vw - 2.5rem)",
    half: "(min-width: 1840px) 46vw, (min-width: 900px) 94vw, calc(100vw - 2.5rem)",
    /** a heavyweight without a toy: beside its story from 1840px, spread across a laptop */
    plain: "(min-width: 1840px) 70vw, (min-width: 900px) 94vw, calc(100vw - 2.5rem)",
} as const;

type Variant = "wide" | "full" | "half";

/** the project's hue, for the colour blocking board.css paints */
const hued = (project: Project) => ({ "--tile-hue": project.hue }) as CSSProperties;

/**
 * one project on the board: its name and its story in a sentence, the real screen as
 * big as the width allows, the toy where there is one, and one true fact with its
 * date. a project's other screens wait in the viewer. the story and the screen are two
 * stacks; board.css places them per width, and on a phone both dissolve into one
 * column ordered so the screen comes right after the line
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
    const live = project.window === "live" ? WINDOWS[project.id] : undefined;
    return (
        <article
            className={`tile tile--${variant}${toy ? " tile--toy" : variant === "wide" ? " tile--plain" : ""}`}
            id={project.id}
            aria-labelledby={`name-${project.id}`}
            style={hued(project)}
        >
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
                    <div className="tile-fact">
                        {chart}
                        {project.fact ? <p>{project.fact}</p> : null}
                    </div>
                    <div className="tile-spec">
                        <p className="tile-stack">{project.stack}</p>
                        <p className="tile-when">{project.when}</p>
                    </div>
                </div>
            </div>
            <div className="tile-main">
                <ShowcaseImage
                    className="tile-shot"
                    shots={project.shots}
                    sizes={variant === "wide" && !toy ? SIZES.plain : SIZES[variant]}
                    priority={priority}
                />
                {live ? (
                    <LazyMini
                        className="tile-window"
                        toy={live.toy}
                        label={live.label}
                        minHeight={live.minHeight}
                        caption={live.caption}
                    />
                ) : null}
                {toy ? (
                    <LazyMini
                        className="tile-toy"
                        toy={toy.toy}
                        label={toy.label}
                        minHeight={toy.minHeight}
                        caption={toy.caption}
                    />
                ) : null}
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
    return (
        <article
            className="tile tile--nakup"
            id={project.id}
            aria-labelledby={`name-${project.id}`}
            style={hued(project)}
        >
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
                            sizes="(min-width: 1840px) 360px, (min-width: 900px) 300px, 240px"
                        />
                    </li>
                ))}
            </ol>
            <p className="tile-detail">{project.detail}</p>
            {toy ? (
                <LazyMini
                    className="tile-toy"
                    toy={toy.toy}
                    label={toy.label}
                    minHeight={toy.minHeight}
                    caption={toy.caption}
                />
            ) : null}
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

/** the smaller things, then the archive folded away under them */
function Rooms({ rooms, archive }: { rooms: ShelfItem[]; archive: ShelfItem[] }) {
    return (
        <section className="tile tile--list" aria-labelledby="smaller-label">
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
        case "rooms":
            return (
                <div className="board-row">
                    <Rooms rooms={row.rooms} archive={row.archive} />
                </div>
            );
    }
}

function Shelf({ shelf, first }: { shelf: ShelfData; first: boolean }) {
    const rows = shelfRows(shelf.id);
    if (!rows.length) return null;
    return (
        <section className="shelf" id={shelf.id} aria-labelledby={`${shelf.id}-label`}>
            <header className="shelf-head">
                <h2 className="board-label" id={`${shelf.id}-label`}>
                    <span>{shelf.label}</span>
                    <span className="board-count">{shelf.count}</span>
                </h2>
                <p className="shelf-lede">
                    <Marked line={shelf.lede} />
                </p>
                <p className="shelf-sub">{shelf.sub}</p>
            </header>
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
            return row.project.id;
        case "halves":
            return row.projects.map((p) => p.id).join("+");
        case "rooms":
            return "rooms";
    }
}

/** the board: the shelves of hairline columns under the sky, each laid out from the list */
export function Board() {
    return (
        <div className="board" id="things-i-made">
            {SHELVES.map((shelf, index) => (
                <Shelf key={shelf.id} shelf={shelf} first={index === 0} />
            ))}
        </div>
    );
}

/** every project on the board in page order, with how a visitor can reach it, for the masthead; the folded archive stays out */
export const BOARD_INDEX: Array<{ id: string; name: string; reach: Reach }> = SHELVES.flatMap((shelf) =>
    shelfRows(shelf.id).flatMap((row): Array<{ id: string; name: string; reach: Reach }> => {
        switch (row.kind) {
            case "tile":
            case "phones":
                return [row.project];
            case "halves":
                return row.projects;
            case "rooms":
                return row.rooms;
        }
    }),
).map(({ id, name, reach }) => ({ id, name, reach }));
