import { useEffect, useRef, useState } from "react";
import { DEFAULT_GROUND, applyGround, groundChoices, onGround, readGround } from "../../lib/grounds";
import type { GroundId } from "../../lib/grounds";
import { LINES } from "../../lib/red-pen/lines";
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
            {groundChoices(ground ?? DEFAULT_GROUND).map((g) => (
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

/**
 * the first screen. everything a visitor needs is real text rendered here: the
 * headline, the lede, the doors. the act on top of it (scene.ts) starts after
 * hydration and owns the marked spots; this component never renders again, so
 * the two do not fight over the same nodes
 */
export function RedPen({ still }: { still?: boolean } = {}) {
    const root = useRef<HTMLElement>(null);
    useEffect(() => {
        if (!root.current) return;
        const el = root.current;
        if (still !== undefined) return startScene(el, LINES, still);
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
    }, [still]);
    return (
        <header className="rp" data-still={still || undefined} id="top" ref={root}>
            <div className="rp-bar">
                <Dateline />
                <GroundSwitcher />
            </div>

            <p className="rp-status" aria-hidden="true">
                <b data-rp="status-wait">0</b> waiting on mike <i /> <b data-rp="status-meter">100%</b> of the block left
            </p>

            <div className="rp-sheet">
                <div className="rp-slot rp-slot-a" data-rp="above" aria-hidden="true" />
                <h1 className="rp-headline" data-rp="headline" aria-label="i make stuff.">
                    <span data-low="i" data-up="I">
                        i
                    </span>{" "}
                    <span data-low="m" data-up="M">
                        m
                    </span>
                    ake{" "}
                    <span data-low="s" data-up="S">
                        s
                    </span>
                    tuff
                    <span className="rp-stop" data-rp="stop">
                        .
                    </span>
                </h1>
                <div className="rp-slot rp-slot-b" data-rp="under" aria-hidden="true" />
                <div className="rp-body">
                    <p className="rp-lede" data-rp="lede">
                        i'm mike, a <span data-rp="lede-start" aria-hidden="true" />
                        full-stack product engineer in czechia. react and typescript on top, node underneath
                        <span className="rp-comma" data-rp="comma">
                            ,
                        </span>
                        <span data-rp="lede-comma" aria-hidden="true" /> and i'd rather own the whole slice than half of
                        it. i do stuff, sometimes it works and sometimes it doesn't, but give me enough time and i'll
                        make it work. <em data-rp="probably">probably.</em>
                        <span data-rp="lede-end" aria-hidden="true" />
                    </p>
                    <SoraSpot />
                </div>
                <div className="rp-slot rp-slot-c" data-rp="below" aria-hidden="true" />
                <p className="rp-doors">
                    <a href="#things-i-made">walk the board ↓</a>
                    <a href="/hire">hiring? the short version →</a>
                    <a href="#say-hi">say hi ↓</a>
                </p>
                <p className="rp-hint">
                    <i aria-hidden="true" />
                    <span data-rp="hint">
                        the agents up here are scripted. the rulings are mine. you can take the pen: click any draft to
                        strike it, or answer for me.
                    </span>
                </p>
            </div>

            <aside className="rp-margin" aria-label="what the scripted agents are doing right now">
                <section className="rp-m">
                    <p className="rp-m-label">
                        <span>waiting on mike</span>
                        <i />
                        <b data-rp="wait-count">0</b>
                    </p>
                    <p className="rp-m-take" data-rp="wait-take">
                        nothing is waiting on me. rare.
                    </p>
                    {/* drafts strike on a click; this is the same pen for a keyboard, shown when it is reached */}
                    <button type="button" className="rp-strike" data-rp="strike">
                        strike the oldest draft
                    </button>
                    <div className="rp-questions" data-rp="questions" />
                    <p className="rp-m-foot">
                        that queue is what i built <a href="#beadside">beadside ↓</a> for
                    </p>
                </section>
                <section className="rp-m rp-m-ruled">
                    <p className="rp-m-label">
                        <span>ruled so far</span>
                        <i />
                        <b data-rp="ruled-count">0</b>
                    </p>
                    <ul className="rp-ruled" data-rp="ruled" tabIndex={-1}>
                        <li className="rp-ruled-empty">nothing yet. give them a second.</li>
                    </ul>
                </section>
                <section className="rp-m">
                    <p className="rp-m-label">
                        <span>the five-hour block</span>
                        <i />
                        <b data-rp="meter-num">100%</b>
                    </p>
                    <div className="rp-meter" aria-hidden="true">
                        <span data-rp="meter-fill" />
                    </div>
                    <p className="rp-m-take rp-m-take-small" data-rp="meter-take">
                        a full block. nobody has typed anything yet.
                    </p>
                    <p className="rp-m-foot">
                        that meter is <a href="#tally">tally ↓</a>, and the hopping between them is ctrl+tab in{" "}
                        <a href="#t3-code">my t3 code fork ↓</a>
                    </p>
                </section>
            </aside>

            <div className="rp-carets" data-rp="carets" aria-hidden="true" />
        </header>
    );
}
