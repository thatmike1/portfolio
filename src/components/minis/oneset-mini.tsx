import { useEffect, useRef, useState } from "react";
import type { CSSProperties } from "react";
import { reducedMotion } from "../../lib/arrival";
import { addItem, aim, doors, nextItem, seed } from "./oneset-list";
import type { Door, Entry, Grocery } from "./oneset-list";
import { useSlide } from "./use-slide";
import "./oneset-mini.css";

function Food({ name }: { name: Grocery }) {
    return (
        <svg viewBox="0 0 80 80" aria-hidden="true" fill="var(--os-paper)" stroke="currentColor"
            strokeWidth="3" strokeLinejoin="round" strokeLinecap="round">
            {name === "oat milk" && (
                <g transform="rotate(-9 40 40)">
                    <path d="M25 5h31v8l9 13v47H15V26l10-13z" />
                    <path d="M15 26h31l10-13 9 13v47H46V26" fill="var(--bg)" />
                    <path d="M25 13h31M15 26h31M25 9h31" />
                    <path d="M27 64l9-29" />
                    <path d="M30 54q-10-2-8-12 9 4 8 12M31 58q3-10 10-10 0 9-10 10M33 44q-3-7 5-12 2 9-5 12" fill="currentColor" stroke="none" />
                    <path d="M52 62h7m-7 5h7" />
                </g>
            )}
            {name === "lemons" && (
                <>
                    <path d="M15 41Q5 16 24 11q12-4 22 12Q18 19 15 41Z" fill="currentColor" />
                    <path d="M13 51C9 32 29 17 51 24Q67 17 66 34C77 57 50 76 29 68Q11 75 13 51Z" fill="var(--amber)" />
                    <path d="M23 45q3-9 12-11m-12 19h.5" stroke="var(--os-paper)" />
                </>
            )}
            {name === "coffee" && (
                <g transform="rotate(8 40 40)">
                    <path d="M18 7h44v9l6 54H12l6-54zM18 16h44" />
                    <path d="M15 30h50l2 28H13z" fill="currentColor" />
                    <ellipse cx="40" cy="44" rx="8" ry="12" transform="rotate(38 40 44)" />
                    <path d="M47 34c-12 1-3 17-14 20" fill="none" />
                </g>
            )}
            {name === "pears" && (
                <>
                    <path d="M39 21Q34 10 43 4M42 17Q48 2 63 8 57 21 42 17" fill="currentColor" />
                    <path d="M40 20C22 20 30 33 17 45C0 77 76 86 65 49C61 37 53 38 53 30Q51 20 40 20Z" fill="var(--bg)" />
                    <path d="M25 49q-6 10 4 14" stroke="var(--os-paper)" />
                </>
            )}
        </svg>
    );
}

function DoorMark({ door }: { door: Door }) {
    return (
        <svg viewBox="0 0 36 32" aria-hidden="true" stroke="currentColor" strokeWidth="2.7" fill="none" strokeLinecap="round" strokeLinejoin="round">
            {door === "page" && <path d="M4 5h28v22H4zM4 12h28M9 8.5h.2M14 8.5h.2" />}
            {door === "chatgpt" && <path d="M12 24Q3 23 3 14Q3 4 17 4t15 10q0 10-12 10l-9 5zM11 14h.3m6.6 0h.3m6.6 0h.3" />}
            {door === "terminal" && <path d="m6 7 9 9-9 9m11 0h13" />}
            {door === "api" && <path d="M13 4c-9 0 0 12-9 12 9 0 0 12 9 12M23 4c9 0 0 12 9 12-9 0 0 12-9 12" />}
        </svg>
    );
}

export default function OnesetMini() {
    const rack = useRef<HTMLDivElement>(null);
    const [list, setList] = useState<Entry[]>(seed);
    const [target, setTarget] = useState(1.5);
    const [drag, setDrag] = useState<number | null>(null);
    const [fall, setFall] = useState<Door | null>(null);
    const { position, door } = aim(drag ?? target);
    const count = list[0].id;
    const total = seed.length + count;
    const grocery = nextItem(count);

    function drop(through: Door) {
        if (fall) return;
        setTarget(doors.indexOf(through) + 0.5);
        if (reducedMotion()) setList((items) => addItem(items, through));
        else setFall(through);
    }

    useEffect(() => {
        if (!fall) return;
        const timer = window.setTimeout(() => {
            setList((items) => addItem(items, fall));
            setFall(null);
        }, 490);
        return () => window.clearTimeout(timer);
    }, [fall]);

    function over(dx: number) {
        return aim(target + (dx / rack.current!.clientWidth) * doors.length);
    }

    const slide = useSlide((_: Door, dx) => setDrag(over(dx).position), (_, dx) => {
        setDrag(null);
        if (dx !== null) drop(over(dx).door);
    });

    return (
        <div className="os-mini">
            <div className="os-machine" ref={rack} data-drag={drag !== null} data-fall={!!fall} data-played={!!count}>
                {!count && <span className="os-hint" aria-hidden={!!fall || drag !== null || target !== 1.5}>slide to add</span>}
                <button
                    className="os-pick"
                    data-door={door}
                    type="button"
                    style={{ "--lane": position - 0.5 } as CSSProperties}
                    aria-disabled={!!fall}
                    aria-label={`add ${grocery} via ${door}. use left and right to pick a door.`}
                    {...(!fall && slide(door, () => drop(door)))}
                    onKeyDown={(e) => {
                        if (fall || drag !== null || !["ArrowLeft", "ArrowRight"].includes(e.key)) return;
                        e.preventDefault();
                        setTarget(aim(target + (e.key === "ArrowRight" ? 1 : -1)).position);
                    }}
                >
                    <span className="os-load" key={count}>
                        <Food name={grocery} />
                        {grocery}
                    </span>
                </button>
                <div className="os-doors">
                    {doors.map((name) => (
                        <button
                            key={name}
                            type="button"
                            className="os-door"
                            data-open={door === name}
                            aria-label={`add ${grocery} via ${name}`}
                            aria-disabled={!!fall}
                            onClick={() => drop(name)}
                        >
                            <span><DoorMark door={name} /></span>
                            {name}
                        </button>
                    ))}
                </div>
                <div className="os-paper">
                    <div className="os-title">shopping list <span>{total}</span></div>
                    <ol key={count}>
                        {list.map((item) => (
                            <li key={item.id}>
                                <Food name={item.name} />
                                {item.name}
                                <span>via {item.door}</span>
                            </li>
                        ))}
                    </ol>
                </div>
            </div>
            <span className="visually-hidden" role="status">
                {count > 0 && `${list[0].name} added via ${list[0].door}. ${total} on the list.`}
            </span>
        </div>
    );
}
