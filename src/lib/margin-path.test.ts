import { describe, expect, it } from "vitest";
import { penAt, reaches, reading } from "./margin-path";

describe("the pen in the margin", () => {
    // one alone, two side by side, one alone
    const places = [{ top: 1000 }, { top: 2000 }, { top: 2000 }, { top: 3000 }];
    const reached = reaches(places, 4000);

    it("visits projects that share a row one after the other", () => {
        expect(reached).toEqual([1000, 2000, 2500, 3000]);
    });

    it("knows which project is being read, and how far through it", () => {
        expect(reading(900, reached, 4000)).toEqual({ here: -1, on: 0 });
        expect(reading(1000, reached, 4000)).toEqual({ here: 0, on: 0 });
        expect(reading(2250, reached, 4000)).toEqual({ here: 1, on: 0.5 });
        expect(reading(9000, reached, 4000)).toEqual({ here: 3, on: 1 });
    });

    it("never goes back up while the page goes down", () => {
        const knots = [40, 80, 120, 160];
        let last = -Infinity;
        for (let y = 0; y < 4500; y += 25) {
            const at = penAt(reading(y, reached, 4000), knots, 200);
            expect(at).toBeGreaterThanOrEqual(last);
            last = at;
        }
        expect(last).toBe(200);
    });

    it("waits above the first knot until the board starts", () => {
        expect(penAt({ here: -1, on: 0 }, [40, 80], 200)).toBe(0);
        expect(penAt({ here: -1, on: 0 }, [], 200)).toBe(0);
    });
});
