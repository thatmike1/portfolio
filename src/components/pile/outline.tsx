import { useEffect, useRef, useState } from "react";
import type { CSSProperties } from "react";
import { SHELVES, shownOn } from "../../lib/showcase";
import { PenShape } from "../pen-shape";
import { runPen } from "./pen-driver";
import type { Pen } from "./pen-driver";
import "./outline.css";

type Stop = { id: string; name: string; tone: "light" | "dark"; shelf?: string; style?: CSSProperties };

/** everything the page stops at, down the page in order: the first screen, every project with a block of its own, the sign-off */
const STOPS: Stop[] = [
    { id: "top", name: "the top", tone: "light" },
    ...SHELVES.flatMap((shelf) =>
        shownOn(shelf.id)
            .filter((project) => project.field)
            .map((project, index) => ({
                id: project.id,
                name: project.name,
                tone: project.field?.tone ?? "light",
                // barkestra is a shelf and a project at once, and needs saying only once
                shelf: index === 0 && shelf.label !== project.name ? shelf.label : undefined,
                style: { "--tile-hue": project.hue, "--field": project.field?.colour, "--field-dark": project.field?.dark } as CSSProperties,
            })),
    ),
    { id: "say-hi", name: "say hi", tone: "dark" },
];

/**
 * the outline, and it costs the page no width. the pen lies at the edge of the screen,
 * level with what is being read. while the page moves a bead per project comes out along
 * the edge; dragged, the pen riffles through the pile; pressed, it opens the pile seen
 * from the side, a band per project in its own colour. the bands are real links, and
 * pen-driver.ts moves the pen
 */
export function Outline() {
    const root = useRef<HTMLElement>(null);
    const pen = useRef<Pen | null>(null);
    const [open, setOpen] = useState(false);

    useEffect(() => {
        if (!root.current) return;
        const el = root.current;
        const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
        const start = () => {
            pen.current?.stop();
            pen.current = runPen(el, motion.matches);
        };
        start();
        motion.addEventListener("change", start);
        return () => {
            motion.removeEventListener("change", start);
            pen.current?.stop();
            pen.current = null;
        };
    }, []);

    // open, it closes on escape or a press anywhere else
    useEffect(() => {
        if (!open) return;
        const el = root.current;
        pen.current?.open(true);
        const key = (event: KeyboardEvent) => {
            if (event.key !== "Escape") return;
            setOpen(false);
            el?.querySelector<HTMLElement>(".ol-handle")?.focus();
        };
        // the page behind it stays where it is until something is picked
        const hold = (event: Event) => {
            if (!(event.target as Element).closest?.(".ol-pile")) event.preventDefault();
        };
        window.addEventListener("keydown", key);
        window.addEventListener("touchmove", hold, { passive: false });
        window.addEventListener("wheel", hold, { passive: false });
        return () => {
            pen.current?.open(false);
            window.removeEventListener("keydown", key);
            window.removeEventListener("touchmove", hold);
            window.removeEventListener("wheel", hold);
        };
    }, [open]);

    return (
        <nav className="ol" ref={root} aria-label="everything on this page" data-open={open || undefined}>
            <div className="ol-beads" aria-hidden="true">
                {STOPS.map((stop) => (
                    <i key={stop.id} data-bead={stop.id} style={stop.style} />
                ))}
            </div>
            <div className="ol-strip" data-ol="strip" aria-hidden="true" />
            <p className="ol-flag" data-ol="flag" aria-hidden="true">
                <b />
            </p>
            <div className="ol-shade" aria-hidden="true" onClick={() => setOpen(false)} />
            <button
                type="button"
                className="ol-handle"
                data-ol="handle"
                aria-expanded={open}
                aria-controls="ol-pile"
                aria-label={open ? "close the outline" : "everything on this page"}
                onClick={() => setOpen(!open)}
            />
            <ol className="ol-pile" id="ol-pile" inert={!open}>
                {STOPS.map((stop, i) => (
                    <li key={stop.id} style={{ "--i": i } as CSSProperties}>
                        {stop.shelf ? <p className="ol-shelf">{stop.shelf}</p> : null}
                        <a href={`#${stop.id}`} data-stop={stop.id} data-tone={stop.tone} style={stop.style} onClick={() => setOpen(false)}>
                            {stop.name}
                        </a>
                    </li>
                ))}
            </ol>
            <span className="ol-pen" data-ol="pen" aria-hidden="true">
                <PenShape />
            </span>
        </nav>
    );
}
