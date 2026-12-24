import { useEffect, useRef, useState } from "react";
import type { KeyboardEvent, PointerEvent } from "react";
import { FACTS, count, day } from "../../lib/facts";
import { checkDial } from "./relay";
import type { DialData } from "./relay";
import { signal, tune } from "./dial-signal";
import "./dial-window.css";

type Lane = { id: string; name: string; note: string; count: number };
type Station = {
    lane: number;
    name: string | null;
    listeners: number | null;
    now: { artist: string; title: string } | null;
    blurb: string;
};
type View = { lanes: Lane[]; stations: Station[]; live: false } | { lanes: Lane[]; stations: Station[]; live: true; readAt: string };

/** the dial as board-facts.json last counted it: lanes and how many stations, no names */
function fromFacts(): View {
    const lanes = FACTS.radio.lanes.map((l, i) => ({ id: String(i), name: l.lane, note: l.note, count: l.stations }));
    const stations: Station[] = [];
    lanes.forEach((lane, i) => {
        for (let k = 0; k < lane.count; k++)
            stations.push({ lane: i, name: null, listeners: null, now: null, blurb: "" });
    });
    return { lanes, stations, live: false };
}

function fromLive(data: DialData): View {
    const lanes = data.lanes.map((l) => ({ ...l, count: 0 }));
    const stations: Station[] = [];
    lanes.forEach((lane, i) => {
        for (const s of data.stations) {
            if (s.lane !== lane.id) continue;
            lane.count++;
            stations.push({ lane: i, name: s.name, listeners: s.listeners, now: s.now, blurb: s.blurb });
        }
    });
    return { lanes, stations, live: true, readAt: data.readAt };
}

const time = (iso: string) => {
    const d = new Date(iso);
    return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
};

export default function DialWindow() {
    const [view, setView] = useState<View>(fromFacts);
    const [at, setAt] = useState(0);
    const [position, setPosition] = useState(0);
    const [turning, setTurning] = useState(false);
    const drag = useRef<{ id: number; x: number; y: number; start: number; last: number; when: number; pace: number } | null>(null);
    const spinning = useRef(0);
    const touched = useRef(false);
    const dial = useRef<HTMLDivElement>(null);
    const trace = useRef<SVGPathElement>(null);

    useEffect(() => {
        const abort = new AbortController();
        fetch("/api/dial", { signal: abort.signal })
            .then((res) => (res.ok ? res.json() : null))
            .then((json) => {
                const live = checkDial(json);
                if (abort.signal.aborted) return;
                if (live) {
                    const next = fromLive(live);
                    setView(next);
                    // start where the most people are listening right now
                    let best = 0;
                    next.stations.forEach((s, i) => {
                        if ((s.listeners ?? -1) > (next.stations[best].listeners ?? -1)) best = i;
                    });
                    // a slow reply must not send a visitor back to the start
                    if (!touched.current) {
                        setAt(best);
                        setPosition(best);
                    } else {
                        const last = next.stations.length - 1;
                        setAt((n) => Math.min(n, last));
                        setPosition((n) => Math.min(n, last));
                    }
                }
            })
            .catch(() => {}); // keep the dated lanes if the relay is down
        return () => {
            abort.abort();
            cancelAnimationFrame(spinning.current);
        };
    }, []);

    const { lanes, stations } = view;
    const last = stations.length - 1;
    const index = Math.round(position);
    const here = stations[index];
    const lane = lanes[here.lane];
    const inLane = index - stations.findIndex((s) => s.lane === here.lane) + 1;
    const name = here.name ?? `station ${inLane} of ${lane.count}`;
    const now = here.now ? `${here.now.artist} · ${here.now.title}` : here.blurb;
    const { line, staticDots } = signal(lane.name, position, 0);
    const description = view.live ? now || "no track listed" : `${stations.length} stations in ${lanes.length} lanes`;

    useEffect(() => {
        if (turning || !touched.current || typeof IntersectionObserver === "undefined") return;
        if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
        const path = trace.current!;
        const start = performance.now();
        let frame: number;
        const tick = (time: number) => {
            const t = Math.min(1, Math.max(0, time - start) / 1100);
            const ring = 2.5 * Math.sin(t * 13) * (1 - t) ** 2;
            path.setAttribute("d", signal(lane.name, position, ring).line);
            if (t < 1) frame = requestAnimationFrame(tick);
        };
        const observer = new IntersectionObserver(([entry]) => {
            if (!entry.isIntersecting) {
                cancelAnimationFrame(frame);
                path.setAttribute("d", line);
            }
        });
        observer.observe(dial.current!);
        frame = requestAnimationFrame(tick);
        return () => {
            observer.disconnect();
            cancelAnimationFrame(frame);
        };
    }, [turning, lane.name, position, line]);

    const land = (n: number) => {
        touched.current = true;
        drag.current = null;
        const next = Math.min(last, Math.max(0, Math.round(n)));
        setAt(next);
        setPosition(next);
        setTurning(false);
    };

    /** let go while it's moving: the record has weight, so it runs on and slows down into a station */
    const spin = (from: number, pace: number) => {
        const to = Math.min(last, Math.max(0, Math.round(from + pace * 260)));
        if (Math.abs(to - from) < 0.6 || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return land(from);
        drag.current = null;
        const took = 420 + Math.min(16, Math.abs(to - from)) * 70;
        const began = performance.now();
        const tick = (now: number) => {
            const t = Math.min(1, Math.max(0, now - began) / took);
            if (t === 1) return land(to);
            setPosition(from + (to - from) * (1 - (1 - t) ** 3));
            spinning.current = requestAnimationFrame(tick);
        };
        spinning.current = requestAnimationFrame(tick);
    };

    const down = (e: PointerEvent<HTMLDivElement>) => {
        if (!e.isPrimary || e.button !== 0) return;
        touched.current = true;
        // a hand on a spinning record stops it where it is
        cancelAnimationFrame(spinning.current);
        drag.current = { id: e.pointerId, x: e.clientX, y: e.clientY, start: position, last: e.clientX, when: e.timeStamp, pace: 0 };
        e.currentTarget.setPointerCapture(e.pointerId);
        setTurning(true);
    };
    const move = (e: PointerEvent<HTMLDivElement>) => {
        const d = drag.current;
        if (d?.id !== e.pointerId) return;
        const next = tune(d.start, e.clientX - d.x, stations.length);
        // stations a millisecond, smoothed over the last few moves
        const passed = Math.max(1, e.timeStamp - d.when);
        d.pace = d.pace * 0.5 + ((e.clientX - d.last) / 10 / passed) * 0.5;
        d.last = e.clientX;
        d.when = e.timeStamp;
        setPosition(window.matchMedia("(prefers-reduced-motion: reduce)").matches ? Math.round(next) : next);
    };
    const release = (e: PointerEvent<HTMLDivElement>) => {
        const d = drag.current;
        if (d?.id !== e.pointerId) return;
        const dx = e.clientX - d.x;
        if (Math.abs(e.clientY - d.y) > Math.max(8, Math.abs(dx))) return land(at);
        const rect = e.currentTarget.getBoundingClientRect();
        const step = e.clientX < rect.left + rect.width / 2 ? -1 : 1;
        if (Math.abs(dx) < 5) return land(Math.round(d.start) + step);
        // held still before letting go, it stays put
        spin(tune(d.start, dx, stations.length), e.timeStamp - d.when > 80 ? 0 : d.pace);
    };
    const key = (e: KeyboardEvent<HTMLDivElement>) => {
        const start = (i: number) => stations.findIndex((s) => s.lane === i);
        cancelAnimationFrame(spinning.current);
        switch (e.key) {
            case "Home": land(0); break;
            case "End": land(last); break;
            case "PageUp": land(here.lane + 1 < lanes.length ? start(here.lane + 1) : last); break;
            case "PageDown": land(start(Math.max(0, here.lane - 1))); break;
            case "ArrowUp":
            case "ArrowRight": land(at + 1); break;
            case "ArrowDown":
            case "ArrowLeft": land(at - 1); break;
            case "Enter": land(at === last ? 0 : at + 1); break;
            default: return;
        }
        e.preventDefault();
    };

    return (
        <div className="dial-window">
            <div className="dial-readout" aria-hidden="true">
                <p className="dial-lane"><b>{lane.name}</b> · {lane.note}</p>
                <p className="dial-station" key={name}
                    style={{ fontSize: `clamp(1.3rem, ${Math.min(12, 164 / name.length)}cqi, 3.2rem)` }}>
                    {name}
                </p>
                <p className="dial-now">{description}</p>
            </div>
            <div
                ref={dial}
                className="dial-scale"
                role="slider"
                tabIndex={0}
                aria-label="tune the radio, quiet on the left to loud on the right"
                aria-valuemin={1}
                aria-valuemax={stations.length}
                aria-valuenow={index + 1}
                aria-valuetext={`${name}, ${lane.name}`}
                data-turning={turning}
                onPointerDown={down}
                onPointerMove={move}
                onPointerUp={release}
                onLostPointerCapture={(e) => { if (drag.current?.id === e.pointerId) land(at); }}
                onKeyDown={key}
            >
                <svg className="dial-signal" viewBox="0 0 640 160" preserveAspectRatio="none" aria-hidden="true">
                    <path ref={trace} d={line} fill="none" stroke="currentColor" strokeWidth="4" vectorEffect="non-scaling-stroke" />
                    <path d={staticDots} fill="currentColor" />
                </svg>
                <div className="dial-disc" aria-hidden="true">
                    <svg viewBox="0 0 200 200" style={{ transform: `rotate(${position * 22.5}deg)` }}>
                        <circle cx="100" cy="100" r="100" fill="var(--ink)" />
                        {[48, 52, 59, 62, 65, 72, 76, 80, 90, 94].map((r) => (
                            <circle key={r} cx="100" cy="100" r={r} fill="none" stroke="var(--bg)" opacity=".37" />
                        ))}
                        <circle cx="100" cy="100" r="42" fill="var(--bg)" />
                        <circle cx="100" cy="100" r="6" fill="var(--ink)" />
                        <circle cx="100" cy="29" r="14" fill="var(--bg)" />
                    </svg>
                    <svg className="dial-arrows" viewBox="0 0 200 200" fill="none" stroke="currentColor" strokeWidth="3.5">
                        <path d="M80 91l-9 9 9 9M120 91l9 9-9 9" />
                    </svg>
                </div>
            </div>
            <div className="dial-status">
                <span>{index + 1} / {stations.length}</span>
                {here.listeners !== null && <span>{count(here.listeners)} listening</span>}
                <span>{view.live ? `live at ${time(view.readAt)}` : `saved dial · ${day(FACTS.radio.readOn)}`}</span>
            </div>
            <span className="visually-hidden" aria-live="polite">
                {turning ? "" : `${name}, ${lane.name}, ${description}`}
            </span>
        </div>
    );
}
