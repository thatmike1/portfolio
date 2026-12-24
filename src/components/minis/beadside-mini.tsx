import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { reducedMotion } from "../../lib/arrival";
import { signs, slideNote } from "./beadside-note";
import type { Sign } from "./beadside-note";
import { useSlide } from "./use-slide";
import "./beadside-mini.css";

function Logo({ sign }: { sign: Sign }) {
    return (
        <svg viewBox="0 0 64 54" fill="currentColor" aria-hidden="true">
            {sign === "teapot" ? (
                <>
                    <path d="M17 17h27c10 7 11 22 0 31H19c-6-4-9-10-10-18L1 15h7l9 9zM17 14Q20 7 31 7t14 7z" />
                    <circle cx="31" cy="5" r="4" />
                    <path d="M46 24C65 6 66 40 47 39" stroke="currentColor" strokeWidth="5" fill="none" />
                </>
            ) : (
                <>
                    <path d="M6 20h40q0 17-11 22H17Q6 37 6 20M2 45h50l-5 5H7z" />
                    <path d="M44 24C62 18 61 36 42 36M22 15c5-6-6-7 0-13m10 13c5-6-6-7 0-13" fill="none" stroke="currentColor" strokeWidth="4" />
                </>
            )}
            <path d="M27 37q-8-1-8-9 8 0 8 9m2 0q0-12 11-12 0 11-11 12" fill="var(--bs-paper)" />
        </svg>
    );
}

function Agent({ next = false, awake }: { next?: boolean; awake: boolean }) {
    return (
        <div className="bs-agent" data-awake={awake}>
            <svg viewBox="0 0 96 78" aria-hidden="true" fill="currentColor">
                {next ? (
                    <>
                        <path d="M15 40 7 11m74 29 8-29" stroke="currentColor" strokeWidth="4" />
                        <circle cx="7" cy="10" r="6" /><circle cx="89" cy="10" r="6" />
                        <rect x="7" y="21" width="82" height="52" rx="26" />
                    </>
                ) : (
                    <>
                        <path d="M47 24V9" stroke="currentColor" strokeWidth="4" />
                        <circle cx="47" cy="8" r="7" />
                        <rect x="1" y="37" width="94" height="21" rx="5" />
                        <rect x="11" y="21" width="74" height="51" rx="12" />
                    </>
                )}
                <g stroke="var(--bg)" strokeLinecap="round" fill="none">
                    {awake ? (
                        <>
                            <path strokeWidth="8" d="M33 40v9m30-9v9" />
                            <path strokeWidth="3" d="M42 54q6 8 12 0" />
                        </>
                    ) : <path strokeWidth="4" d="M24 46q6 6 12 0m24 0q6 6 12 0" />}
                </g>
            </svg>
            {next ? "next agent" : "first agent"}
        </div>
    );
}

export default function BeadsideMini() {
    const [note, setNote] = useState<Sign | null>(null);
    const [read, setRead] = useState(false);
    const scene = useRef<HTMLDivElement>(null);
    const reset = useRef<HTMLButtonElement>(null);
    const first = useRef<HTMLButtonElement>(null);

    useEffect(() => {
        if (!note || read) return;
        const timer = window.setTimeout(() => setRead(true), 540);
        return () => window.clearTimeout(timer);
    }, [note, read]);

    useLayoutEffect(() => {
        if (scene.current?.contains(document.activeElement)) {
            (read ? reset : first).current?.focus({ preventScroll: true });
        }
    }, [read]);

    function send(sign: Sign) {
        if (note) return;
        setNote(sign);
        setRead(reducedMotion());
    }

    const slide = useSlide<Sign>((sign, dx) => {
        const node = scene.current!;
        node.dataset.drag = sign;
        node.style.setProperty("--pull", slideNote(dx, travel()).offset + "px");
    }, (sign, dx) => {
        delete scene.current!.dataset.drag;
        if (dx !== null && slideNote(dx, travel()).send) send(sign);
    });

    function travel() {
        const tag = first.current!;
        return tag.parentElement!.clientWidth - tag.offsetWidth;
    }

    return (
        <div className="bs-mini" ref={scene} data-read={read}>
            <div className="bs-scene">
                <div className="bs-speech" key={String(read)}>
                    {read ? "i read your note first." : "what goes on the tea shop sign?"}
                </div>
                <div className="bs-actors">
                    <Agent awake={!read} />
                    <span>{read ? "sign’s up." : note ? "note sent" : "slide a note →"}</span>
                    <Agent next awake={read} />
                </div>
                <div className="bs-tracks" aria-hidden={read}>
                    {signs.map((sign, i) => (
                        <div className="bs-track" key={sign}>
                            <button
                                type="button"
                                ref={i === 0 ? first : null}
                                data-sign={sign}
                                data-sent={note === sign}
                                aria-label={`send a note to the next agent: use the ${sign}`}
                                aria-disabled={!!note}
                                tabIndex={note ? -1 : 0}
                                {...(!note && slide(sign, () => send(sign)))}
                                onKeyDown={(e) => {
                                    if (e.key === "ArrowRight") send(sign);
                                }}
                            >
                                <Logo sign={sign} /> {sign}
                                <span aria-hidden="true">→</span>
                            </button>
                        </div>
                    ))}
                </div>
                <div className="bs-result" aria-hidden={!read}>
                    <div className="bs-shop">
                        <Logo sign={note ?? signs[0]} /> tea shop
                    </div>
                    <button type="button" ref={reset} tabIndex={read ? 0 : -1} onClick={() => {
                        setNote(null);
                        setRead(false);
                    }}>try again</button>
                </div>
            </div>
            <span className="visually-hidden" role="status">
                {note && (read ? `the next agent read your note first and put a ${note} on the tea shop sign.` : `note sent: use the ${note}.`)}
            </span>
        </div>
    );
}
