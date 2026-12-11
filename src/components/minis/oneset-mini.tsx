import { useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";
import "./oneset-mini.css";

/**
 * one action, written once, reached through four doors: the app's own page, an agent
 * over mcp, the cli the app serves, and a script with curl. every add runs the same
 * item.add, the list on the page grows, and the change stream says which door it came
 * through, the way oneset's stream does ({ action, door }). the cli is a thin file over
 * the http door, so it and curl both say "http". nothing leaves the browser: no server,
 * no agent; the calls and answers have the shape oneset's doors give them, each on one line
 */

type Who = "you" | "agent" | "cli" | "curl";
type Item = { id: number; name: string; who: Who };
type Door = Exclude<Who, "you">;

/** the wire name of the door each one comes in through, as the change event carries it */
const WIRE: Record<Who, "http" | "mcp"> = { you: "http", agent: "mcp", cli: "http", curl: "http" };

/** what each door adds next, in order; a door that runs out says so */
const NEXT: Record<Door, string[]> = {
    agent: ["lemons", "coffee beans", "honey"],
    cli: ["rice", "tomatoes", "onions"],
    curl: ["apples", "flour", "salt"],
};

/** the list as the page first draws it: one add through each door, the agent's last */
const SEED: Item[] = [
    { id: 1, name: "rye bread", who: "you" },
    { id: 2, name: "eggs", who: "cli" },
    { id: 3, name: "butter", who: "curl" },
    { id: 4, name: "oat milk", who: "agent" },
];

const ADDRESS = "localhost:3000";
const json = (value: unknown) => JSON.stringify(value);

/** one call through a door and its answer, the way that door gives it */
function Call({ door, item }: { door: Door; item: Item }) {
    const { id, name } = item;
    const result = { id, name, done: false };
    if (door === "agent") {
        return (
            <div className="os-call">
                <p className="os-say">add {name} to the list</p>
                <p>
                    <span className="os-dim">tool</span> item_add {json({ name })}
                </p>
                <p className="os-out">{json(result)}</p>
            </div>
        );
    }
    if (door === "cli") {
        return (
            <div className="os-call">
                <p>
                    <span className="os-dim">$</span> groceries item.add --name {name.includes(" ") ? `"${name}"` : name}
                </p>
                <p className="os-out">{json(result)}</p>
            </div>
        );
    }
    return (
        <div className="os-call">
            <p>
                <span className="os-dim">$</span> curl {ADDRESS}/api/actions/item.add{" "}
                <span className="os-keep">-d '{json({ name })}'</span>
            </p>
            <p className="os-out">{json({ result })}</p>
        </div>
    );
}

const DOORS: Array<{ door: Door; label: string; wire: string }> = [
    { door: "agent", label: "an agent", wire: "mcp · POST /mcp" },
    { door: "cli", label: "a terminal", wire: "cli · GET /cli/groceries.mjs" },
    { door: "curl", label: "a script", wire: "http · POST /api/actions/item.add" },
];

/** the newest entry of a scrolling log, brought into view inside it, never the page */
function toFoot(node: HTMLElement | null) {
    if (node) node.scrollTop = node.scrollHeight;
}

export default function OnesetMini() {
    // the one list every door writes to; each door's log and what it adds next are read off it
    const [items, setItems] = useState<Item[]>(SEED);
    const [draft, setDraft] = useState("");
    const root = useRef<HTMLDivElement>(null);

    const heard = items[items.length - 1];
    const through = (door: Door) => items.filter((item) => item.who === door);
    const nextFor = (door: Door) => NEXT[door][through(door).length - 1];

    // whatever just landed scrolls into view inside its own box
    useEffect(() => {
        root.current?.querySelectorAll<HTMLElement>(".os-list, .os-term").forEach(toFoot);
    }, [items]);

    // the one action: every door ends up here, and the stream tells the page which one.
    // it reads the list it is handed, not the last render's, so two quick presses add two
    // different things with two ids, the way a server would mint them
    const itemAdd = (who: Who, pick: (all: Item[]) => string | undefined) =>
        setItems((all) => {
            const name = pick(all);
            return name ? [...all, { id: all[all.length - 1].id + 1, name, who }] : all;
        });

    const knock = (door: Door) =>
        itemAdd(door, (all) => NEXT[door][all.filter((item) => item.who === door).length - 1]);

    const onSubmit = (event: FormEvent) => {
        event.preventDefault();
        const name = draft.trim().toLowerCase().slice(0, 32);
        if (!name) return;
        itemAdd("you", () => name);
        setDraft("");
    };

    const reset = () => {
        setItems(SEED);
        setDraft("");
    };

    const touched = items.length !== SEED.length;

    return (
        <div className="os-mini" ref={root}>
            <p className="os-def">
                <span className="os-dim">written once:</span> defineAction({"{"} name: "item.add", input:{" "}
                z.object({"{"} name: z.string() {"}"}), run {"}"})
            </p>

            <section className="os-page" aria-label="the app's own page">
                <p className="os-head">
                    <span>the page</span>
                    <span className="os-wire">/actions.js</span>
                </p>
                <div className="os-app">
                    <p className="os-app-name">groceries</p>
                    <form className="os-add" onSubmit={onSubmit}>
                        <input
                            value={draft}
                            onChange={(e) => setDraft(e.target.value)}
                            placeholder="add something"
                            aria-label="add something to the list"
                            maxLength={32}
                        />
                        <button type="submit" disabled={!draft.trim()}>
                            add
                        </button>
                    </form>
                    <ul className="os-list">
                        {items.map((item) => (
                            <li key={item.id} className={item.id > SEED.length ? "is-new" : undefined}>
                                <span>{item.name}</span>
                                <small className={`os-who os-who--${item.who}`}>{item.who}</small>
                            </li>
                        ))}
                    </ul>
                </div>
            </section>

            <section className="os-doors" aria-label="the same action through the other doors">
                {DOORS.map(({ door, label, wire }) => {
                    const name = nextFor(door);
                    return (
                        <div className="os-door" key={door} data-door={door}>
                            <p className="os-head">
                                <span>{label}</span>
                                <span className="os-wire">{wire}</span>
                            </p>
                            {/* every call made through this door; narrow layouts show the last one */}
                            <div className="os-term">
                                {through(door).map((item) => (
                                    <Call key={item.id} door={door} item={item} />
                                ))}
                            </div>
                            <button type="button" className="os-knock" onClick={() => knock(door)} disabled={!name}>
                                {name ? `add ${name}` : "nothing left to add"}
                            </button>
                        </div>
                    );
                })}
            </section>

            <div className="os-stream">
                <p className="os-head">
                    <span>the change stream</span>
                    <span className="os-wire">GET /api/actions/stream</span>
                </p>
                <p className="os-event" aria-live="polite" key={heard.id}>
                    <span className="os-dim">change</span> {json({ action: "item.add", door: WIRE[heard.who] })}
                    <span className="os-note">
                        {" "}
                        · {heard.name}, from {heard.who === "you" ? "you on the page" : DOORS.find((d) => d.door === heard.who)?.label}
                    </span>
                </p>
                {/* always in the row, so it showing up moves nothing; out of reach until there is something to undo */}
                <button
                    type="button"
                    className="os-reset"
                    onClick={reset}
                    data-on={touched}
                    tabIndex={touched ? 0 : -1}
                    aria-hidden={!touched}
                >
                    start over
                </button>
            </div>
        </div>
    );
}
