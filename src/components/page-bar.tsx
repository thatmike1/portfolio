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
