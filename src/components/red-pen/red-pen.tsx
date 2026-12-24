import { useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";
import { GROUNDS, applyGround, onGround, readGround } from "../../lib/grounds";
import type { GroundId } from "../../lib/grounds";
import { AGENTS, CALM, HANDOVER, LINES, MOODS, PEN } from "../../lib/red-pen/lines";
import type { Phrase } from "../../lib/red-pen/lines";
import { soraAge } from "../sky-report";
import { startScene } from "./scene";
import "./red-pen.css";

/** today in prague, the way the top of a letter says it */
function Dateline() {
    const [now, setNow] = useState<{ long: string; short: string } | null>(null);
    useEffect(() => {
        const read = () => {
            const d = new Date();
            const day = (length: "long" | "short") =>
                d
                    .toLocaleDateString("en-GB", { weekday: length, day: "numeric", month: length, timeZone: "Europe/Prague" })
                    .toLowerCase()
                    .replace(",", "");
            const time = d.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", timeZone: "Europe/Prague" });
            setNow({ long: `${day("long")} · ${time} in czechia`, short: `${day("short")} · ${time} in czechia` });
        };
        read();
        const id = window.setInterval(read, 30_000);
        return () => window.clearInterval(id);
    }, []);
    // a phone gets the short date: it is two lines in its column on every day of the
    // year, so the bar is the same height before and after the date arrives
    return (
        <p className="rp-dateline">
            {now ? (
                <>
                    <span className="rp-date-long">{now.long}</span>
                    <span className="rp-date-short">{now.short}</span>
                </>
            ) : (
                "in czechia"
            )}
        </p>
    );
}

/**
 * the ground switcher: what the page is written on. the pick is on the root
 * before first paint (the head script), so the pressed button is only known after
 * hydration; until then none is, and nothing on the page depends on it
 */
export function GroundSwitcher() {
    const [ground, setGround] = useState<GroundId | null>(null);
    useEffect(() => {
        setGround(readGround());
        return onGround(setGround);
    }, []);
    return (
        <div className="rp-grounds" role="group" aria-label="the ground of the page">
            <span className="rp-grounds-label" aria-hidden="true">
                ground
            </span>
            {GROUNDS.map((g) => (
                <button key={g.id} type="button" aria-pressed={ground === g.id} onClick={() => applyGround(g.id)}>
                    {g.label}
                </button>
            ))}
        </div>
    );
}

function SoraSpot() {
    const [age, setAge] = useState<string | null>(null);
    useEffect(() => setAge(soraAge(new Date())), []);
    return (
        <div className="rp-sora" data-rp="sora">
            <img src="/sora/sora.webp" width={128} height={128} alt="sora, a curly black and white havanese" />
            <p>
                <b>sora</b>
                <span>{age ? `my dog, ${age} old` : "my dog"}</span>
            </p>
        </div>
    );
}

/** a phrase of my own that an agent can write at and a visitor can try to cross out */
function Mine({ at, children }: { at: Phrase; children?: ReactNode }) {
    return <span data-at={at}>{children ?? at}</span>;
}

/** a capital the "caps" act can put up and my pen can bring back down */
function Cap({ low }: { low: string }) {
    return (
        <span data-low={low} data-up={low.toUpperCase()}>
            {low}
        </span>
    );
}

/** the pen itself, one drawing for mine and for the button that hands it over */
function PenShape() {
    return (
        <svg className="rp-pen-shape" viewBox="0 0 44 44" aria-hidden="true">
            <path className="rp-pen-body" d="M3 41 8.4 26.6 29.8 5.2a5 5 0 0 1 7.1 0l1.9 1.9a5 5 0 0 1 0 7.1L17.4 35.6z" />
            <path className="rp-pen-tip" d="M3 41 8.4 26.6l9 9z" />
        </svg>
    );
}

/**
 * the first screen. everything a visitor needs is real text rendered here: the
 * headline, the lede, the doors. the act on top of it (scene.ts) starts after
 * hydration and owns the marked spots; this component never renders again, so
 * the two do not fight over the same nodes
 */
export function RedPen() {
    const root = useRef<HTMLElement>(null);
    useEffect(() => {
        if (!root.current) return;
        const el = root.current;
        const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
        let stop = startScene(el, LINES, motion.matches);
        // the setting can change while the page is open: stop the scene, which puts the
        // screen back as it was rendered, and start the other kind
        const onChange = () => {
            stop();
            stop = startScene(el, LINES, motion.matches);
        };
        motion.addEventListener("change", onChange);
        return () => {
            motion.removeEventListener("change", onChange);
            stop();
        };
    }, []);
    return (
        <header className="rp" id="top" ref={root}>
            <div className="rp-sheet" data-rp="sheet">
                <div className="rp-bar">
                    <Dateline />
                    <GroundSwitcher />
                </div>

                {/* a phone's margin is under the sheet, so its first line stands up here too */}
                <a className="rp-status" href="#margin" data-rp="status" tabIndex={-1} aria-hidden="true">
                    <span data-rp="status-take">{CALM[0]}</span>
                </a>

                <div className="rp-words">
                    <div className="rp-room rp-room-above" data-rp="above" />
                    <h1 className="rp-headline" data-rp="headline" aria-label="i make stuff.">
                        <Cap low="i" />{" "}
                        <Mine at="make">
                            <Cap low="m" />
                            ake
                        </Mine>{" "}
                        <Mine at="stuff">
                            <Cap low="s" />
                            tuff
                        </Mine>
                        <span className="rp-stop" data-rp="stop">
                            .
                        </span>
                    </h1>
                    <div className="rp-room rp-room-under" data-rp="under" />
                    <div className="rp-body">
                        <p className="rp-lede" data-rp="lede">
                            <Mine at="i'm mike" />, a <Mine at="full-stack" /> <Mine at="product engineer" /> in{" "}
                            <Mine at="czechia" />. i make <Mine at="apps" />, <Mine at="small tools" /> and the odd{" "}
                            <Mine at="singing dog" />, and i'd rather own the <Mine at="whole slice" /> than half of it.
                            give me <Mine at="enough time" /> and i'll make <Mine at="anything work" />.{" "}
                            <em data-rp="closer">
                                <Mine at="except printers" />.
                            </em>
                        </p>
                        <SoraSpot />
                    </div>
                    <div className="rp-room rp-room-below" data-rp="below" />
                    <div className="rp-doors">
                        <a className="rp-cta" href="/hire">
                            <span>hiring? the short version →</span>
                        </a>
                        <a href="mailto:misa.psencik@gmail.com">say hi: misa.psencik@gmail.com</a>
                    </div>
                </div>

                <div className="rp-penbox">
                    <button type="button" className="rp-take" data-rp="take" aria-pressed="false">
                        <span>
                            <PenShape />
                            <b data-rp="take-label">{PEN.take}</b>
                        </span>
                    </button>
                    <button type="button" className="rp-strike" data-rp="strike">
                        cross something out
                    </button>
                    <p className="rp-hint" data-rp="hint">
                        the agents up here are scripted. the rulings are mine. draw through anything you like.
                    </p>
                </div>

                <div className="rp-marks" data-rp="marks" aria-hidden="true" />
            </div>

            <aside className="rp-margin" id="margin" aria-label="what the scripted agents need from mike">
                <div className="rp-calm" data-rp="calm">
                    <p className="rp-calm-take" data-rp="calm-take" tabIndex={-1}>
                        {CALM[0]}
                    </p>
                    <ul className="rp-agents" aria-hidden="true">
                        {AGENTS.map((agent) => (
                            <li key={agent.name} data-ink={agent.ink}>
                                <b>{agent.name}</b>
                                <span data-mood={agent.name}>{MOODS[agent.name].idle[0]}</span>
                            </li>
                        ))}
                    </ul>
                    <div className="rp-block">
                        <p className="rp-block-head">
                            <span>the five-hour block</span>
                            <b data-rp="meter-num">100%</b>
                        </p>
                        <div className="rp-meter" aria-hidden="true">
                            <span data-rp="meter-fill" />
                        </div>
                        <p data-rp="meter-take">a full block. nobody has typed anything yet.</p>
                    </div>
                    <p className="rp-tools">
                        i built <a href="#beadside">beadside ↓</a> for the questions, <a href="#tally">tally ↓</a> for the
                        meter, and hop between the agents in <a href="#t3-code">my t3 code fork ↓</a>
                    </p>
                </div>

                <section className="rp-ask" data-rp="ask" aria-label="an agent needs mike" hidden />

                <svg className="rp-string" data-rp="string" aria-hidden="true">
                    <path data-field="" />
                    <path data-sheet="" />
                    <path data-line="" />
                    <path data-grab="" />
                </svg>
            </aside>

            <a className="rp-handover" href="#barkestra-film">
                <span>{HANDOVER}</span>
                <svg viewBox="0 0 60 70" aria-hidden="true">
                    <path d="M20 5c21 9 27 30 13 55" />
                    <path d="M17 44c5 6 10 11 15 17 6-6 12-9 20-12" />
                </svg>
            </a>

            {/* the drafts are pictures of a mess; this is the readable record of them */}
            <div className="visually-hidden">
                <h2>ruled so far</h2>
                <ul data-rp="ruled">
                    <li>nothing yet.</li>
                </ul>
            </div>

            <div className="rp-carets" data-rp="carets" aria-hidden="true">
                <div className="rp-mike" data-rp="mike">
                    <PenShape />
                    <span className="rp-flag" data-rp="mike-flag">
                        mike
                    </span>
                </div>
            </div>
        </header>
    );
}
