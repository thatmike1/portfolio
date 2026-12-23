import { useEffect, useRef, useState } from "react";
import { LINES } from "../../lib/red-pen/lines";
import { Dateline, GroundSwitcher } from "../page-bar";
import { soraAge } from "../sky-report";
import { startScene } from "./scene";
import "./red-pen.css";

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
                        full-stack product engineer in czechia. i make apps, small tools and the odd singing dog
                        <span className="rp-comma" data-rp="comma">
                            ,
                        </span>
                        <span data-rp="lede-comma" aria-hidden="true" /> and i'd rather own the whole slice than half of
                        it. give me enough time and i'll make anything work. <em data-rp="closer">except printers.</em>
                        <span data-rp="lede-end" aria-hidden="true" />
                    </p>
                    <SoraSpot />
                </div>
                <div className="rp-slot rp-slot-c" data-rp="below" aria-hidden="true" />
                <p className="rp-doors">
                    <a className="rp-cta" href="/hire">
                        <span>hiring? the short version →</span>
                    </a>
                    <a href="mailto:misa.psencik@gmail.com">say hi: misa.psencik@gmail.com</a>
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
                        that queue is what i built <a href="/#beadside">beadside ↓</a> for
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
                        that meter is <a href="/#tally">tally ↓</a>, and the hopping between them is ctrl+tab in{" "}
                        <a href="/#t3-code">my t3 code fork ↓</a>
                    </p>
                </section>
            </aside>

            <div className="rp-carets" data-rp="carets" aria-hidden="true" />
        </header>
    );
}
