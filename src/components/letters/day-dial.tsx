import { useState } from "react";
import type { ComponentType, CSSProperties } from "react";
import { Dateline, GroundSwitcher } from "../page-bar";
import { F1, F2, M, Stop } from "./glyphs";
import type { GlyphProps } from "./glyphs";
import "./letters.css";
import "./day-dial.css";

/** a printer, the one thing that never works */
function Printer() {
    return (
        <svg viewBox="0 0 300 300">
            <path d="M74 20h152v90H74z" fill="#fffaf0" />
            <path d="M20 104c0-12 8-20 20-20h220c12 0 20 8 20 20v110c0 12-8 20-20 20H40c-12 0-20-8-20-20z" fill="#4a4658" />
            <rect x="52" y="150" width="196" height="22" rx="11" fill="#1b1a3a" />
            <circle className="dial-error" cx="248" cy="116" r="10" fill="#ff5f52" />
            <g className="dial-paper">
                <path d="M76 160h148v96l-22 26-20-22-26 34-24-28-26 24-30-30z" fill="#fffaf0" />
                <path d="M96 188h84M96 210h56" stroke="#c9c2b4" strokeWidth="9" strokeLinecap="round" />
            </g>
        </svg>
    );
}

type Stopover = {
    time: string;
    thing: string;
    why: string;
    /** the project it is, and a way down to it */
    id?: string;
    glyph: ComponentType<GlyphProps>;
    width: number;
    play: string;
    colour: string;
    ink: string;
    lit: string;
};

/** every time on the dial is one a project really took; the dates are on their tiles */
export const STOPS: ReadonlyArray<Stopover> = [
    { time: "an evening", thing: "a doorbell for agents", why: "buzz rings only when one of them has a question for me.", id: "buzz", glyph: Stop, width: 92, play: "lh-buzz", colour: "#cdbfff", ink: "#251a4d", lit: "#fffaf0" },
    { time: "a day", thing: "a drum loom", why: "i can pull a breakbeat apart while it's still playing.", id: "breakbeat", glyph: F1, width: 180, play: "lh-breakbeat", colour: "#ffb629", ink: "#2a0d2e", lit: "#ffe9b8" },
    { time: "three weeks", thing: "a meter for my agents", why: "tally tells me which session ate my five-hour limit.", id: "tally", glyph: F2, width: 176, play: "lh-tally", colour: "#93e6c9", ink: "#0b3140", lit: "#e4fff5" },
    { time: "about sixteen weeks", thing: "a sky map with hills", why: "the moon can be up and still be behind a hill.", id: "canisee", glyph: M, width: 314, play: "lh-canisee", colour: "#b4e1ff", ink: "#0c1f7a", lit: "#fffaf0" },
    { time: "forever", thing: "a printer work", why: "never. i just wanted to see how far you'd turn the dial.", glyph: Printer, width: 300, play: "lh-printer", colour: "#d9d2c4", ink: "#2b2836", lit: "#fffaf0" },
];

/** an alternative first screen: drag the time, and the thing i'd make of it changes */
export function DayDial() {
    const [at, setAt] = useState(1);
    const stop = STOPS[at];
    const { glyph: Glyph } = stop;
    return (
        <header className="dial" id="top" style={{ "--dial": stop.colour, "--dial-ink": stop.ink, "--dial-lit": stop.lit } as CSSProperties}>
            <div className="lh-bar">
                <Dateline />
                <GroundSwitcher />
            </div>
            <div className="dial-body">
                <h1>
                    <span>give me</span>{" "}
                    <span>
                        <b key={stop.time}>{stop.time}</b>
                    </span>
                    {" "}
                    <br />
                    <span>and i'll make</span>{" "}
                    <br />
                    <span>
                        <b key={stop.thing}>{stop.thing}</b>.
                    </span>
                </h1>
                <div className={`dial-thing ${stop.play}`} data-play="true" key={at} style={{ "--w": stop.width } as CSSProperties} aria-hidden="true">
                    <Glyph n={1} />
                </div>
            </div>
            <div className="dial-foot">
                <p className="dial-why">
                    {stop.why} {stop.id ? <a href={`#${stop.id}`}>show me ↓</a> : null}
                </p>
                <div className="dial-track">
                    <span className="dial-ticks" aria-hidden="true" />
                    <input
                        type="range"
                        min={0}
                        max={STOPS.length - 1}
                        step={1}
                        value={at}
                        aria-label="how much time you give me"
                        aria-valuetext={`${stop.time}: ${stop.thing}`}
                        onChange={(event) => setAt(Number(event.target.value))}
                    />
                </div>
                <p className="dial-who">
                    i'm mike, a full-stack product engineer in czechia. <a href="/hire">hiring? the short version →</a>
                </p>
            </div>
        </header>
    );
}
