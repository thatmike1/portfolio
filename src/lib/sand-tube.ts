/*
 * the u of the headline: a tube of falling sand on a small grid, with ends that are
 * closed, so turning it over never spills a grain. pure rules, no dom
 */

export const TUBE_W = 54;
export const TUBE_H = 53;
const WALL = 255;

/** is this cell inside the bent tube: two arms and a round bottom */
export function inTube(x: number, y: number): boolean {
    const r = TUBE_W / 2;
    const bore = 18;
    const dx = x + 0.5 - r;
    const bend = TUBE_H - r;
    if (y < 0 || y >= TUBE_H || x < 0 || x >= TUBE_W) return false;
    if (y < bend) return Math.abs(dx) > r - bore;
    const d = Math.hypot(dx, y + 0.5 - bend);
    return d <= r && d > r - bore;
}

export type Tube = {
    /** 0 is empty glass, 255 is outside, anything else is a grain and its shade */
    cells: Uint8Array;
    /** one tick with gravity pointing down (1) or up (-1). returns how many grains moved */
    step(gravity: 1 | -1): number;
};

export function createTube(random: () => number = Math.random): Tube {
    const cells = new Uint8Array(TUBE_W * TUBE_H).fill(WALL);
    for (let y = 0; y < TUBE_H; y++)
        for (let x = 0; x < TUBE_W; x++) {
            if (!inTube(x, y)) continue;
            // poured in on the left, so one arm stands higher than the other, in bands
            const top = x < TUBE_W / 2 ? 13 : 24;
            cells[y * TUBE_W + x] = y < top ? 0 : 1 + (y % 17 < 4 ? 4 : 0) + Math.floor(random() * 4);
        }
    return {
        cells,
        step(gravity) {
            let moved = 0;
            const from = gravity === 1 ? TUBE_H - 2 : 1;
            for (let row = 0; row < TUBE_H - 1; row++) {
                const y = from - row * gravity;
                const flip = random() < 0.5;
                for (let i = 0; i < TUBE_W; i++) {
                    const x = flip ? i : TUBE_W - 1 - i;
                    const at = y * TUBE_W + x;
                    const grain = cells[at];
                    if (grain === 0 || grain === WALL) continue;
                    const below = at + gravity * TUBE_W;
                    const side = random() < 0.5 ? 1 : -1;
                    for (const [to, tx] of [
                        [below, x],
                        [below + side, x + side],
                        [below - side, x - side],
                    ]) {
                        if (tx < 0 || tx >= TUBE_W || cells[to] !== 0) continue;
                        cells[to] = grain;
                        cells[at] = 0;
                        moved += 1;
                        break;
                    }
                }
            }
            return moved;
        },
    };
}
