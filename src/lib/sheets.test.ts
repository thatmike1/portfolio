import { describe, expect, it } from "vitest";
import { buried, pinAt, seenAt, seenFrom } from "./sheets";
import type { Sheet } from "./sheets";

const VIEW = 800;
/** a header whose string is inside it, a short row and a tall one whose strings hang out above */
const PILE: Sheet[] = [
    { top: 0, height: 500, string: 44 },
    { top: 500, height: 600, string: -44 },
    { top: 1100, height: 1400, string: -44 },
    { top: 2500, height: 900, string: 44 },
];

describe("the pile of sheets", () => {
    it("stops a short one with its string just over the top of the screen", () => {
        expect(pinAt(PILE[0], VIEW)).toBe(-48);
        expect(pinAt(PILE[1], VIEW)).toBe(40);
    });

    it("lets a tall one go by until its foot is at the bottom, where the next string comes in", () => {
        // stuck at this top, its box ends a string's swing below the screen
        expect(pinAt(PILE[2], VIEW) + PILE[2].height).toBe(VIEW + 44);
    });

    it("buries a sheet once the next one's string has gone over the top", () => {
        expect(buried(PILE, 0)).toEqual([false, false, false, false]);
        expect(buried(PILE, 456)).toEqual([false, false, false, false]);
        expect(buried(PILE, 457)).toEqual([true, false, false, false]);
        expect(buried(PILE, 5000)).toEqual([true, true, true, false]);
    });

    it("brings something a keyboard landed on out from under the next sheet", () => {
        for (const sheet of PILE.slice(0, 3)) {
            const next = PILE[PILE.indexOf(sheet) + 1];
            for (const down of [60, sheet.height / 2, sheet.height - 140]) {
                const y = seenAt(sheet, down, VIEW);
                // where it is drawn: where the page puts it, or where its sheet has stopped
                const at = Math.max(sheet.top - y, pinAt(sheet, VIEW)) + down;
                expect(at).toBeGreaterThanOrEqual(0);
                expect(at + 44).toBeLessThanOrEqual(next.top + next.string - y);
            }
        }
    });

    it("goes to a sheet with its string in view", () => {
        const y = seenFrom(PILE[1]);
        expect(PILE[1].top + PILE[1].string - y).toBe(24);
        expect(buried(PILE, y)[1]).toBe(false);
    });
});
