import { useEffect, useRef, useState } from "react";
import { StringEdge } from "../strings/string-edge";
import { BUZZ_QUESTIONS } from "./questions";
import "./buzz-phone.css";

/** an answer is held this long before the agent hears it, so undo is real. the same six as the real thing */
const HELD = 6;
/** how long the quiet lasts before the next question, in ms */
const QUIET = 5200;

type Screen =
    /** nothing is open. `said` is what the last agent answered back, if one has */
    | { kind: "calm"; said?: { from: string; text: string } }
    | { kind: "ask"; at: number; chosen?: number }
    /** answered, and still the visitor's to take back */
    | { kind: "held"; at: number; chosen: number; left: number };

/**
 * a working buzz with made-up questions. it asks when somebody is looking, one
 * question at a time; an answer waits six seconds, and undo brings the question back.
 * in between it says that nothing needs me, which is most of the time
 */
export function BuzzPhone() {
    const root = useRef<HTMLDivElement>(null);
    const [screen, setScreen] = useState<Screen>({ kind: "calm" });
    const [seen, setSeen] = useState(false);
    const [pluck, setPluck] = useState(0);
    const next = useRef(0);

    useEffect(() => {
        const node = root.current;
        if (!node || typeof IntersectionObserver === "undefined") return;
        const io = new IntersectionObserver(([entry]) => setSeen(entry.isIntersecting), { threshold: 0.45 });
        io.observe(node);
        return () => io.disconnect();
    }, []);

    // one timer at a time, and only while the phone is on screen
    useEffect(() => {
        if (!seen) return;
        if (screen.kind === "ask" && screen.chosen === undefined) return;
        const wait = screen.kind === "calm" ? (screen.said ? QUIET : 1600) : screen.kind === "ask" ? 380 : 1000;
        const id = window.setTimeout(() => {
            if (screen.kind === "calm") {
                setScreen({ kind: "ask", at: next.current % BUZZ_QUESTIONS.length });
                next.current += 1;
                setPluck((n) => n + 1);
            } else if (screen.kind === "ask" && screen.chosen !== undefined) {
                setScreen({ kind: "held", at: screen.at, chosen: screen.chosen, left: HELD });
            } else if (screen.kind === "held") {
                if (screen.left > 1) setScreen({ ...screen, left: screen.left - 1 });
                else {
                    const { from, said } = BUZZ_QUESTIONS[screen.at];
                    setScreen({ kind: "calm", said: { from, text: said[screen.chosen] } });
                }
            }
        }, wait);
        return () => window.clearTimeout(id);
    }, [screen, seen]);

    const asked = screen.kind === "ask" ? BUZZ_QUESTIONS[screen.at] : null;
    return (
        <div className="bz" ref={root} data-mode={asked ? "ask" : "calm"}>
            <div className="bz-stage" aria-live="polite">
                {asked && screen.kind === "ask" ? (
                    <div className="bz-scene" key={`ask-${screen.at}`}>
                        <p className="bz-from">{asked.from}</p>
                        <div className="bz-words">
                            <h4>{asked.ask}</h4>
                            <p>{asked.why}</p>
                        </div>
                        <div className="bz-acts" data-pair={asked.answers.every((a) => a.length < 9) && asked.answers.length === 2}>
                            {asked.answers.map((label, i) => (
                                <button
                                    type="button"
                                    key={label}
                                    data-chosen={screen.chosen === i || undefined}
                                    aria-disabled={screen.chosen !== undefined}
                                    onClick={() => screen.chosen === undefined && setScreen({ ...screen, chosen: i })}
                                >
                                    {label}
                                </button>
                            ))}
                        </div>
                    </div>
                ) : (
                    <div className="bz-scene" key="calm">
                        <div className="bz-words">
                            <h4>nothing needs mike.</h4>
                            {screen.kind === "calm" && screen.said ? (
                                <p key={screen.said.text}>
                                    <b>{screen.said.from}</b> {screen.said.text}
                                </p>
                            ) : (
                                <p>you're off the hook too.</p>
                            )}
                        </div>
                    </div>
                )}
            </div>
            <div className="bz-below strung">
                <StringEdge pluck={pluck} />
                <h4>running</h4>
                <ul className="bz-runs">
                    {[1, 2, 3].map((k) => {
                        const run = BUZZ_QUESTIONS[(next.current + k) % BUZZ_QUESTIONS.length];
                        return <li key={run.from}>{run.from}</li>;
                    })}
                </ul>
                <p className="bz-meter">
                    <span>this session</span> <span>62% left</span>
                    <i style={{ ["--left" as string]: 0.62 }} />
                </p>
                <p className="bz-meter">
                    <span>this week</span> <span>88% left</span>
                    <i style={{ ["--left" as string]: 0.88 }} />
                </p>
            </div>
            {screen.kind === "held" ? (
                <p className="bz-toast">
                    <span>
                        “{BUZZ_QUESTIONS[screen.at].answers[screen.chosen]}” goes out in {screen.left}
                    </span>
                    <button type="button" onClick={() => setScreen({ kind: "ask", at: screen.at })}>
                        undo
                    </button>
                </p>
            ) : null}
        </div>
    );
}
