import { useCallback, useEffect, useRef, useState } from "react";
import type { ComponentType, CSSProperties, PointerEvent as ReactPointerEvent } from "react";
import { reducedMotion } from "../../lib/arrival";
import { projectById, PROJECTS } from "../../lib/showcase";
import { Dateline, GroundSwitcher } from "../page-bar";
import { A, E, F1, F2, I, K, M, S, Stop, T, U } from "./glyphs";
import type { GlyphProps } from "./glyphs";
import "./letters.css";

type Letter = {
    char: string;
    /** the project it is, an id in showcase.ts and a fragment on this page */
    id: string;
    glyph: ComponentType<GlyphProps>;
    /** its drawing's width on the lines every letter shares; the height is always 300 */
    width: number;
    /** how long it plays, in ms: the longest animation letters.css gives it */
    plays: number;
};

/** the headline, two words on two lines. buzz is the full stop, and it is a button */
export const WORDS: ReadonlyArray<ReadonlyArray<Letter>> = [
    [
        { char: "i", id: "barkestra", glyph: I, width: 90, plays: 1500 },
        { char: "m", id: "canisee", glyph: M, width: 314, plays: 2400 },
        { char: "a", id: "font-tinder", glyph: A, width: 212, plays: 620 },
        { char: "k", id: "posable", glyph: K, width: 206, plays: 1700 },
        { char: "e", id: "good-cookie", glyph: E, width: 226, plays: 2200 },
    ],
    [
        { char: "s", id: "messscribe", glyph: S, width: 224, plays: 1700 },
        { char: "t", id: "tapeline", glyph: T, width: 196, plays: 1500 },
        { char: "u", id: "powder-lab", glyph: U, width: 216, plays: 2500 },
        { char: "f", id: "breakbeat", glyph: F1, width: 180, plays: 1700 },
        { char: "f", id: "tally", glyph: F2, width: 176, plays: 2600 },
        { char: ".", id: "buzz", glyph: Stop, width: 92, plays: 900 },
    ],
];

const LETTERS = WORDS.flat();
const STOP = LETTERS.length - 1;
/** the order they take turns in when nobody is poking them: never two neighbours in a row */
const TURNS = [0, 6, 3, 9, 4, 7, 10, 2, 5, 1, 8];
const REST = 1500;

/** every project with a block of its own, for "pick one for me" */
const BLOCKS = PROJECTS.filter((p) => p.shown && p.place && !["room", "archive"].includes(p.place.size)).map((p) => p.id);

function goTo(id: string) {
    const node = document.getElementById(id);
    if (!node) return;
    node.scrollIntoView({ behavior: reducedMotion() ? "auto" : "smooth" });
    // a keyboard carries on from where the page went
    if (!node.hasAttribute("tabindex")) node.setAttribute("tabindex", "-1");
    node.focus({ preventScroll: true });
    history.replaceState(history.state, "", `#${id}`);
}

/**
 * buzz's question, over the whole first screen. the colour floods out of the full stop,
 * and the three answers each do what they say
 */
function Ask({ from, onClose, onGo }: { from: { x: number; y: number } | null; onClose: () => void; onGo: (id: string) => void }) {
    const heading = useRef<HTMLHeadingElement>(null);
    useEffect(() => {
        if (from) heading.current?.focus({ preventScroll: true });
        const onKey = (event: KeyboardEvent) => {
            if (event.key === "Escape") onClose();
        };
        window.addEventListener("keydown", onKey);
        return () => window.removeEventListener("keydown", onKey);
    }, [from, onClose]);
    return (
        <section
            className="ask"
            role="dialog"
            aria-labelledby="ask-question"
            data-flood={from ? "true" : undefined}
            style={from ? ({ "--x": `${from.x}px`, "--y": `${from.y}px` } as CSSProperties) : undefined}
        >
            <span className="ask-flood" aria-hidden="true" />
            <div className="ask-in">
                <button type="button" className="ask-close" onClick={onClose}>
                    back to the letters
                </button>
                <h2 id="ask-question" ref={heading} tabIndex={-1}>
                    what brings you here?
                </h2>
                <div className="ask-answers">
                    <a href="/hire">i'm hiring</a>
                    <button type="button" onClick={() => onGo("things-i-made")}>
                        show me what you make
                    </button>
                    <button type="button" onClick={() => onGo(BLOCKS[Math.floor(Math.random() * BLOCKS.length)])}>
                        pick one for me
                    </button>
                </div>
                <p className="ask-small">
                    this is <a href="#buzz">buzz</a>, the screen my agents use to ask me things.
                </p>
            </div>
        </section>
    );
}

/**
 * the first screen: the words "i make stuff." drawn with the stuff. each letter is a
 * project and a way down to it; it plays when it is pointed at, focused or tapped, and
 * the letters take turns while nobody does. the heading itself is plain text for
 * anyone who does not see the drawing
 */
export function LettersHero({ asking: startAsking = false }: { asking?: boolean }) {
    const root = useRef<HTMLElement>(null);
    const stop = useRef<HTMLButtonElement>(null);
    const [pokes, setPokes] = useState<number[]>(() => LETTERS.map(() => 0));
    const [playing, setPlaying] = useState<ReadonlySet<number>>(() => new Set());
    /** whose name is under the word; the last one that played */
    const [named, setNamed] = useState(0);
    const [asking, setAsking] = useState(startAsking);
    const [from, setFrom] = useState<{ x: number; y: number } | null>(null);
    const busy = useRef(new Set<number>());
    const held = useRef(false);
    const timers = useRef(new Set<number>());

    const play = useCallback((index: number) => {
        setNamed(index);
        if (busy.current.has(index) || reducedMotion()) return;
        busy.current.add(index);
        setPokes((all) => all.map((n, i) => (i === index ? n + 1 : n)));
        setPlaying(new Set(busy.current));
        const id = window.setTimeout(() => {
            timers.current.delete(id);
            busy.current.delete(index);
            setPlaying(new Set(busy.current));
        }, LETTERS[index].plays);
        timers.current.add(id);
    }, []);

    useEffect(() => {
        const mine = timers.current;
        return () => {
            for (const id of mine) window.clearTimeout(id);
        };
    }, []);

    // the letters take turns, one at a time, while the screen is in view and nobody is on them
    useEffect(() => {
        const node = root.current;
        if (!node || asking || reducedMotion() || typeof IntersectionObserver === "undefined") return;
        let seen = true;
        let turn = 0;
        let id = 0;
        const next = () => {
            const index = TURNS[turn % TURNS.length];
            let wait = 500;
            if (seen && !document.hidden && !held.current && !busy.current.size) {
                play(index);
                turn += 1;
                wait = LETTERS[index].plays + REST;
            }
            id = window.setTimeout(next, wait);
        };
        id = window.setTimeout(next, 900);
        const io = new IntersectionObserver(([entry]) => (seen = entry.isIntersecting), { threshold: 0.3 });
        io.observe(node);
        return () => {
            window.clearTimeout(id);
            io.disconnect();
        };
    }, [asking, play]);

    const open = () => {
        const frame = root.current?.getBoundingClientRect();
        const box = stop.current?.getBoundingClientRect();
        if (frame && box) setFrom({ x: box.left + box.width / 2 - frame.left, y: box.bottom - box.width / 2 - frame.top });
        setAsking(true);
    };
    const close = useCallback(() => {
        setAsking(false);
        window.setTimeout(() => stop.current?.focus({ preventScroll: true }), 0);
    }, []);

    const go = (id: string) => {
        setAsking(false);
        goTo(id);
    };

    const on = (index: number) => ({
        onPointerEnter: (event: ReactPointerEvent) => {
            if (event.pointerType === "touch") return;
            held.current = true;
            play(index);
        },
        onPointerLeave: () => {
            held.current = false;
        },
        onFocus: () => {
            held.current = true;
            play(index);
        },
        onBlur: () => {
            held.current = false;
        },
    });
    // a finger has no hover, so its first tap plays the letter and names it, and the next one goes
    const touched = useRef<number | null>(null);
    const tapped = useRef(false);

    const name = projectById(LETTERS[named].id);
    return (
        <header className="lh" id="top" ref={root} data-asking={asking || undefined}>
            <div className="lh-page" inert={asking}>
                <div className="lh-bar">
                    <Dateline />
                    <GroundSwitcher />
                </div>
                <h1 className="visually-hidden">i make stuff.</h1>
                <div className="lh-body">
                    <nav className="lh-word" aria-label="the headline, where every letter is a project">
                        {WORDS.map((word, w) => (
                            <div className="lh-line" key={w}>
                                {word.map((letter) => {
                                    const index = LETTERS.indexOf(letter);
                                    const { glyph: Glyph, id, char, width } = letter;
                                    const project = projectById(id);
                                    const common = {
                                        className: `lh-letter lh-${id}`,
                                        "data-play": playing.has(index) || undefined,
                                        style: { "--w": width } as CSSProperties,
                                        ...on(index),
                                    };
                                    if (index === STOP)
                                        return (
                                            <button
                                                type="button"
                                                key={index}
                                                ref={stop}
                                                aria-label="the full stop: buzz has a question for you"
                                                onClick={open}
                                                {...common}
                                            >
                                                <Glyph n={pokes[index]} />
                                            </button>
                                        );
                                    return (
                                        <a
                                            href={`#${id}`}
                                            key={index}
                                            aria-label={`${char}: ${project.name}, ${project.purpose}`}
                                            onPointerDown={(event) => {
                                                tapped.current = event.pointerType === "touch";
                                            }}
                                            onClick={(event) => {
                                                if (!tapped.current || touched.current === index) return;
                                                event.preventDefault();
                                                touched.current = index;
                                                play(index);
                                            }}
                                            {...common}
                                        >
                                            <Glyph n={pokes[index]} />
                                        </a>
                                    );
                                })}
                            </div>
                        ))}
                    </nav>
                    <div className="lh-side">
                        <p className="lh-name" aria-hidden="true">
                            <a href={`#${name.id}`} tabIndex={-1} key={name.id}>
                                <b>{name.name}</b>
                                <span>{name.purpose}</span>
                            </a>
                        </p>
                        <p className="lh-lede">
                            i'm mike, a full-stack product engineer in czechia. i make apps, small tools and the odd
                            singing dog, and i'd rather own the whole slice than half of it. give me enough time and
                            i'll make anything work. <em>except printers.</em>
                        </p>
                        <p className="lh-doors">
                            <a className="lh-cta" href="/hire">
                                hiring? the short version →
                            </a>
                            <a href="mailto:misa.psencik@gmail.com">say hi: misa.psencik@gmail.com</a>
                        </p>
                        <p className="lh-hint">
                            <span className="lh-hint-fine">
                                poke the letters. each one's a thing i made, right down to the full stop.
                            </span>
                            <span className="lh-hint-touch">tap the letters. they're my projects, full stop included.</span>
                        </p>
                    </div>
                </div>
            </div>
            {asking ? <Ask from={from} onClose={close} onGo={go} /> : null}
        </header>
    );
}
