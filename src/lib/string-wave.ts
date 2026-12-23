/*
 * a string between two blocks of colour, as numbers: a few standing waves that decay,
 * or the straight bend of one that is being held. the maths is buzz's own string
 * (public/string.js in that project); the component draws it
 */

const MODES = 6;
/** how far from rest the string may travel, in px: the blocks leave this much room round it */
export const REACH = 40;
/** after this long nothing is left to see */
export const RING = 2.6;

export type Held = { x: number; y: number };

export type Wave = {
    /** pull it aside by `h` px at `x0` and let go */
    release(x0: number, h: number, width: number): void;
    /** where the string is at `x`, `t` seconds after it was let go */
    at(x: number, t: number, width: number): number;
};

export function createWave(): Wave {
    const amp = new Float64Array(MODES + 1);
    return {
        release(x0, h, width) {
            const p = Math.min(0.92, Math.max(0.08, x0 / Math.max(1, width)));
            for (let n = 1; n <= MODES; n++)
                amp[n] = ((2 * h) / (n * n * Math.PI * Math.PI * p * (1 - p))) * Math.sin(n * Math.PI * p);
        },
        at(x, t, width) {
            if (t >= RING) return 0;
            // the last stretch eases to exactly nothing, so the string stops instead of snapping flat
            const tail = Math.min(1, (RING - t) / 0.6);
            let y = 0;
            for (let n = 1; n <= MODES; n++)
                y += amp[n] * Math.exp(-t * (1.3 + n * 0.55)) * Math.cos(t * 24 * n) * Math.sin((n * Math.PI * x) / width);
            return Math.max(-REACH, Math.min(REACH, y * tail));
        },
    };
}

/** the bend of a held string: straight to the finger from both ends */
export const heldAt = (held: Held, x: number, width: number): number =>
    x < held.x ? (held.y * x) / held.x : (held.y * (width - x)) / (width - held.x);

const STEPS = 48;

/** the string as an svg path in a box `width` wide whose rest line is at `mid`. at rest it is one straight line */
export function stringPath(width: number, mid: number, y: ((x: number) => number) | null): string {
    if (!y) return `M0 ${mid}H${width}`;
    let d = "";
    for (let i = 0; i <= STEPS; i++) {
        const x = (width * i) / STEPS;
        d += `${i ? "L" : "M"}${x.toFixed(1)} ${(mid + y(x)).toFixed(2)}`;
    }
    return d;
}
