/*
 * where the pen stands at the edge of the screen, as numbers. the edge is the whole page
 * squeezed into one screen: a bead per project, and the pen goes from bead to bead as the
 * page goes past, or takes the page with it when it's dragged. no dom in here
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

/** the pen's height at the edge: at a project's bead when it's reached, then on its way to the next. it waits at the first */
export function penAt(at: { here: number; on: number }, beads: ReadonlyArray<number>, foot: number): number {
    if (!beads.length) return 0;
    if (at.here < 0) return beads[0];
    const from = beads[at.here];
    const to = at.here + 1 < beads.length ? beads[at.here + 1] : foot;
    return from + (to - from) * at.on;
}

/**
 * a pen dragged near a bead stays on it: the page rests on a project for most of the way
 * between two and turns over in the middle, where the name on the flag changes too
 */
export function dwell(y: number, beads: ReadonlyArray<number>, foot: number): number {
    const i = beads.filter((bead) => bead <= y).length - 1;
    if (i < 0) return beads[0] ?? y;
    const gap = (beads[i + 1] ?? foot) - beads[i];
    if (gap <= 0 || y >= beads[i] + gap) return y;
    const t = Math.min(1, Math.max(0, ((y - beads[i]) / gap - 0.32) / 0.36));
    return beads[i] + gap * t * t * (3 - 2 * t);
}

/** the other way round: how far down the page a pen dragged to `y` has taken it */
export function pageAt(y: number, beads: ReadonlyArray<number>, reached: ReadonlyArray<number>, end: number, foot: number): number {
    if (!beads.length) return 0;
    if (y <= beads[0]) return reached[0];
    for (let i = 0; i < beads.length; i++) {
        const to = i + 1 < beads.length ? beads[i + 1] : foot;
        if (y > to) continue;
        const next = i + 1 < beads.length ? reached[i + 1] : end;
        return reached[i] + ((next - reached[i]) * (y - beads[i])) / Math.max(1, to - beads[i]);
    }
    return end;
}
