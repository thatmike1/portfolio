import { useEffect, useRef, useState } from "react";
import type { CSSProperties } from "react";
import { goTo } from "../../lib/go-to";
import { onScrolling, readScrolling } from "../../lib/scrolling";
import { SHELVES, shownOn } from "../../lib/showcase";
import { PenShape } from "../pen-shape";
import { runMargin } from "./margin-driver";
import "./margin.css";

/** every project with a block of its own, down the page in order, and whether it opens a shelf */
const STOPS = SHELVES.flatMap((shelf) =>
    shownOn(shelf.id)
        .filter((project) => project.field)
        .map((project, index) => ({
            id: project.id,
            name: project.name,
            first: index === 0,
            style: { "--tile-hue": project.hue, "--field": project.field?.colour, "--field-dark": project.field?.dark } as CSSProperties,
        })),
);

/**
 * the margin, all the way down: the red line of the first screen runs on beside the
 * board, with a knot on it for every project in the project's own colour. the pen rides
 * in it as the page goes past. pulled out, it is a list of everything on the page. the
 * list is real links after the board in reading order; the driver moves the pen
 */
export function Margin() {
    const root = useRef<HTMLElement>(null);
    const [on, setOn] = useState(false);
    const [open, setOpen] = useState(false);

    useEffect(() => {
        const read = () => setOn(readScrolling() === "margin");
        read();
        return onScrolling(read);
    }, []);

    useEffect(() => {
        if (!on || !root.current) return;
        const el = root.current;
        const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
        let stop = runMargin(el, motion.matches);
        const again = () => {
            stop();
            stop = runMargin(el, motion.matches);
        };
        motion.addEventListener("change", again);
        return () => {
            motion.removeEventListener("change", again);
            stop();
        };
    }, [on]);

    // pulled out, it goes back in on escape or a press anywhere else
    useEffect(() => {
        if (!open) return;
        const key = (event: KeyboardEvent) => {
            if (event.key !== "Escape") return;
            setOpen(false);
            root.current?.querySelector<HTMLElement>(".mg-pull")?.focus();
        };
        const down = (event: PointerEvent) => {
            if (!root.current?.contains(event.target as Node)) setOpen(false);
        };
        window.addEventListener("keydown", key);
        window.addEventListener("pointerdown", down);
        return () => {
            window.removeEventListener("keydown", key);
            window.removeEventListener("pointerdown", down);
        };
    }, [open]);

    return (
        <nav className="mg" ref={root} aria-label="everything on this page" data-open={open || undefined}>
            <div className="mg-in" data-mg="in">
                <svg className="mg-line" data-mg="line" aria-hidden="true" focusable="false">
                    <path className="mg-paper" />
                    <path className="mg-string" />
                </svg>
                <button
                    type="button"
                    className="mg-pull"
                    aria-expanded={open}
                    aria-controls="mg-list"
                    aria-label={open ? "close the list" : "everything on this page"}
                    onClick={() => setOpen(!open)}
                />
                <ol className="mg-list" id="mg-list">
                    {STOPS.map((stop) => (
                        <li key={stop.id} data-first={stop.first || undefined} style={stop.style}>
                            <a
                                href={`#${stop.id}`}
                                data-stop={stop.id}
                                onClick={(event) => {
                                    event.preventDefault();
                                    setOpen(false);
                                    goTo(stop.id);
                                }}
                            >
                                <span className="mg-knot" aria-hidden="true" />
                                <span className="mg-name">{stop.name}</span>
                            </a>
                        </li>
                    ))}
                </ol>
                <span className="mg-pen" data-mg="pen" aria-hidden="true">
                    <PenShape />
                </span>
            </div>
        </nav>
    );
}
