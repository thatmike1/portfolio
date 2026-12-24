/*
 * the pile, as numbers. every block is a sheet: it comes up with the page, stops once
 * it has been read to its foot (or once its top is at the top, when it's shorter than
 * the screen), and the next one slides over it. no dom in here
 */

/** how far a block's string may swing to either side of rest: string-edge.css, --sag */
const SAG = 44;

export type Sheet = {
    /** where its box starts on the page when nothing is stuck */
    top: number;
    /** its box's height */
    height: number;
    /** how far down its own box its string runs; above it, so below nought, where the blocks hang out of their row */
    string: number;
};

/** the `top` a sheet sticks at on a screen `view` px tall */
export function pinAt(sheet: Sheet, view: number): number {
    // the string a hair over the top of the screen, or the foot of it at the bottom, where
    // the next one's string comes in
    return Math.min(-sheet.string - 4, view + SAG - sheet.height);
}

/** which sheets are buried at this scroll: the one after has its string at the top of the screen, or further */
export function buried(sheets: ReadonlyArray<Sheet>, scroll: number, slack = 0): boolean[] {
    return sheets.map((_, i) => {
        const next = sheets[i + 1];
        return Boolean(next) && next.top + next.string - scroll < -slack;
    });
}

/**
 * where to scroll so something `down` px into a sheet can be seen: a third of the way
 * down the screen, or further down it if that would have the next sheet come over it
 */
export const seenAt = (sheet: Sheet, down: number, view: number) =>
    Math.min(sheet.top + down - view * 0.35, sheet.top - pinAt(sheet, view));

/** where to scroll so a sheet is seen from its string down */
export const seenFrom = (sheet: Sheet) => sheet.top + sheet.string - 24;
