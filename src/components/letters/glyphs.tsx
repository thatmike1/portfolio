import { useEffect, useRef, useState } from "react";
import { reducedMotion } from "../../lib/arrival";
import { TUBE_H, TUBE_W, createTube } from "../../lib/sand-tube";
import { AS } from "./a-faces";

/*
 * the letters of the headline, each one a thing i made. every glyph sits on the same
 * lines: ascenders at 0, the x-height at 90, the baseline at 300, and what sticks out
 * (sora, a stretched tape) simply overflows. they are still pictures; `n` counts how
 * often a letter has been poked, and letters.css plays a letter while its link says so
 */
export type GlyphProps = { n: number };

/** i, barkestra: sora on a christmas present */
export function I() {
    return (
        <svg viewBox="0 0 90 300">
            <rect x="6" y="136" width="78" height="164" rx="8" fill="#e0342f" />
            <path d="M6 262h78v30a8 8 0 0 1-8 8H14a8 8 0 0 1-8-8z" fill="#c22521" />
            <rect x="34" y="136" width="22" height="164" fill="#ffc93c" />
            <g className="g-lid">
                <rect x="-2" y="110" width="94" height="34" rx="8" fill="#ff5f52" />
                <rect x="34" y="110" width="22" height="34" fill="#ffdc7a" />
                <g className="g-sora">
                    <image href="/sora/sora.webp" x="-40" y="-66" width="184" height="184" />
                </g>
            </g>
            <g className="g-notes" fill="#e0342f">
                <path className="g-note" d="M118-34a10 8 0 1 1-6-7v-34l26-7v36a10 8 0 1 1-6-7v-18l-14 4z" />
                <path className="g-note g-note-2" fill="#0a5a3e" d="M160 12a10 8 0 1 1-6-7v-40h7c2 12 16 12 14 30-4-8-9-10-15-11z" />
            </g>
        </svg>
    );
}

const HILLS =
    "M0 300V184C0 122 40 84 88 84c33 0 55 17 70 42 14-28 40-50 76-50 48 0 80 40 80 104v120h-74V194c0-17-10-27-23-27s-23 10-23 27v106h-74V194c0-17-10-27-23-27s-23 10-23 27v106z";

/** m, canisee: the sun goes behind the hills, which is the whole question */
export function M() {
    return (
        <svg viewBox="0 0 314 300">
            {/* the sky stops above the letter's two openings, so a sun that has set is gone */}
            <clipPath id="sky">
                <rect x="-60" y="-60" width="440" height="226" />
            </clipPath>
            <g clipPath="url(#sky)">
                <g className="g-sun">
                    <circle cx="158" cy="86" r="46" fill="#ffc21a" />
                </g>
            </g>
            <path d={HILLS} fill="#2f63f0" />
            <clipPath id="hills">
                <path d={HILLS} />
            </clipPath>
            <g clipPath="url(#hills)">
                <path
                    d="M-10 262C40 206 52 142 88 142s50 58 70 58 40-72 76-72 58 62 92 134M-10 210C20 156 60 114 88 114m44 52c34-8 62-62 102-62s70 56 92 96M-10 316c40-52 56-130 98-130M326 316c-30-64-50-138-92-138"
                    fill="none"
                    stroke="#1b48c4"
                    strokeWidth="6"
                />
                <path d="M40 60h96l-9 56-16-14-14 17-13-15-17 14-15-12zM186 50h96l-9 58-17-15-14 18-14-17-17 15z" fill="#fff" />
            </g>
        </svg>
    );
}

const CARDS = ["#ffd84d", "#93e6c9", "#ffb199"];

/** a, font tinder: the next card has another typeface on it */
export function A({ n }: GlyphProps) {
    const card = (i: number, className: string) => {
        const face = AS[i % AS.length];
        return (
            <g className={className} key={`${className}-${i}`}>
                <rect x="4" y="84" width="204" height="216" rx="30" fill={CARDS[i % CARDS.length]} />
                <path d={face.d} fill="#1b1a3a" transform={`translate(${106 - face.w / 2} ${194 - face.h / 2})`} />
            </g>
        );
    };
    return (
        <svg viewBox="0 0 212 300">
            <rect x="8" y="84" width="204" height="216" rx="30" fill="#f39200" transform="rotate(7 106 192)" />
            {card(n, "g-card")}
            {n > 0 ? card(n - 1, "g-card g-card-out") : null}
        </svg>
    );
}

/** k, posable: the figure from my stretching timer, dancing */
export function K() {
    return (
        <svg viewBox="0 0 206 300">
            <g className="g-dancer">
                <g className="g-leg">
                    <path d="M50 186 142 262" stroke="#6b3fc4" strokeWidth="58" strokeLinecap="round" />
                    <path d="M118 276 158 232c30 8 48 32 46 68h-60c-14 0-24-8-26-24z" fill="#1b1a3a" />
                </g>
                <path d="M44 196V268" stroke="#7d4fdb" strokeWidth="64" strokeLinecap="round" />
                <path d="M10 300c-2-26 12-40 34-40s46 14 46 40z" fill="#1b1a3a" />
                <g className="g-arm">
                    <path d="M54 142 140 104" stroke="#0e8a86" strokeWidth="44" strokeLinecap="round" />
                    <circle cx="164" cy="93" r="25" fill="#ffc93c" />
                </g>
                <path d="M44 126V188" stroke="#17a8a2" strokeWidth="70" strokeLinecap="round" />
                <g className="g-head">
                    <circle cx="44" cy="40" r="44" fill="#ffc93c" />
                    <circle cx="33" cy="33" r="5.5" fill="#1b1a3a" />
                    <circle cx="60" cy="33" r="5.5" fill="#1b1a3a" />
                    <path d="M29 50q17 17 35 0" fill="none" stroke="#1b1a3a" strokeWidth="5.5" strokeLinecap="round" />
                </g>
            </g>
        </svg>
    );
}

/** e, good cookie: a cookie somebody keeps biting */
export function E() {
    return (
        <svg viewBox="0 0 226 300">
            <mask id="bites" maskUnits="userSpaceOnUse" x="-10" y="60" width="250" height="260">
                <rect x="-10" y="60" width="250" height="260" fill="#fff" />
                <g className="g-bite" fill="#000">
                    <circle cx="188" cy="92" r="26" />
                    <circle cx="214" cy="122" r="24" />
                </g>
                <g className="g-bite g-bite-2" fill="#000">
                    <circle cx="150" cy="82" r="26" />
                    <circle cx="178" cy="122" r="24" />
                </g>
                <g className="g-bite g-bite-3" fill="#000">
                    <circle cx="112" cy="76" r="28" />
                    <circle cx="142" cy="116" r="22" />
                </g>
            </mask>
            <g mask="url(#bites)">
                <path
                    d="M112 80a111 111 0 1 0 85 183l-50-44c-9 10-20 15-35 15-22 0-37-11-42-28h152c4-70-44-126-110-126zM71 164c7-19 21-28 41-28s34 9 41 28z"
                    fill="#cf8a48"
                />
                <path d="M112 302a111 111 0 0 0 85-39l-14-12a96 96 0 0 1-164 0 111 111 0 0 0 93 51z" fill="#b06f33" />
                <g fill="#5a2f14">
                    <circle cx="48" cy="142" r="12" />
                    <circle cx="104" cy="108" r="11" />
                    <circle cx="180" cy="148" r="12" />
                    <circle cx="32" cy="196" r="10" />
                    <circle cx="62" cy="248" r="13" />
                    <circle cx="118" cy="262" r="11" />
                </g>
            </g>
            <g className="g-crumbs" fill="#cf8a48">
                <circle cx="196" cy="130" r="7" />
                <circle cx="214" cy="146" r="5" />
                <circle cx="176" cy="140" r="5" />
            </g>
        </svg>
    );
}

const SNAKE = "M160 128C124 80 48 92 54 144c6 50 116 34 116 90 0 46-78 56-134 32";

/** s, messscribe: the snake that reads voice notes, saying one */
export function S() {
    return (
        <svg viewBox="0 0 224 300">
            <g className="g-snake">
                <path d={SNAKE} fill="none" stroke="#1f7bff" strokeWidth="64" strokeLinecap="round" />
                <path className="g-scales" d={SNAKE} fill="none" stroke="#7fc0ff" strokeWidth="20" strokeLinecap="round" strokeDasharray="1 39" strokeDashoffset="-22" />
                <g className="g-snake-head">
                    <path className="g-tongue" d="M212 124h26l12-9m-12 9 12 9" stroke="#ff5468" strokeWidth="7" fill="none" strokeLinecap="round" strokeLinejoin="round" />
                    <ellipse cx="174" cy="118" rx="50" ry="42" fill="#1f7bff" />
                    <circle cx="184" cy="104" r="12" fill="#fff" />
                    <circle cx="187" cy="105" r="7" fill="#081440" />
                    <path d="M192 134q14 0 22-10" stroke="#081440" strokeWidth="5" fill="none" strokeLinecap="round" />
                </g>
            </g>
            <g className="g-voice" fill="#1f7bff">
                {[26, 52, 34, 66, 40].map((h, i) => (
                    <rect key={i} x={150 + i * 17} y={34 - h / 2} width="9" height={h} rx="4.5" style={{ animationDelay: `${i * 70}ms` }} />
                ))}
            </g>
        </svg>
    );
}

/** t, tapeline: the crossbar is the tape, and it pulls out */
export function T() {
    return (
        <svg viewBox="0 0 196 300">
            <clipPath id="tape-slot">
                <rect x="0" y="60" width="600" height="110" />
            </clipPath>
            <path d="M54 34c0-14 8-22 22-22h30c14 0 22 8 22 22v172c0 18 8 26 24 26h20v68h-42c-50 0-76-26-76-78z" fill="#8a4be0" />
            <g clipPath="url(#tape-slot)">
                <g className="g-tape">
                    <rect x="-130" y="86" width="320" height="64" fill="#ffd84d" />
                    <path d="M182 82h16v82h-16z" fill="#3b0f58" />
                    <g stroke="#3b0f58" strokeWidth="5">
                        {Array.from({ length: 17 }, (_, i) => (
                            <path key={i} d={`M${-122 + i * 18} 86v${i % 2 ? 16 : 30}`} />
                        ))}
                    </g>
                </g>
            </g>
        </svg>
    );
}

const GRAINS = ["#d81e74", "#c21566", "#e2437f", "#cb1a6d", "#ffb52e", "#f7a51c", "#ffc24f", "#f2a01a"];

/** u, powder lab: a tube of real falling sand. poke it and it turns over */
export function U({ n }: GlyphProps) {
    const canvas = useRef<HTMLCanvasElement>(null);
    const kick = useRef<(() => void) | null>(null);
    const [ready, setReady] = useState(false);

    useEffect(() => {
        const node = canvas.current;
        const ctx = node?.getContext("2d");
        if (!node || !ctx) return;
        const tube = createTube();
        const rgb = GRAINS.map((hex) => [1, 3, 5].map((i) => Number.parseInt(hex.slice(i, i + 2), 16)));
        const image = ctx.createImageData(TUBE_W, TUBE_H);
        const paint = () => {
            tube.cells.forEach((cell, i) => {
                const [r, g, b] = cell === 0 ? [201, 236, 246] : (rgb[cell - 1] ?? [0, 0, 0]);
                image.data.set([r, g, b, cell === 255 ? 0 : 255], i * 4);
            });
            ctx.putImageData(image, 0, 0);
        };
        paint();
        setReady(true);

        let frame = 0;
        let turned = 0;
        const run = (now: number) => {
            const t = now - turned;
            // the letter is upside down from the middle of its first turn to the middle of its
            // second (letters.css turns it), and gravity in the tube follows
            const moved = tube.step(t > 350 && t < 1950 ? -1 : 1) + tube.step(t > 350 && t < 1950 ? -1 : 1);
            paint();
            frame = t < 2000 || moved ? requestAnimationFrame(run) : 0;
        };
        kick.current = () => {
            turned = performance.now();
            if (!frame) frame = requestAnimationFrame(run);
        };
        return () => {
            cancelAnimationFrame(frame);
            kick.current = null;
        };
    }, []);

    useEffect(() => {
        if (n && !reducedMotion()) kick.current?.();
    }, [n]);

    return (
        <span className="g-tube">
            <svg viewBox="0 0 216 300">
                {ready ? null : (
                    <>
                        <path d="M36 90v96c0 44 30 78 72 78s72-34 72-78V90" fill="none" stroke="#c9ecf6" strokeWidth="72" />
                        <path d="M36 142v44c0 44 30 78 72 78s72-34 72-78" fill="none" stroke="#d81e74" strokeWidth="72" />
                    </>
                )}
            </svg>
            <canvas ref={canvas} width={TUBE_W} height={TUBE_H} data-ready={ready} />
        </span>
    );
}

const PADS: Array<[number, number, string, number]> = [
    // x, y, colour, when it is hit in the bar
    [40, 234, "#0f8f5f", 0],
    [40, 162, "#ff9d5c", 2],
    [40, 90, "#0f8f5f", 4],
    [40, 18, "#3ed597", 6],
    [112, 18, "#ff9d5c", 3],
    [112, 90, "#3ed597", 5],
    [-14, 90, "#3ed597", 1],
];

/** f, breakbeat loom: seven pads and a bar of something chopped, in silence */
export function F1() {
    return (
        <svg viewBox="0 0 180 300">
            {PADS.map(([x, y, fill, step]) => (
                <rect
                    key={`${x}-${y}`}
                    className="g-pad"
                    x={x < 0 ? 0 : x}
                    y={y}
                    width={x < 0 ? 34 : 66}
                    height="66"
                    rx="14"
                    fill={fill}
                    style={{ animationDelay: `${step * 105}ms` }}
                />
            ))}
        </svg>
    );
}

const FLASK = "M38 300V108c0-62 32-98 88-98h34c10 0 14 5 14 14v40c0 9-5 14-14 14h-22c-16 0-24 9-24 24v8h40c9 0 14 5 14 14v24c0 9-5 14-14 14h-40v138zM38 110H14c-9 0-14 5-14 14v24c0 9 5 14 14 14h24z";

/** f, tally: the five-hour meter, running out and starting over */
export function F2() {
    return (
        <svg viewBox="0 0 176 300">
            <path d={FLASK} fill="#cfd3ff" />
            <clipPath id="meter">
                <path d={FLASK} />
            </clipPath>
            <g clipPath="url(#meter)">
                <rect className="g-level" x="0" y="122" width="180" height="320" fill="#3b2ee0" />
            </g>
        </svg>
    );
}

/** the full stop is buzz: most of the time it does nothing */
export function Stop() {
    return (
        <svg viewBox="0 0 92 300">
            <g className="g-rings" fill="none" stroke="#2440dc" strokeWidth="8" strokeLinecap="round">
                <path d="M96 196q22 14 22 44" />
                <path d="M-4 196q-22 14-22 44" />
            </g>
            <g className="g-stop">
                <rect x="2" y="212" width="88" height="88" rx="30" fill="#2440dc" />
                <path d="M20 262q13-10 26 0t26 0" stroke="#ffd84d" strokeWidth="8" fill="none" strokeLinecap="round" />
            </g>
        </svg>
    );
}
