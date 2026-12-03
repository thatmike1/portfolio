import { useEffect, useMemo, useRef, useState } from "react";
import type { KeyboardEvent, PointerEvent } from "react";
import { FACTS, count, day } from "../../lib/facts";
import { checkDial } from "./relay";
import type { DialData } from "./relay";
import "./dial-window.css";

/**
 * a window into diskzokej's dial: the real dial's lanes and stations as it stands
 * right now, drawn small, with a needle you drag or arrow along. it reads the dial
 * through the portfolio's own relay (/api/dial; the radio itself cannot be framed
 * and sends no cors headers) and shows what the radio knows about the station under
 * the needle: what it is playing, how many are listening. it makes no sound: the
 * tile's own link is the way to listen. when the relay cannot answer, it draws the
 * lanes as the facts script last counted them and says the date.
 */

type Lane = { id: string; name: string; note: string; count: number };
type Station = {
    lane: number;
    name: string | null;
    source: string;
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
            stations.push({ lane: i, name: null, source: "", listeners: null, now: null, blurb: "" });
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
            stations.push({ lane: i, name: s.name, source: s.source, listeners: s.listeners, now: s.now, blurb: s.blurb });
        }
    });
    return { lanes, stations, live: true, readAt: data.readAt };
}

/** the gap between two lanes, in stations */
const GAP = 1.6;

const time = (iso: string) => {
    const d = new Date(iso);
    return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
};

export default function DialWindow() {
    const [view, setView] = useState<View>(fromFacts);
    const [tried, setTried] = useState(false);
    const [at, setAt] = useState(0);
    const scale = useRef<HTMLDivElement>(null);
    const dragging = useRef(false);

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
                    setAt(best);
                }
                setTried(true);
            })
            .catch(() => {
                if (!abort.signal.aborted) setTried(true);
            });
        return () => abort.abort();
    }, []);

    const { lanes, stations } = view;
    // each station's place along the scale, 0..1, with a gap between lanes
    const places = useMemo(() => {
        const span = stations.length + GAP * (lanes.length - 1);
        return stations.map((s, i) => (i + 0.5 + s.lane * GAP) / span);
    }, [lanes, stations]);
    const laneSpans = useMemo(
        () =>
            lanes.map((_, li) => {
                const own = places.filter((_, i) => stations[i].lane === li);
                const half = 0.5 / (stations.length + GAP * (lanes.length - 1));
                return { from: own[0] - half, to: own[own.length - 1] + half };
            }),
        [lanes, places, stations],
    );

    const here = stations[Math.min(at, stations.length - 1)];
    const lane = lanes[here.lane];
    const inLane = stations.slice(0, at + 1).filter((s) => s.lane === here.lane).length;

    const nearest = (clientX: number) => {
        const rect = scale.current?.getBoundingClientRect();
        if (!rect) return at;
        const u = (clientX - rect.left) / rect.width;
        let best = 0;
        for (let i = 1; i < places.length; i++) if (Math.abs(places[i] - u) < Math.abs(places[best] - u)) best = i;
        return best;
    };

    const onDown = (e: PointerEvent<HTMLDivElement>) => {
        dragging.current = true;
        e.currentTarget.setPointerCapture(e.pointerId);
        setAt(nearest(e.clientX));
    };
    const onMove = (e: PointerEvent<HTMLDivElement>) => {
        if (dragging.current) setAt(nearest(e.clientX));
    };
    const onUp = () => {
        dragging.current = false;
    };

    const onKey = (e: KeyboardEvent<HTMLDivElement>) => {
        const last = stations.length - 1;
        const laneStart = (li: number) => stations.findIndex((s) => s.lane === li);
        let next: number | null = null;
        if (e.key === "ArrowRight" || e.key === "ArrowUp") next = Math.min(last, at + 1);
        if (e.key === "ArrowLeft" || e.key === "ArrowDown") next = Math.max(0, at - 1);
        if (e.key === "PageUp") next = here.lane < lanes.length - 1 ? laneStart(here.lane + 1) : last;
        if (e.key === "PageDown") next = here.lane > 0 ? laneStart(here.lane - 1) : 0;
        if (e.key === "Home") next = 0;
        if (e.key === "End") next = last;
        if (next === null) return;
        e.preventDefault();
        setAt(next);
    };

    const valueText = here.name ? `${here.name}, ${lane.name}` : `${lane.name}, station ${inLane} of ${lane.count}`;

    return (
        <div className="dial-window">
            <div className="dial-readout" aria-live="polite">
                <p className="dial-lane">
                    <span className="dial-lane-name">{lane.name}</span>
                    <span className="dial-lane-note">{lane.note}</span>
                </p>
                <p className="dial-station">{here.name ?? `station ${inLane} of ${lane.count}`}</p>
                <p className="dial-now">
                    {here.now ? (
                        <>
                            <span className="dial-label">on now</span> {here.now.artist}, “{here.now.title}”
                        </>
                    ) : here.blurb ? (
                        here.blurb.toLowerCase()
                    ) : view.live ? (
                        "the station isn't saying what it plays"
                    ) : (
                        "names and what's playing come with the live dial"
                    )}
                </p>
                <p className="dial-meta">
                    {here.listeners !== null ? `${count(here.listeners)} listening · ` : ""}
                    {here.source || (view.live ? "" : `${count(stations.length)} stations in ${lanes.length} lanes`)}
                </p>
            </div>

            <div
                className="dial-scale"
                ref={scale}
                role="slider"
                tabIndex={0}
                aria-label="the dial, quiet on the left to loud on the right"
                aria-valuemin={1}
                aria-valuemax={stations.length}
                aria-valuenow={at + 1}
                aria-valuetext={valueText}
                onPointerDown={onDown}
                onPointerMove={onMove}
                onPointerUp={onUp}
                onPointerCancel={onUp}
                onKeyDown={onKey}
            >
                <div className="dial-ticks" aria-hidden="true">
                    {stations.map((s, i) => (
                        <span
                            key={i}
                            className={`dial-tick${s.lane % 2 ? " is-alt" : ""}${s.lane === here.lane ? " is-lane" : ""}`}
                            style={{ left: `${(places[i] * 100).toFixed(3)}%` }}
                        />
                    ))}
                </div>
                <span
                    className="dial-needle"
                    aria-hidden="true"
                    style={{ transform: `translateX(${(places[at] * 100).toFixed(3)}cqw)` }}
                />
                <div className="dial-lanes" aria-hidden="true">
                    {lanes.map((l, li) => (
                        <span
                            key={l.id}
                            className={`dial-lane-mark${li === here.lane ? " is-on" : ""}`}
                            style={{
                                left: `${(laneSpans[li].from * 100).toFixed(3)}%`,
                                width: `${((laneSpans[li].to - laneSpans[li].from) * 100).toFixed(3)}%`,
                            }}
                        >
                            <span>{l.name}</span>
                        </span>
                    ))}
                </div>
            </div>

            <p className="dial-status">
                <span className="dial-dot" data-live={view.live} aria-hidden="true" />
                {view.live
                    ? `live from the dial, read at ${time(view.readAt)}. drag the needle or use the arrow keys; it makes no sound.`
                    : tried
                      ? `the live dial didn't answer, so these are the lanes as i counted them on ${day(FACTS.radio.readOn)}.`
                      : `the lanes as i counted them on ${day(FACTS.radio.readOn)}, while the live dial loads.`}
            </p>
        </div>
    );
}
