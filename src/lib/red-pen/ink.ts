/*
 * the ink: what a stroke of the pen is made of. a stroke is a list of points, and
 * its picture is one closed outline, thin where the pen lands, full in the middle
 * and trailing off where it lifts. the same few functions draw my strikes, the
 * visitor's own strokes and the marks further down the page. no dom in here
 */

export type Point = { x: number; y: number };
export type Box = { left: number; top: number; width: number; height: number };

const f = (n: number) => n.toFixed(1);

/** drop points closer than `gap` to the last one kept, so a slow hand draws as smoothly as a fast one */
export function thin(points: ReadonlyArray<Point>, gap = 3): Point[] {
    const out: Point[] = [];
    for (const p of points) {
        const last = out[out.length - 1];
        if (!last || Math.hypot(p.x - last.x, p.y - last.y) >= gap) out.push(p);
    }
    return out;
}

/** how full the line is at `t`, 0 to 1 along a stroke */
const fullness = (t: number) => {
    const land = Math.min(1, 0.5 + t * 6);
    const lift = Math.min(1, 0.28 + (1 - t) * 5);
    return Math.min(land, lift);
};

/** a stroke's outline as an svg path. fewer than two points is a dot */
export function inkPath(raw: ReadonlyArray<Point>, width: number): string {
    const points = thin(raw, 1.5);
    if (!points.length) return "";
    const r = width / 2;
    if (points.length === 1) {
        const { x, y } = points[0];
        return `M${f(x - r)} ${f(y)}a${f(r)} ${f(r)} 0 1 0 ${f(width)} 0a${f(r)} ${f(r)} 0 1 0 ${f(-width)} 0Z`;
    }
    const left: Point[] = [];
    const right: Point[] = [];
    const last = points.length - 1;
    points.forEach((p, i) => {
        const a = points[Math.max(0, i - 1)];
        const b = points[Math.min(last, i + 1)];
        const length = Math.hypot(b.x - a.x, b.y - a.y) || 1;
        const half = r * fullness(i / last);
        const nx = (-(b.y - a.y) / length) * half;
        const ny = ((b.x - a.x) / length) * half;
        left.push({ x: p.x + nx, y: p.y + ny });
        right.push({ x: p.x - nx, y: p.y - ny });
    });
    const run = (side: Point[]) => {
        let d = "";
        for (let i = 1; i < side.length; i++) {
            const mid = { x: (side[i - 1].x + side[i].x) / 2, y: (side[i - 1].y + side[i].y) / 2 };
            d += `Q${f(side[i - 1].x)} ${f(side[i - 1].y)} ${f(mid.x)} ${f(mid.y)}`;
        }
        const end = side[side.length - 1];
        return `${d}L${f(end.x)} ${f(end.y)}`;
    };
    const back = right.reverse();
    const tip = (r * 0.28).toFixed(1);
    const heel = (r * 0.5).toFixed(1);
    return `M${f(left[0].x)} ${f(left[0].y)}${run(left)}A${tip} ${tip} 0 0 0 ${f(back[0].x)} ${f(back[0].y)}${run(back)}A${heel} ${heel} 0 0 0 ${f(left[0].x)} ${f(left[0].y)}Z`;
}

/** a quick strike through a box, left to right, a little long at both ends and never quite straight */
export function strikePoints(box: Box, random: () => number = Math.random): Point[] {
    const over = Math.min(14, box.height * 0.32);
    const from = { x: box.left - over, y: box.top + box.height * (0.55 + random() * 0.07) };
    const to = { x: box.left + box.width + over, y: box.top + box.height * (0.45 + random() * 0.08) };
    const bow = box.height * (random() * 0.14 - 0.03);
    const steps = Math.max(12, Math.round((to.x - from.x) / 14));
    return Array.from({ length: steps + 1 }, (_, i) => {
        const t = i / steps;
        return {
            x: from.x + (to.x - from.x) * t,
            y: from.y + (to.y - from.y) * t + Math.sin(t * Math.PI) * bow + Math.sin(t * Math.PI * 3) * box.height * 0.025,
        };
    });
}

/** the proofreader's lowercase mark: a slash down through a capital */
export function slashPoints(box: Box): Point[] {
    return Array.from({ length: 13 }, (_, i) => {
        const t = i / 12;
        return {
            x: box.left + box.width * (0.86 - 0.72 * t),
            y: box.top + box.height * (0.06 + 0.88 * t) + Math.sin(t * Math.PI) * box.height * 0.03,
        };
    });
}

/**
 * how much of a box's width a stroke crossed, 0 to 1. the points have to be inside
 * the box give or take `slack`, so a line drawn under a phrase does not strike it
 */
export function crossed(points: ReadonlyArray<Point>, box: Box, slack = 4): number {
    let from = Number.POSITIVE_INFINITY;
    let to = Number.NEGATIVE_INFINITY;
    for (const p of points) {
        if (p.y < box.top - slack || p.y > box.top + box.height + slack) continue;
        if (p.x < box.left - slack || p.x > box.left + box.width + slack) continue;
        from = Math.min(from, p.x);
        to = Math.max(to, p.x);
    }
    if (to < from || box.width <= 0) return 0;
    return Math.min(1, (to - from) / box.width);
}
