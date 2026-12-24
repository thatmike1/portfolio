/**
 * does a live page still look like its picture? both are cut into tiles, and a tile counts
 * as changed only when none of several frames of the page comes close to the picture there.
 * tiles that move between the frames, and places a recipe says to ignore, are left out.
 */
import sharp from "sharp";

export const WIDTH = 640;
const TILE = 20;
/** the picture may sit this many px off (at 640 wide) before it counts: fonts and scrolling round differently */
const SHIFT = 2;
/** mean difference per channel, 0 to 255, from which a tile looks different to the eye */
const DIFFERENT = 12;
/**
 * how much of what was compared has to differ before a picture is called old. on the real
 * pages an unchanged one came out at 0 to 3%, a new headline at 5% and up; a button in
 * another colour stays under it, so the smallest changes go unnoticed
 */
const OLD = 0.04;
/** with less than this left to compare, the answer is "can't tell" */
const ENOUGH = 0.2;

/** any image as the small rgb pixels the comparison works on */
export async function pixels(input) {
    const { data, info } = await sharp(input).removeAlpha().resize({ width: WIDTH }).raw().toBuffer({ resolveWithObject: true });
    return { data, width: info.width, height: info.height };
}

function tileDifference(a, b, x0, y0, dx, dy) {
    let sum = 0;
    let count = 0;
    for (let y = y0; y < Math.min(y0 + TILE, a.height); y += 1) {
        for (let x = x0; x < Math.min(x0 + TILE, a.width); x += 1) {
            const bx = x + dx;
            const by = y + dy;
            if (bx < 0 || by < 0 || bx >= b.width || by >= b.height) continue;
            const i = (y * a.width + x) * 3;
            const j = (by * b.width + bx) * 3;
            sum += Math.abs(a.data[i] - b.data[j]) + Math.abs(a.data[i + 1] - b.data[j + 1]) + Math.abs(a.data[i + 2] - b.data[j + 2]);
            count += 3;
        }
    }
    return count ? sum / count : 0;
}

function closest(a, b, x, y) {
    let best = Infinity;
    for (let dy = -SHIFT; dy <= SHIFT; dy += 1) {
        for (let dx = -SHIFT; dx <= SHIFT; dx += 1) best = Math.min(best, tileDifference(a, b, x, y, dx, dy));
    }
    return best;
}

/**
 * picture and frames come from `pixels`; ignore is a list of boxes as fractions of the
 * picture. gives the share of tiles compared, the share of those that changed, and which
 */
export function compare(picture, frames, ignore = []) {
    if (frames.some((f) => f.width !== picture.width || f.height !== picture.height)) {
        return { verdict: "old", compared: 1, changed: 1, tiles: [] };
    }
    const tiles = [];
    let total = 0;
    let compared = 0;
    for (let y = 0; y < picture.height; y += TILE) {
        for (let x = 0; x < picture.width; x += TILE) {
            total += 1;
            const [left, top] = [x / picture.width, y / picture.height];
            const [right, bottom] = [(x + TILE) / picture.width, (y + TILE) / picture.height];
            if (ignore.some((b) => left < b.x + b.width && right > b.x && top < b.y + b.height && bottom > b.y)) continue;
            if (frames.slice(1).some((f) => tileDifference(frames[0], f, x, y, 0, 0) > DIFFERENT / 2)) continue;
            compared += 1;
            if (Math.min(...frames.map((f) => closest(picture, f, x, y))) > DIFFERENT) tiles.push({ x, y, size: TILE });
        }
    }
    const changed = compared ? tiles.length / compared : 0;
    const share = compared / total;
    return { verdict: share < ENOUGH ? "unsure" : changed > OLD ? "old" : "same", compared: share, changed, tiles };
}
