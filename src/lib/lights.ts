/*
 * christmas lights on a string, as svg paths: the dark backs of all of them in one, and
 * the glass in one per colour. a big screen has nine strings of them moving at once, and
 * six shapes a string cost firefox half of what a shape a bulb did. no dom in here
 */

/** the colours they go round, in the order they hang */
export const GLASS = ["#ffd84d", "#ff5a36", "#1fbf9c", "#fffaf0", "#7fa2ff"];

/** a bulb hanging from 0,0, as the points of `M L C C` and back again */
const BACK = [-4, 0, 4, 0, 4, 5.2, 8.6, 9.4, 6.8, 18, 0, 21.2, -6.8, 18, -8.6, 9.4, -4, 5.2];
const SHINE = [-2.7, 6.2, 2.7, 6.2, 2.7, 6.2, 6, 9.4, 4.9, 16.2, 0, 19.2, -4.9, 16.2, -6, 9.4, -2.7, 6.2];

/** the points of one, moved to x,y, turned by `lean` radians and drawn at `size` */
function at(points: ReadonlyArray<number>, x: number, y: number, lean: number, size: number): string {
    const c = Math.cos(lean) * size;
    const s = Math.sin(lean) * size;
    const p = (i: number) => `${(x + points[i] * c - points[i + 1] * s).toFixed(1)} ${(y + points[i] * s + points[i + 1] * c).toFixed(1)}`;
    return `M${p(0)}L${p(2)}L${p(4)}C${p(6)} ${p(8)} ${p(10)}C${p(12)} ${p(14)} ${p(16)}Z`;
}

/** where the lights hang along a string this wide: evenly, half a gap from each end */
export const hooks = (width: number, apart: number): number[] => {
    const count = Math.max(3, Math.round(width / apart));
    return Array.from({ length: count }, (_, i) => ((i + 0.5) * width) / count);
};

/**
 * every light on a string whose rest line is at `mid` and which is `y(x)` off it, null
 * when it's at rest. a light leans the way the string slopes under it. `colour` says
 * which glass the light has
 */
export function lights(
    xs: ReadonlyArray<number>,
    mid: number,
    y: ((x: number) => number) | null,
    colour: (i: number) => number,
    size: number,
): { back: string; glass: string[] } {
    let back = "";
    const glass = GLASS.map(() => "");
    xs.forEach((x, i) => {
        const here = mid + (y ? y(x) : 0);
        const lean = y ? Math.max(-0.65, Math.min(0.65, ((y(x + 6) - y(x - 6)) / 12) * 1.5)) : 0;
        back += at(BACK, x, here, lean, size);
        glass[colour(i) % GLASS.length] += at(SHINE, x, here, lean, size);
    });
    return { back, glass };
}
