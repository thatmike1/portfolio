/*
 * a string between two blocks of colour, as numbers: a few standing waves that decay,
 * the straight bend of one that is being held, or the sway of one the page moves under. the maths is buzz's own string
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

/** how many ways it can sway at once, and how it answers a scroll: turns a second, how
    fast that dies down, and how far a pixel of page pulls it */
const SWAYS = 3;
const TURNS = 2.3;
const DAMP = 0.13;
const GRIP = 2.4;
/** a scroll never bends it as far as a hand can: it swings past words people are reading */
const MOST = 28;

export type Sway = {
    /** the page moved by `dy` px under a string hanging from both ends, with the hand at `p` along it (0 to 1) */
    push(dy: number, p: number): void;
    /** move on by `seconds`; false once there is nothing left to see */
    step(seconds: number): boolean;
    at(x: number, width: number): number;
    still(): void;
};

/**
 * what a scroll does to a string: it has weight, so it lags behind the page, and when
 * the page stops it swings past where it hangs a few times. a slow scroll bends it a
 * little, a fling as far as it goes
 */
export function createSway(): Sway {
    const off = new Float64Array(SWAYS + 1);
    const speed = new Float64Array(SWAYS + 1);
    return {
        push(dy, p) {
            for (let n = 1; n <= SWAYS; n++) speed[n] += (dy * GRIP * TURNS * Math.sin(n * Math.PI * p)) / n;
        },
        step(seconds) {
            let left = 0;
            // small steps, so a dropped frame can't throw it
            const parts = Math.max(1, Math.ceil(seconds / 0.008));
            const dt = seconds / parts;
            for (let n = 1; n <= SWAYS; n++) {
                const w = 2 * Math.PI * TURNS * n;
                for (let i = 0; i < parts; i++) {
                    speed[n] -= (w * w * off[n] + 2 * DAMP * w * speed[n]) * dt;
                    off[n] += speed[n] * dt;
                }
                left += Math.abs(off[n]) + Math.abs(speed[n]) / w;
            }
            return left > 0.25;
        },
        at(x, width) {
            let y = 0;
            for (let n = 1; n <= SWAYS; n++) y += off[n] * Math.sin((n * Math.PI * x) / width);
            return MOST * Math.tanh(y / MOST);
        },
        still() {
            off.fill(0);
            speed.fill(0);
        },
    };
}

/** the string as an svg path in a box `width` wide whose rest line is at `mid`, in `steps` straight pieces. at rest it is one */
export function stringPath(width: number, mid: number, y: ((x: number) => number) | null, steps = 48): string {
    if (!y) return `M0 ${mid}H${width}`;
    let d = "";
    for (let i = 0; i <= steps; i++) {
        const x = (width * i) / steps;
        d += `${i ? "L" : "M"}${x.toFixed(1)} ${(mid + y(x)).toFixed(2)}`;
    }
    return d;
}
