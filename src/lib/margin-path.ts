/*
 * where the pen stands in the margin, as numbers. the margin is the whole page squeezed
 * into one screen: a knot per project, and the pen moves from knot to knot as the page
 * goes past. no dom in here
 */

/** one block on the page: how far down it starts, and the row it stands in (blocks side by side share a top) */
export type Place = { top: number };

/**
 * how far down the page each project is reached. the ones in a row share a top, so the
 * row's height is split between them and the pen visits them one by one
 */
export function reaches(places: ReadonlyArray<Place>, end: number): number[] {
    const out: number[] = [];
    for (let i = 0; i < places.length; ) {
        let j = i;
        while (j < places.length && Math.abs(places[j].top - places[i].top) < 4) j++;
        const next = j < places.length ? places[j].top : end;
        for (let k = i; k < j; k++) out.push(places[i].top + ((next - places[i].top) * (k - i)) / (j - i));
        i = j;
    }
    return out;
}

/** which project the reader is at (-1 before the first), and how far on to the next one, 0 to 1 */
export function reading(at: number, reached: ReadonlyArray<number>, end: number): { here: number; on: number } {
    let here = -1;
    while (here + 1 < reached.length && reached[here + 1] <= at) here++;
    if (here < 0) return { here, on: 0 };
    const next = here + 1 < reached.length ? reached[here + 1] : end;
    return { here, on: Math.min(1, Math.max(0, (at - reached[here]) / Math.max(1, next - reached[here]))) };
}

/** the pen's height in the margin: on a project's knot for the first half of it, then on its way to the next */
export function penAt(at: { here: number; on: number }, knots: ReadonlyArray<number>, foot: number): number {
    if (!knots.length) return 0;
    if (at.here < 0) return knots[0] - 40;
    const from = knots[at.here];
    const to = at.here + 1 < knots.length ? knots[at.here + 1] : foot;
    return from + (to - from) * at.on;
}
