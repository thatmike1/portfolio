import { useEffect, useState } from "react";
import { GROUNDS, applyGround, onGround, readGround } from "../lib/grounds";
import type { GroundId } from "../lib/grounds";
import "./page-bar.css";

/** today in prague, the way the top of a letter says it */
export function Dateline() {
    const [now, setNow] = useState<{ long: string; short: string } | null>(null);
    useEffect(() => {
        const read = () => {
            const d = new Date();
            const day = d
                .toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long", timeZone: "Europe/Prague" })
                    .toLowerCase()
                    .replace(",", "");
            const time = d.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", timeZone: "Europe/Prague" });
            setNow({ long: `${day} · ${time} in czechia`, short: `${time} in czechia` });
        };
        read();
        const id = window.setInterval(read, 30_000);
        return () => window.clearInterval(id);
    }, []);
    // a phone has room for the time and the switcher, not the whole date
    return (
        <p className="pb-dateline">
            {now ? (
                <>
                    <span className="pb-date-long">{now.long}</span>
                    <span className="pb-date-short">{now.short}</span>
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
        <div className="pb-grounds" role="group" aria-label="the ground of the page">
            <span className="pb-grounds-label" aria-hidden="true">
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
