import { useEffect, useState } from "react";
import { SCROLLINGS, applyScrolling, onScrolling, readScrolling } from "../../lib/scrolling";
import type { Scrolling } from "../../lib/scrolling";
import "./switch.css";

const SAYS: Record<Scrolling, string> = { margin: "the margin", sheets: "the sheets", plain: "plain" };

/**
 * the switch between the ways of scrolling that are on trial, for mike to compare them
 * on one page. it never shows on the live address, so merging it by accident shows nobody
 * a switch
 */
export function ScrollingSwitch() {
    const [scrolling, setScrolling] = useState<Scrolling | null>(null);
    useEffect(() => {
        if (window.location.hostname === "thatmike1.dev") return;
        setScrolling(readScrolling());
        return onScrolling(setScrolling);
    }, []);
    if (!scrolling) return null;
    return (
        <div className="sw" role="group" aria-label="how the page scrolls, for the preview only">
            <span className="sw-label">scrolling</span>
            {SCROLLINGS.map((s) => (
                <button key={s} type="button" aria-pressed={s === scrolling} onClick={() => applyScrolling(s)}>
                    {SAYS[s]}
                </button>
            ))}
        </div>
    );
}
