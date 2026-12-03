import { useEffect, useRef, useState } from "react";
import LOOP from "./beat-loop.json";
import { BeatController, observeVisible, stopWhenAway } from "./beat-controller";
import type { BeatState } from "./beat-controller";
import "./beat-window.css";

/**
 * the breakbeat loom's fast jungle as written, playable. the lanes are the loop's
 * own steps (scripts/render-beat.mjs writes them beside the audio, from the same
 * modules that render it), and while it plays a playhead crosses them in time with
 * the sound, read off the audio clock rather than counted by frames.
 *
 * the rules (beat-controller.ts holds and tests them): no sound before a press,
 * nothing fetched before a press, stop always visible while it plays and always at
 * once, and leaving the tab or scrolling it away stops it.
 */

type Voice = { source: AudioBufferSourceNode; gain: GainNode; startedAt: number };

const SECONDS = LOOP.seconds;
const STEPS = LOOP.steps;
const HALF = STEPS / 2;
/** the loop goes out at this level; the files are mastered around -20 lufs already */
const LEVEL = 0.9;

/** the format this browser plays: opus in ogg where it can, aac for safari */
function loopUrl(): string {
    const probe = document.createElement("audio");
    return probe.canPlayType('audio/ogg; codecs="opus"') ? "/audio/fast-jungle.ogg" : "/audio/fast-jungle.m4a";
}

const STATUS: Record<BeatState["kind"], string> = {
    idle: "silent until you press play.",
    loading: "fetching the loop, 24 kb…",
    playing: "playing on a loop until you stop it.",
    stopped: "stopped.",
    failed: "couldn't load the loop. press play to try again.",
};

const STOPPED: Record<string, string> = {
    press: "stopped.",
    hidden: "stopped when you left the tab.",
    offscreen: "stopped when it scrolled out of view.",
};

/** grain layout in svg units: a grain and its gap, with a bar line between the two bars */
const S = 6;
const G = 5;
const BAR_GAP = 6;
const gx = (step: number) => step * S + (step >= HALF ? BAR_GAP : 0);
const WIDTH = gx(STEPS - 1) + G;
const HEIGHT = LOOP.lanes.length * S - 1;

export default function BeatWindow() {
    const root = useRef<HTMLDivElement>(null);
    const head = useRef<HTMLSpanElement>(null);
    const ctxRef = useRef<AudioContext | null>(null);
    const [state, setState] = useState<BeatState>({ kind: "idle" });
    const beatRef = useRef<BeatController<AudioBuffer, Voice> | null>(null);

    if (beatRef.current === null) {
        beatRef.current = new BeatController<AudioBuffer, Voice>({
            load: async () => {
                const ctx = ctxRef.current;
                if (!ctx) throw new Error("no audio context");
                const res = await fetch(loopUrl());
                if (!res.ok) throw new Error(`loop ${res.status}`);
                return ctx.decodeAudioData(await res.arrayBuffer());
            },
            start: (buffer) => {
                const ctx = ctxRef.current;
                if (!ctx) throw new Error("no audio context");
                if (ctx.state === "suspended") void ctx.resume();
                const gain = ctx.createGain();
                gain.gain.value = LEVEL;
                gain.connect(ctx.destination);
                const source = ctx.createBufferSource();
                source.buffer = buffer;
                source.loop = true;
                // the encoders pad the end; loop on the loop's own length, not the file's
                source.loopStart = 0;
                source.loopEnd = Math.min(SECONDS, buffer.duration);
                source.connect(gain);
                const startedAt = ctx.currentTime + 0.02;
                source.start(startedAt);
                return { source, gain, startedAt };
            },
            halt: (voice) => {
                const ctx = ctxRef.current;
                const now = ctx?.currentTime ?? 0;
                // a 12ms fade so the cut does not click, then the source is gone
                try {
                    voice.gain.gain.cancelScheduledValues(now);
                    voice.gain.gain.setValueAtTime(voice.gain.gain.value, now);
                    voice.gain.gain.linearRampToValueAtTime(0, now + 0.012);
                    voice.source.stop(now + 0.015);
                } catch {
                    voice.source.disconnect();
                }
                voice.source.onended = () => {
                    voice.source.disconnect();
                    voice.gain.disconnect();
                };
            },
            onChange: setState,
        });
    }
    const beat = beatRef.current;

    // away is a stop: a hidden tab or the window scrolled off the screen
    useEffect(() => {
        const node = root.current;
        if (!node) return;
        const off = stopWhenAway(node, (reason) => beat.stop(reason), { doc: document, observe: observeVisible });
        return () => {
            off();
            beat.stop("offscreen");
            void ctxRef.current?.close();
            ctxRef.current = null;
        };
    }, [beat]);

    // the playhead, read off the audio clock while it plays; under reduced motion it
    // jumps from step to step instead of sliding
    useEffect(() => {
        const node = head.current;
        if (!node) return;
        if (state.kind !== "playing") {
            node.style.transform = "";
            return;
        }
        const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        let raf = 0;
        let lastStep = -1;
        const frame = () => {
            const ctx = ctxRef.current;
            const voice = beat.voice;
            if (ctx && voice) {
                const t = Math.max(0, ctx.currentTime - voice.startedAt) % SECONDS;
                const at = (t / SECONDS) * STEPS;
                const step = Math.floor(at);
                if (!reduced || step !== lastStep) {
                    lastStep = step;
                    const u = reduced ? step : at;
                    // the bar line sits between step 15 and 16, so the head jumps it
                    const x = (u * S + (u >= HALF ? BAR_GAP : 0)) / WIDTH;
                    node.style.transform = `translateX(${(x * 100).toFixed(3)}cqw)`;
                }
            }
            raf = requestAnimationFrame(frame);
        };
        raf = requestAnimationFrame(frame);
        return () => cancelAnimationFrame(raf);
    }, [state.kind, beat]);

    const press = () => {
        // the context is made and woken inside the press, which is what lets it sound
        if (!ctxRef.current) {
            const Ctx = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
            if (!Ctx) {
                setState({ kind: "failed" });
                return;
            }
            ctxRef.current = new Ctx();
        }
        if (ctxRef.current.state === "suspended") void ctxRef.current.resume();
        beat.toggle();
    };

    const sounding = state.kind === "playing" || state.kind === "loading";
    const status = state.kind === "stopped" ? STOPPED[state.reason] : STATUS[state.kind];

    return (
        <div className="beat-window" ref={root}>
            <div className="beat-head">
                <button
                    type="button"
                    className="beat-button"
                    data-sounding={sounding}
                    onClick={press}
                    aria-label={sounding ? "stop the beat" : "play the beat"}
                >
                    <span className={sounding ? "beat-icon beat-icon--stop" : "beat-icon beat-icon--play"} aria-hidden="true" />
                    <span>{sounding ? "stop" : "play"}</span>
                </button>
                <p className="beat-title">
                    <span className="beat-feel">{LOOP.feel}</span>
                    <span className="beat-meta">
                        {LOOP.bpm} bpm · two bars · {LOOP.seconds.toFixed(2)}s, looped
                    </span>
                </p>
            </div>

            <div className="beat-lanes">
                <div className="beat-names" aria-hidden="true">
                    {LOOP.lanes.map((lane) => (
                        <span key={lane.lane}>{lane.lane}</span>
                    ))}
                </div>
                <div className="beat-grid" style={{ ["--grain-w" as string]: `${(G / WIDTH) * 100}cqw` }}>
                    <span className="beat-playhead" ref={head} data-on={state.kind === "playing"} aria-hidden="true" />
                    <svg
                        viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
                        preserveAspectRatio="none"
                        style={{ aspectRatio: `${WIDTH} / ${HEIGHT}` }}
                        shapeRendering="crispEdges"
                        role="img"
                        aria-label={`the loop as written: ${LOOP.lanes.map((l) => `${l.lane} ${l.steps.filter(Boolean).length} hits`).join(", ")}`}
                    >
                        {LOOP.lanes.map((lane, row) =>
                            lane.steps.map((v, step) =>
                                v ? (
                                    <rect
                                        key={`${row}-${step}`}
                                        className={v >= 0.5 ? "beat-grain" : "beat-grain beat-grain--soft"}
                                        x={gx(step)}
                                        y={row * S}
                                        width={G}
                                        height={G}
                                    />
                                ) : (
                                    <rect key={`${row}-${step}`} className="beat-floor" x={gx(step) + 2} y={row * S + 2} width={1} height={1} />
                                ),
                            ),
                        )}
                    </svg>
                </div>
            </div>

            <p className="beat-status" aria-live="polite">
                {status}
            </p>
            <p className="beat-credit">
                rendered by the loom's own code. drums: avl drumkits' black pearl by glen macarthur,{" "}
                <a href="https://creativecommons.org/licenses/by-sa/3.0/">cc by-sa 3.0</a>.
            </p>
        </div>
    );
}
