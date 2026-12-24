import { useEffect, useRef, useState } from "react";
import type { KeyboardEvent, PointerEvent } from "react";
import { flight, grains, sessions } from "./tally-grains";
import "./tally-mini.css";

const meter = "59% of my five-hour limit used by 11:30";
const split = sessions.map(({ name, share }) => `${name} ${share}%`).join(", ");

export default function TallyMini() {
    const [sorted, setSorted] = useState(false);
    const [pull, setPull] = useState(0);
    const track = useRef<HTMLDivElement>(null);
    const drag = useRef<{ id: number; x: number; y: number; start: number; span: number } | null>(null);
    const frame = useRef(0);
    const target = useRef(0);

    useEffect(() => {
        if (typeof IntersectionObserver === "undefined") return () => cancelAnimationFrame(frame.current);
        const observer = new IntersectionObserver(([entry]) => {
            if (!entry.isIntersecting) {
                cancelAnimationFrame(frame.current);
                drag.current = null;
                setPull(target.current);
            }
        });
        observer.observe(track.current!);
        return () => {
            observer.disconnect();
            cancelAnimationFrame(frame.current);
        };
    }, []);

    const settle = (open: boolean) => {
        cancelAnimationFrame(frame.current);
        drag.current = null;
        setSorted(open);
        const end = Number(open);
        target.current = end;
        if (window.matchMedia("(prefers-reduced-motion: reduce)").matches || end === pull) {
            setPull(end);
            return;
        }
        const start = performance.now();
        const tick = (now: number) => {
            const t = Math.min(1, Math.max(0, now - start) / (180 + Math.abs(end - pull) * 450));
            const ease = 1 - (1 - t) ** 2 * Math.cos(t * 2.05);
            setPull(pull + (end - pull) * ease);
            if (t < 1) frame.current = requestAnimationFrame(tick);
        };
        frame.current = requestAnimationFrame(tick);
    };

    const down = (e: PointerEvent<HTMLDivElement>) => {
        if (e.button !== 0 || !e.isPrimary) return;
        cancelAnimationFrame(frame.current);
        e.currentTarget.setPointerCapture(e.pointerId);
        const grip = e.currentTarget.querySelector(".tally-grip")!;
        drag.current = {
            id: e.pointerId,
            x: e.clientX,
            y: e.clientY,
            start: pull,
            span: e.currentTarget.clientWidth - grip.clientWidth,
        };
    };
    const move = (e: PointerEvent<HTMLDivElement>) => {
        const d = drag.current;
        if (d?.id !== e.pointerId) return;
        const u = Math.max(0, Math.min(1, d.start + (e.clientX - d.x) / d.span));
        setPull(window.matchMedia("(prefers-reduced-motion: reduce)").matches ? Math.round(u) : u);
    };
    const release = (e: PointerEvent<HTMLDivElement>) => {
        const d = drag.current;
        if (d?.id !== e.pointerId) return;
        const dx = e.clientX - d.x;
        if (Math.abs(e.clientY - d.y) > Math.max(8, Math.abs(dx))) settle(sorted);
        else settle(Math.abs(dx) < 5 ? !sorted : dx > 0);
    };
    const key = (e: KeyboardEvent<HTMLDivElement>) => {
        if (["ArrowRight", "ArrowUp", "End"].includes(e.key)) settle(true);
        else if (["ArrowLeft", "ArrowDown", "Home", "Escape"].includes(e.key)) settle(false);
        else if (e.key === "Enter" || e.key === " ") settle(!sorted);
        else return;
        e.preventDefault();
    };

    const before = Math.max(0, 1 - pull * 4);
    const after = Math.max(0, 1 - (1 - pull) * 4);
    const paths = sessions.map(() => "");
    for (const grain of grains) {
        const { x, y, ink } = flight(grain, pull);
        paths[ink] += `M${(x - 6.5).toFixed(1)} ${(y - 6.5).toFixed(1)}h13v13h-13Z`;
    }

    return (
        <div className="tally-mini">
            <div className="tally-stage" aria-hidden="true">
                <svg viewBox="0 0 400 164">
                    {paths.map((d, i) => <path key={i} d={d} />)}
                </svg>
                <div className="tally-answer">
                    <span style={{ opacity: before }}>of my five-hour limit gone by 11:30</span>
                    <div className="tally-split" style={{ opacity: after }}>
                        {sessions.map(({ name, share }) => (
                            <span key={name}><b>{share}%</b>{name}</span>
                        ))}
                    </div>
                </div>
            </div>
            <div
                ref={track}
                className="tally-track"
                role="slider"
                tabIndex={0}
                aria-label="split usage by session"
                aria-valuemin={0}
                aria-valuemax={1}
                aria-valuenow={Number(sorted)}
                aria-valuetext={sorted ? split : meter}
                onPointerDown={down}
                onPointerMove={move}
                onPointerUp={release}
                onLostPointerCapture={(e) => { if (drag.current?.id === e.pointerId) settle(sorted); }}
                onKeyDown={key}
                onClick={(e) => { if (!e.detail) settle(!sorted); }}
            >
                <span aria-hidden="true" style={{ opacity: before }}>who ate it?</span>
                <span aria-hidden="true" style={{ opacity: after }}>half on the cart.</span>
                <div className="tally-run" style={{ transform: `translateX(${pull * 100}%)` }}>
                    <div className="tally-grip">
                        <svg viewBox="0 0 32 32" aria-hidden="true" style={{ transform: `rotate(${pull * 180}deg)` }}>
                            <path d="M3 16h25m-11-11 11 11-11 11" fill="none" stroke="currentColor" strokeWidth="3.5" />
                        </svg>
                    </div>
                </div>
            </div>
            <span className="visually-hidden" aria-live="polite">{sorted ? split : meter}</span>
        </div>
    );
}
